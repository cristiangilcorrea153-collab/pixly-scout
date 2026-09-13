import { NextRequest, NextResponse } from "next/server";

function safeUrl(value:string){try{const u=new URL(value);if(!["http:","https:"].includes(u.protocol))return null;const h=u.hostname.toLowerCase();if(h==="localhost"||h.endsWith(".local")||/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h))return null;return u}catch{return null}}
function first(pattern:RegExp,html:string){return html.match(pattern)?.[1]?.replaceAll("&amp;","&")}

export async function POST(request:NextRequest){
  const {website}=await request.json() as {website?:string}; const url=safeUrl(website||""); if(!url)return NextResponse.json({error:"Sitio web no válido."},{status:400});
  const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),8000);
  try{const response=await fetch(url,{signal:controller.signal,headers:{"user-agent":"PixlyLeadIntelligence/1.0"},redirect:"follow"});if(!response.ok)throw new Error("No se pudo abrir el sitio");const html=(await response.text()).slice(0,750000);
    const emails=[...new Set((html.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)||[]).filter(x=>!x.match(/example|sentry|wixpress/i)))];
    const links=[...html.matchAll(/href=["']([^"']+)["']/gi)].map(x=>x[1]); const social=(domain:string)=>links.find(x=>x.toLowerCase().includes(domain));
    const phone=first(/(?:tel:)([^"'<>\s]+)/i,html); const wa=links.find(x=>/wa\.me|api\.whatsapp\.com/i.test(x));
    const hasTitle=/<title[^>]*>[^<]{3,}<\/title>/i.test(html); const hasDescription=/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i.test(html)||/<meta[^>]+content=["'][^"']{20,}["'][^>]+name=["']description["']/i.test(html); const hasViewport=/name=["']viewport["']/i.test(html); const hasForm=/<form\b/i.test(html);
    const missing=[!hasTitle&&"título SEO",!hasDescription&&"descripción",!hasViewport&&"configuración móvil",!hasForm&&"formulario de contacto"].filter(Boolean);
    return NextResponse.json({contacts:{email:emails[0],phone,whatsapp:wa?.replace(/\D/g,"").slice(-12),linkedin:social("linkedin.com"),instagram:social("instagram.com"),facebook:social("facebook.com"),contactConfidence:emails[0]||phone?"alta":"media"},audit:{hasTitle,hasDescription,hasViewport,hasForm,summary:missing.length?`Se detectaron oportunidades en ${missing.join(", ")}.`:"La base técnica está presente; conviene revisar propuesta, diseño y conversión."}});
  }catch{return NextResponse.json({error:"No fue posible analizar este sitio en este momento."},{status:502})}finally{clearTimeout(timer)}
}
