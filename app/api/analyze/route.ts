import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations } from "@/lib/website-analysis";
import { searchPublicProfilesOptimized } from "@/lib/brave-enrichment";
import { isAuthenticated } from "@/lib/auth";

export async function POST(request:NextRequest){
  if(!await isAuthenticated())return NextResponse.json({error:"No autorizado"},{status:401});
  const {website,name,city,category,capacityScore,phone,websiteOnly}=await request.json() as {website?:string;name?:string;city?:string;category?:string;capacityScore?:number;phone?:string;websiteOnly?:boolean};
  if(!website&&!name)return NextResponse.json({error:"Se necesita un sitio web o el nombre de la empresa."},{status:400});
  try{
    // Always audit the official website first. This is free of Brave Search API calls.
    const site=website?await analyzeWebsite(website,phone).catch(()=>null):null;
    const publicProfiles=!websiteOnly&&name?await searchPublicProfilesOptimized(name,city||"Chile",website,{
      linkedin:!site?.contacts.linkedin,
      social:!site?.contacts.instagram||!site?.contacts.facebook,
      email:!site?.contacts.email,
      whatsapp:!site?.contacts.whatsapp,
    }):{apiRequests:0};
    const contacts={
      ...(site?.contacts||{}),...publicProfiles,
      email:site?.contacts.email||publicProfiles.email,
      linkedin:site?.contacts.linkedin||publicProfiles.linkedin,
      instagram:site?.contacts.instagram||publicProfiles.instagram,
      facebook:site?.contacts.facebook||publicProfiles.facebook,
      whatsapp:site?.contacts.whatsapp||publicProfiles.whatsapp,
    };
    const contactSources={
      phone:site?.contacts.phone?"Sitio oficial":undefined,
      email:site?.contacts.email?"Sitio oficial":publicProfiles.email?"Búsqueda web":undefined,
      whatsapp:site?.contacts.whatsapp?"Sitio oficial":publicProfiles.whatsapp?"Búsqueda web":undefined,
      linkedin:site?.contacts.linkedin?"Sitio oficial":publicProfiles.linkedin?"Búsqueda web":undefined,
      instagram:site?.contacts.instagram?"Sitio oficial":publicProfiles.instagram?"Búsqueda web":undefined,
      facebook:site?.contacts.facebook?"Sitio oficial":publicProfiles.facebook?"Búsqueda web":undefined,
    };
    const recommendations=buildRecommendations(category||"",{website,capacityScore,...contacts},site?.audit);
    return NextResponse.json({audit:site?.audit||null,contacts,contactSources,usage:{google:0,brave:publicProfiles.apiRequests||0},recommendations});
  }catch{
    return NextResponse.json({error:"No fue posible analizar esta empresa en este momento."},{status:502});
  }
}
