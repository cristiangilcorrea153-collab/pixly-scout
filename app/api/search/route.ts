import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations, definitiveScores } from "@/lib/website-analysis";
import { isAuthenticated } from "@/lib/auth";
import { getCache, setCache } from "@/lib/scout-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
  const braveKey=process.env.BRAVE_SEARCH_API_KEY;
  const googleKey=process.env.GOOGLE_PLACES_API_KEY;
  const provider=(process.env.SEARCH_PROVIDER||"brave").toLowerCase();

  if(provider!=="google" && braveKey){
    if(pageToken)return NextResponse.json({mode:"live",prospects:[],nextPageToken:null,usage:{google:0,brave:0},notice:"Brave Place Search no usa paginación aquí. Ejecuta otra variante de búsqueda para descubrir más empresas."});

    // v4 intentionally invalidates the previous cache generation. The older
    // cache could contain Brave ratings as zero, which made the UI's 4.0+ filter
    // hide every row even though the API had found valid businesses.
    const cacheKey=`place:v4:${q.toLowerCase()}|${city.toLowerCase()}|cl|100`;
    const cached=await getCache<any>(cacheKey);
    if(cached){
      const cachedProspects=Array.isArray(cached.prospects)?cached.prospects:[];
      const hasUsableRatings=cachedProspects.some((p:any)=>Number(p?.rating)>0);
      if(hasUsableRatings)return NextResponse.json({...cached,usage:{google:0,brave:0},notice:`Resultados reutilizados desde caché. ${cachedProspects.length} empresas disponibles sin nueva consulta Brave.`});
    }

    const params=new URLSearchParams({q,location:`${city} Chile`,country:"CL",search_lang:"es",ui_lang:"es-CL",units:"metric",count:"100"});
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    let response:Response;
    try{response=await fetch(`https://api.search.brave.com/res/v1/local/place_search?${params.toString()}`,{headers:{Accept:"application/json","X-Subscription-Token":braveKey},cache:"no-store",signal:controller.signal});}
    catch(error){console.error("Brave Place Search request failed",error);return NextResponse.json({error:"No fue posible conectar con Brave Place Search. Revisa la conexión, la clave y la cuota."},{status:502});}
    finally{clearTimeout(timeout);}
    if(!response.ok){const detail=await response.json().catch(()=>null) as any;console.error("Brave Place Search",response.status,detail);return NextResponse.json({error:"Brave Place Search no respondió correctamente. Revisa la clave, el plan Search y la cuota."},{status:502});}
    const rawBody = await response.text();
    let data:any = {};
    try { data = rawBody ? JSON.parse(rawBody) : {}; } catch (error) {
      console.error("Brave Place Search returned invalid JSON", { status: response.status, body: rawBody.slice(0,500), error });
      return NextResponse.json({error:"Brave Place Search devolvió una respuesta inválida. Revisa la clave/cuota del proveedor y vuelve a intentar."},{status:502});
    }
    const results=Array.isArray(data.results)?data.results:[];
    const stableId=(p:any)=>{const domain=typeof p.url==="string"?p.url.replace(/^https?:\/\//i,"").replace(/^www\./i,"").split("/")[0]:"";const phone=p.contact?.telephone||"";const address=p.postal_address?.displayAddress||"";const raw=(domain||`${p.title||""}|${address}|${phone}`).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");return `brave-${raw.slice(0,180)}`;};
    const profileUrl=(p:any,pattern:RegExp)=>Array.isArray(p.profiles)?p.profiles.find((profile:any)=>pattern.test(String(profile?.url||"")))?.url:undefined;
    const baseProspects=results.map((p:any)=>{
      const rating=Number(p.rating?.ratingValue ?? p.rating?.value ?? p.rating ?? 0);
      const reviews=Number(p.rating?.reviewCount ?? p.rating?.numberOfReviews ?? p.reviewCount ?? p.userRatingCount ?? 0);
      const website=typeof p.url==="string"&&/^https?:\/\//i.test(p.url)?p.url:undefined;
      const phone=p.contact?.telephone,email=p.contact?.email,address=p.postal_address?.displayAddress||"",category=Array.isArray(p.categories)&&p.categories.length?p.categories[0]:q;
      const capacityScore=Math.min(100,(reviews>=250?40:reviews>=100?34:reviews>=50?26:reviews>=25?16:6)+(rating>=4.5?20:rating>=4.1?15:8)+(website?15:0)+(p.price_range==="$$$$"?20:p.price_range==="$$$"?16:p.price_range==="$$"?12:4));
      const prospect:any={placeId:stableId(p),sourcePlaceId:p.id,name:p.title||"Empresa",category,address,city:p.postal_address?.addressLocality||city,latitude:Array.isArray(p.coordinates)?p.coordinates[0]:undefined,longitude:Array.isArray(p.coordinates)?p.coordinates[1]:undefined,rating,reviews,priceLevel:p.price_range,phone,email,website,linkedin:profileUrl(p,/linkedin\.com\/company\//i),instagram:profileUrl(p,/instagram\.com\//i),facebook:profileUrl(p,/facebook\.com\//i),mapsUrl:p.provider_url,capacityScore,estimatedBudget:"Desde $300.000 CLP/mes",recommendedService:capacityScore>=82?"Pixly Plus · USD 1.697":"Pixly Founder · USD 1.147",reason:website?`Negocio consolidado con ${reviews} reseñas; se auditará el sitio directamente sin consumir búsquedas web Brave.`:`Negocio activo con ${reviews} reseñas. Se priorizará encontrar datos de contacto sin búsquedas web innecesarias.`,status:"nuevo",source:"Brave Place Search",contactConfidence:(phone||email)?"alta":"media"};
      return {...prospect,...definitiveScores(prospect),...buildRecommendations(`${q} ${category}`,prospect)};
    });
    const prospects:any[]=[];let audited=0;
    for(let index=0;index<baseProspects.length;index+=6){const rows=await Promise.all(baseProspects.slice(index,index+6).map(async(prospect:any)=>{try{if(!prospect.website)return prospect;const site=await analyzeWebsite(prospect.website);audited++;const contacts={...site.contacts,phone:site.contacts.phone||prospect.phone,email:site.contacts.email||prospect.email,linkedin:site.contacts.linkedin||prospect.linkedin,instagram:site.contacts.instagram||prospect.instagram,facebook:site.contacts.facebook||prospect.facebook};const contactSources={phone:site.contacts.phone?"Sitio oficial":prospect.phone?"Brave Place Search":undefined,email:site.contacts.email?"Sitio oficial":prospect.email?"Brave Place Search":undefined,whatsapp:site.contacts.whatsapp?"Sitio oficial":undefined,linkedin:site.contacts.linkedin?"Sitio oficial":prospect.linkedin?"Brave Place Search":undefined,instagram:site.contacts.instagram?"Sitio oficial":prospect.instagram?"Brave Place Search":undefined,facebook:site.contacts.facebook?"Sitio oficial":prospect.facebook?"Brave Place Search":undefined,website:"Brave Place Search",mapsUrl:prospect.mapsUrl?"Brave Place Search":undefined};const recommendations=buildRecommendations(`${q} ${prospect.category}`,{...prospect,...contacts},site.audit);const merged={...prospect,...contacts,...recommendations,contactSources,source:"Brave Place Search + auditoría del sitio",reason:recommendations.problems.join(" ")};return {...merged,...definitiveScores(merged,site.audit)};}catch{return prospect;}}));prospects.push(...rows);}
    prospects.sort((a:any,b:any)=>b.score-a.score);
    const result={mode:"live",prospects,nextPageToken:null,usage:{google:0,brave:1},notice:`Brave devolvió ${results.length} resultados en 1 búsqueda. Se auditaron ${audited} sitios directamente; WhatsApp se busca primero en el sitio oficial sin consumir otra API.`};
    if(prospects.length>0)await setCache(cacheKey,{...result,usage:{google:0,brave:0}},1000*60*60*12);
    return NextResponse.json(result);
  }

  if(!googleKey)return NextResponse.json({mode:"demo",prospects:demo(q,city),notice:"Configura BRAVE_SEARCH_API_KEY para el modo recomendado o GOOGLE_PLACES_API_KEY con SEARCH_PROVIDER=google."});
  const body:any={textQuery:`${q} en ${city}`,pageSize:20,languageCode:"es",regionCode:"CL"};if(pageToken)body.pageToken=pageToken;
  const response=await fetch("https://places.googleapis.com/v1/places:searchText",{method:"POST",headers:{"content-type":"application/json","X-Goog-Api-Key":googleKey,"X-Goog-FieldMask":"places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount,places.priceLevel,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus,nextPageToken"},body:JSON.stringify(body)});
  if(!response.ok){const detail=await response.json().catch(()=>null) as any;const expired=pageToken&&response.status===400;console.error("Google Places Text Search",response.status,detail?.error?.status,detail?.error?.message);return NextResponse.json({error:expired?"La página de resultados venció. Presiona Buscar nuevamente y luego Cargar 20 más.":"Google Places no respondió correctamente. Intenta nuevamente en unos segundos."},{status:502});}
  const rawBody = await response.text();
  let data:any = {};
  try { data = rawBody ? JSON.parse(rawBody) : {}; } catch (error) {
    console.error("Google Places returned invalid JSON", { status: response.status, body: rawBody.slice(0,500), error });
    return NextResponse.json({error:"Google Places devolvió una respuesta inválida. Intenta nuevamente."},{status:502});
  }
  const baseProspects=(data.places||[]).map((p:any)=>{const hasWeb=!!p.websiteUri,reviews=p.userRatingCount||0,rating=p.rating||0,price=String(p.priceLevel||"");const capacityScore=Math.min(100,(reviews>=250?40:reviews>=100?34:reviews>=50?26:reviews>=25?16:6)+(rating>=4.5?20:rating>=4.1?15:8)+(hasWeb?15:0)+(/EXPENSIVE|VERY_EXPENSIVE/.test(price)?20:/MODERATE/.test(price)?12:4)+(p.businessStatus==="OPERATIONAL"?5:0));const prospect:any={placeId:p.id,name:p.displayName?.text||"Empresa",category:p.primaryTypeDisplayName?.text||p.types?.[0]?.replaceAll("_"," ")||q,address:p.formattedAddress||"",city,latitude:p.location?.latitude,longitude:p.location?.longitude,rating,reviews,priceLevel:price,phone:p.internationalPhoneNumber||p.nationalPhoneNumber,website:p.websiteUri,mapsUrl:p.googleMapsUri,capacityScore,estimatedBudget:"Desde $300.000 CLP/mes",recommendedService:capacityScore>=82?"Pixly Plus · USD 1.697":"Pixly Founder · USD 1.147",reason:hasWeb?`Negocio consolidado con ${reviews} reseñas; se realizará una auditoría técnica del sitio.`:`Negocio activo con ${reviews} reseñas y demanda comprobable, pero sin sitio web detectado.`,status:"nuevo",source:"Google Places",contactConfidence:"media"};return {...prospect,...definitiveScores(prospect),...buildRecommendations(`${q} ${prospect.category}`,prospect)};}).filter((p:any)=>p.capacityScore>=60);
  const prospects:any[]=[];let audited=0;for(let index=0;index<baseProspects.length;index+=6){const rows=await Promise.all(baseProspects.slice(index,index+6).map(async(prospect:any)=>{if(!prospect.website)return prospect;try{const site=await analyzeWebsite(prospect.website);audited++;const contacts={...site.contacts,phone:site.contacts.phone||prospect.phone,email:site.contacts.email||undefined};const contactSources={phone:site.contacts.phone?"Sitio oficial":prospect.phone?"Google Places":undefined,email:site.contacts.email?"Sitio oficial":undefined,whatsapp:site.contacts.whatsapp?"Sitio oficial":undefined};const recommendations=buildRecommendations(`${q} ${prospect.category}`,{...prospect,...contacts},site.audit);const merged={...prospect,...contacts,...recommendations,contactSources,source:"Google Places + auditoría del sitio",reason:recommendations.problems.join(" ")};return {...merged,...definitiveScores(merged,site.audit)};}catch{return prospect;}}));prospects.push(...rows);}
  prospects.sort((a:any,b:any)=>b.score-a.score);
  return NextResponse.json({mode:"live",prospects,nextPageToken:data.nextPageToken||null,usage:{google:1,brave:0},notice:`Google devolvió ${prospects.length} empresas. Para maximizar volumen y reducir coste, usa Brave como proveedor principal.`});
}
