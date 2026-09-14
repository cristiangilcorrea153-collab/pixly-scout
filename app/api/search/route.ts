import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations, definitiveScores } from "@/lib/website-analysis";
import { isAuthenticated } from "@/lib/auth";
import { getCache, setCache } from "@/lib/scout-store";

const demoCompanies = [
  ["ClimaSur Servicios","Climatización",92,4.8,87,"Providencia","+56 2 2345 6789","contacto@climasur.cl"],
  ["Constructora Norte","Construcción",84,4.5,42,"Las Condes","+56 2 2789 4455","ventas@constructoranorte.cl"],
  ["Dental Nova","Clínica dental",78,4.7,156,"Ñuñoa","+56 2 2456 2100",null],
  ["Inmobiliaria Andes","Inmobiliaria",71,4.2,31,"Vitacura","+56 2 2666 1190","hola@inmobiliariaandes.cl"],
  ["Bistró Central","Restaurante",64,4.6,328,"Santiago","+56 2 2638 0098",null],
] as const;

function demo(q:string,city:string){return demoCompanies.map((x,i)=>({placeId:`demo-${i+1}`,name:x[0],category:i===0?q||x[1]:x[1],address:["Av. Providencia 1845","Los Militares 4777","Irarrázaval 2890","Nueva Costanera 3810","Lastarria 88"][i],city:i===0?city:x[5],latitude:-33.40-i*.012,longitude:-70.58-i*.013,rating:x[3],reviews:x[4],phone:x[6],email:x[7],whatsapp:i%2===0?`569${87654321-i*10101}`:undefined,website:i!==2?["https://example.com","https://example.org",null,"https://example.net","https://example.edu"][i]:undefined,linkedin:i===1||i===3?"https://linkedin.com":undefined,instagram:i===0||i===2||i===4?"https://instagram.com":undefined,facebook:i===2?"https://facebook.com":undefined,mapsUrl:"https://maps.google.com",score:x[2],reason:"Resultado demostrativo pendiente de auditoría.",status:"nuevo",source:"demostración",contactConfidence:x[7]?"alta":"media"}));}

export async function GET(request:NextRequest){
  if(!await isAuthenticated())return NextResponse.json({error:"No autorizado"},{status:401});
  const q=request.nextUrl.searchParams.get("q")?.trim()||"empresas";
  const city=request.nextUrl.searchParams.get("city")?.trim()||"Santiago";
  const pageToken=request.nextUrl.searchParams.get("pageToken")?.trim()||"";
  const key=process.env.GOOGLE_PLACES_API_KEY;
  if(!key)return NextResponse.json({mode:"demo",prospects:demo(q,city),notice:"Configura Google Places para activar resultados reales."});

  const cacheKey=`search-v2-${encodeURIComponent(`${q}|${city}|${pageToken}`.toLowerCase())}`;
  const cached=await getCache<any>(cacheKey).catch(()=>null);
  if(cached)return NextResponse.json({...cached,cached:true,usage:{google:0,brave:0},notice:`Resultados reutilizados desde caché. ${cached.notice||""}`});

  const body:any={pageSize:20,languageCode:"es",regionCode:"CL"};
  if(pageToken)body.pageToken=pageToken;else body.textQuery=`${q} en ${city}`;
  const response=await fetch("https://places.googleapis.com/v1/places:searchText",{
    method:"POST",
    headers:{"content-type":"application/json","X-Goog-Api-Key":key,"X-Goog-FieldMask":"places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount,places.priceLevel,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus,nextPageToken"},
    body:JSON.stringify(body),
  });
  if(!response.ok)return NextResponse.json({error:"Google Places no respondió correctamente."},{status:502});
  const data=await response.json() as any;
  const baseProspects=(data.places||[]).map((p:any)=>{
    const hasWeb=!!p.websiteUri; const reviews=p.userRatingCount||0; const rating=p.rating||0; const price=String(p.priceLevel||"");
    const capacityScore=Math.min(100,(reviews>=250?40:reviews>=100?34:reviews>=50?26:reviews>=25?16:6)+(rating>=4.5?20:rating>=4.1?15:8)+(hasWeb?15:0)+(/EXPENSIVE|VERY_EXPENSIVE/.test(price)?20:/MODERATE/.test(price)?12:4)+(p.businessStatus==="OPERATIONAL"?5:0));
    const recommendedService=capacityScore>=82?"Pixly Plus · USD 1.697":"Pixly Founder · USD 1.147";
    const reason=hasWeb?`Negocio consolidado con ${reviews} reseñas; se realizará una auditoría técnica del sitio sin consumir búsquedas de enriquecimiento.`:`Negocio activo con ${reviews} reseñas y demanda comprobable, pero sin sitio web detectado.`;
    const prospect:any={placeId:p.id,name:p.displayName?.text||"Empresa",category:p.primaryTypeDisplayName?.text||p.types?.[0]?.replaceAll("_"," ")||q,address:p.formattedAddress||"",city,latitude:p.location?.latitude,longitude:p.location?.longitude,rating,reviews,priceLevel:price,phone:p.internationalPhoneNumber||p.nationalPhoneNumber,website:p.websiteUri,mapsUrl:p.googleMapsUri,capacityScore,estimatedBudget:"Desde $300.000 CLP/mes",recommendedService,reason,status:"nuevo",source:"Google Places",contactConfidence:"media"};
    return {...prospect,...definitiveScores(prospect),...buildRecommendations(`${q} ${prospect.category}`,prospect)};
  }).filter((p:any)=>p.capacityScore>=60);

  const prospects:any[]=[]; let audited=0;
  for(let index=0;index<baseProspects.length;index+=4){
    const batch=baseProspects.slice(index,index+4);
    const rows=await Promise.all(batch.map(async(prospect:any)=>{
      if(!prospect.website)return prospect;
      try{
        const site=await analyzeWebsite(prospect.website);
        audited++;
        const contacts={...site.contacts,phone:site.contacts.phone||prospect.phone};
        const contactSources={phone:site.contacts.phone?"Sitio oficial":prospect.phone?"Google Places":undefined,email:site.contacts.email?"Sitio oficial":undefined,whatsapp:site.contacts.whatsapp?"Sitio oficial":undefined,linkedin:site.contacts.linkedin?"Sitio oficial":undefined,instagram:site.contacts.instagram?"Sitio oficial":undefined,facebook:site.contacts.facebook?"Sitio oficial":undefined,website:"Google Places",mapsUrl:"Google Places"};
        const recommendations=buildRecommendations(`${q} ${prospect.category}`,{...prospect,...contacts},site.audit);
        const merged={...prospect,...contacts,...recommendations,contactSources,source:"Google Places + auditoría del sitio",reason:recommendations.problems.join(" ")};
        return {...merged,...definitiveScores(merged,site.audit)};
      }catch{return prospect;}
    }));
    prospects.push(...rows);
  }
  prospects.sort((a:any,b:any)=>b.score-a.score);
  const result={mode:"live",prospects,nextPageToken:data.nextPageToken||null,usage:{google:1,brave:0},notice:`Se encontraron ${prospects.length} empresas y se auditaron ${audited} sitios. No se consumieron consultas Brave; selecciona solo los prospectos que quieras enriquecer.`};
  await setCache(cacheKey,result).catch(()=>{});
  return NextResponse.json(result);
}
