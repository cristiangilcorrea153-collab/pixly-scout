import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, searchPublicProfiles, type PublicProfiles } from "@/lib/website-analysis";

export async function POST(request:NextRequest){
  const {website,name,city}=await request.json() as {website?:string;name?:string;city?:string};
  if(!website)return NextResponse.json({error:"Sitio web no válido."},{status:400});
  try{
    const [site,publicProfiles]=await Promise.all([analyzeWebsite(website),name?searchPublicProfiles(name,city||"Chile",website):Promise.resolve({} as PublicProfiles)]);
    return NextResponse.json({...site,contacts:{...site.contacts,...publicProfiles,email:site.contacts.email||publicProfiles.email,linkedin:site.contacts.linkedin||publicProfiles.linkedin,instagram:site.contacts.instagram||publicProfiles.instagram,facebook:site.contacts.facebook||publicProfiles.facebook}});
  }
  catch{return NextResponse.json({error:"No fue posible analizar este sitio en este momento."},{status:502})}
}
