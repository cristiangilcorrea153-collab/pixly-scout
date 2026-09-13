import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations, definitiveScores, searchPublicProfiles } from "@/lib/website-analysis";
import { isAuthenticated } from "@/lib/auth";
import { getCache, setCache } from "@/lib/scout-store";

const demoCompanies = [
  ["ClimaSur Servicios","Climatización",92,4.8,87,"Providencia","+56 2 2345 6789","contacto@climasur.cl"],
  ["Constructora Norte","Construcción",84,4.5,42,"Las Condes","+56 2 2789 4455","ventas@constructoranorte.cl"],
  ["Dental Nova","Clínica dental",78,4.7,156,"Ñuñoa","+56 2 2456 2100",null],
  ["Inmobiliaria Andes","Inmobiliaria",71,4.2,31,"Vitacura","+56 2 2666 1190","hola@inmobiliariaandes.cl"],
  ["Bistró Central","Restaurante",64,4.6,328,"Santiago","+56 2 2638 0098",null],
] as const;

function demo(q:string,city:string){return demoCompanies.map((x,i)=>({placeId:`demo-${i+1}`,name:x[0],category:i===0?q||x[1]:x[1],address:["Av. Providencia 1845","Los Militares 4777","Irarrázaval 2890","Nueva Costanera 3810","Lastarria 88"][i],city:i===0?city:x[5],latitude:-33.40-i*.012,longitude:-70.58-i*.013,rating:x[3],reviews:x[4],phone:x[6],email:x[7],whatsapp:i%2===0?`569${87654321-i*10101}`:undefined,website:i!==2?["https://example.com","https://example.org",null,"https://example.net","https://example.edu"][i]:undefined,linkedin:i===1||i===3?"https://linkedin.com":undefined,instagram:i===0||i===2||i===4?"https://instagram.com":undefined,facebook:i===2?"https://facebook.com":undefined,mapsUrl:"https://maps.google.com",score:x[2],reason:["Alta reputación y demanda activa; su web carece de una propuesta clara, CTA visible y optimización móvil.","Empresa consolidada con presencia digital básica y baja diferenciación frente a competidores.","Buen volumen de reseñas y redes activas, pero sin un sitio propio capaz de captar búsquedas y reservas.","Ticket potencial alto; experiencia web funcional pero visualmente desactualizada y sin contenidos de confianza.","Marca conocida y alto tráfico, aunque depende de redes y plataformas externas."][i],status:i===1?"revisar":i===3?"contactar":"nuevo",source:"demostración",contactConfidence:x[7]?"alta":"media"}));}

