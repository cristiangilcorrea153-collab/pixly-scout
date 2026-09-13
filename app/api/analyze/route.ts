import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations, searchPublicProfiles, type PublicProfiles } from "@/lib/website-analysis";

export async function POST(request:NextRequest){
  const {website,name,city,category,capacityScore}=await request.json() as {website?:string;name?:string;city?:string;category?:string;capacityScore?:number};
  if(!website)return NextResponse.json({error:"Sitio web no válido."},{status:400});
  try{
    const [site,publicProfiles]=await Promise.all([analyzeWebsite(website),name?searchPublicProfiles(name,city||"Chile",website):Promise.resolve({} as PublicProfiles)]);
    const contacts={...site.contacts,...publicProfiles,email:site.contacts.email||publicProfiles.email,linkedin:site.contacts.linkedin||publicProfiles.linkedin,instagram:site.contacts.instagram||publicProfiles.instagram,facebook:site.contacts.facebook||publicProfiles.facebook};
    return NextResponse.json({...site,contacts,recommendations:buildRecommendations(category||"",{website,capacityScore,...contacts},site.audit)});
  }
  catch{return NextResponse.json({error:"No fue posible analizar este sitio en este momento."},{status:502})}
}
