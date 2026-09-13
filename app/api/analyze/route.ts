import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite } from "@/lib/website-analysis";

export async function POST(request:NextRequest){
  const {website}=await request.json() as {website?:string};
  if(!website)return NextResponse.json({error:"Sitio web no válido."},{status:400});
  try{return NextResponse.json(await analyzeWebsite(website));}
  catch{return NextResponse.json({error:"No fue posible analizar este sitio en este momento."},{status:502})}
}