export async function GET(request:NextRequest){
  if(!await isAuthenticated())return NextResponse.json({error:"No autorizado"},{status:401});
  const q=request.nextUrl.searchParams.get("q")?.trim()||"empresas"; const city=request.nextUrl.searchParams.get("city")?.trim()||"Santiago";
  const key=process.env.GOOGLE_PLACES_API_KEY;
  if(!key)return NextResponse.json({mode:"demo",prospects:demo(q,city),notice:"Configura Google Places para activar resultados reales."});
  const cacheKey=`search-${encodeURIComponent(`${q}|${city}`.toLowerCase())}`;
  const cached=await getCache<any>(cacheKey).catch(()=>null);
  if(cached)return NextResponse.json({...cached,cached:true,usage:{google:0,brave:0},notice:`Resultados reutilizados desde caché. ${cached.notice||""}`});
  const response=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"content-type":"application/json","X-Goog-Api-Key":key,"X-Goog-FieldMask":"places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount,places.priceLevel,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus"},body:JSON.stringify({textQuery:`${q} en ${city}`,languageCode:"es",regionCode:"CL",pageSize:20})});
  if(!response.ok)return NextResponse.json({error:"Google Places no respondió correctamente."},{status:502});
  const data=await response.json() as any;
  const baseProspects=(data.places||[]).map((p:any)=>{
    const hasWeb=!!p.websiteUri; const reviews=p.userRatingCount||0; const rating=p.rating||0; const price=String(p.priceLevel||"");
    const capacityScore=Math.min(100,(reviews>=250?40:reviews>=100?34:reviews>=50?26:reviews>=25?16:6)+(rating>=4.5?20:rating>=4.1?15:8)+(hasWeb?15:0)+(/EXPENSIVE|VERY_EXPENSIVE/.test(price)?20:/MODERATE/.test(price)?12:4)+(p.businessStatus==="OPERATIONAL"?5:0));
    const recommendedService=capacityScore>=82?"Pixly Plus · USD 1.697":"Pixly Founder · USD 1.147";
    const reason=hasWeb?`Negocio consolidado con ${reviews} reseñas y señales de inversión. Su presencia digital debe auditarse para detectar brechas de conversión, SEO y experiencia móvil.`:`Negocio activo con ${reviews} reseñas y demanda comprobable, pero sin sitio web detectado. Existe una brecha clara que Pixly puede resolver.`;
    const prospect:any={placeId:p.id,name:p.displayName?.text||"Empresa",category:p.primaryTypeDisplayName?.text||p.types?.[0]?.replaceAll("_"," ")||q,address:p.formattedAddress||"",city,latitude:p.location?.latitude,longitude:p.location?.longitude,rating,reviews,priceLevel:price,phone:p.internationalPhoneNumber||p.nationalPhoneNumber,website:p.websiteUri,mapsUrl:p.googleMapsUri,capacityScore,estimatedBudget:"Desde $300.000 CLP/mes",recommendedService,reason,status:"nuevo",source:"Google Places",contactConfidence:"media"};
    return {...prospect,...definitiveScores(prospect),...buildRecommendations(`${q} ${prospect.category}`,prospect)};
  }).filter((p:any)=>p.capacityScore>=60);

  const prospects:any[]=[]; let analyzed=0; let braveRequests=0;
  for(let index=0;index<baseProspects.length;index+=4){
    const batch=baseProspects.slice(index,index+4);
    const enriched=await Promise.all(batch.map(async(prospect:any)=>{
      try{
        const site=prospect.website?await analyzeWebsite(prospect.website).catch(()=>null):null;
        const publicProfiles=await searchPublicProfiles(prospect.name,prospect.city,prospect.website,{
          linkedin:!site?.contacts.linkedin,
          social:!site?.contacts.instagram||!site?.contacts.facebook,
          email:!site?.contacts.email,
        });
        braveRequests+=publicProfiles.apiRequests||0;
        if(site)analyzed++;
        const contacts={...(site?.contacts||{}),...publicProfiles,email:site?.contacts.email||publicProfiles.email,linkedin:site?.contacts.linkedin||publicProfiles.linkedin,instagram:site?.contacts.instagram||publicProfiles.instagram,facebook:site?.contacts.facebook||publicProfiles.facebook};
        const contactSources={phone:site?.contacts.phone?"Sitio oficial":prospect.phone?"Google Places":undefined,email:site?.contacts.email?"Sitio oficial":publicProfiles.email?"Búsqueda web":undefined,whatsapp:site?.contacts.whatsapp?"Sitio oficial":undefined,linkedin:site?.contacts.linkedin?"Sitio oficial":publicProfiles.linkedin?"Búsqueda web":undefined,instagram:site?.contacts.instagram?"Sitio oficial":publicProfiles.instagram?"Búsqueda web":undefined,facebook:site?.contacts.facebook?"Sitio oficial":publicProfiles.facebook?"Búsqueda web":undefined,website:prospect.website?"Google Places":undefined,mapsUrl:prospect.mapsUrl?"Google Places":undefined};
        const recommendations=buildRecommendations(`${q} ${prospect.category}`,{...prospect,...contacts},site?.audit);
        const merged={...prospect,...contacts,...recommendations,contactSources,phone:contacts.phone||prospect.phone,reason:recommendations.problems.join(" "),source:site?"Google Places + sitio web + búsqueda web":"Google Places + búsqueda web"};
        return {...merged,...definitiveScores(merged,site?.audit)};
      }catch{return prospect}
    }));
    prospects.push(...enriched);
  }
  prospects.sort((a:any,b:any)=>b.score-a.score);
  const result={mode:"live",prospects,usage:{google:1,brave:braveRequests},notice:prospects.length?`Se priorizaron ${prospects.length} empresas, se analizaron ${analyzed} sitios web y se completaron ${braveRequests} consultas web solo para datos faltantes.`:"No se encontraron empresas que superen el perfil económico definido."};
  await setCache(cacheKey,result).catch(()=>{});
  return NextResponse.json(result);
}
