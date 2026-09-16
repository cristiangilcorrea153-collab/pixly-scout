import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const apiKey = process.env.APOLLO_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "Apollo no está configurado. Define APOLLO_API_KEY en las variables de entorno de Scout para activar la capa de decisores B2B.",
      provider: "apollo",
      configured: false,
    }, { status: 503 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud B2B inválida." }, { status: 400 });
  }

  const domains = Array.from(new Set((Array.isArray(body?.domains) ? body.domains : []).map((value: unknown) => String(value || "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").split("/")[0].trim().toLowerCase()).filter(Boolean))).slice(0, 1000);
  const titles = Array.from(new Set((Array.isArray(body?.titles) ? body.titles : []).map((value: unknown) => String(value || "").trim()).filter(Boolean))).slice(0, 20);
  const seniorities = Array.from(new Set((Array.isArray(body?.seniorities) ? body.seniorities : []).map((value: unknown) => String(value || "").trim()).filter(Boolean))).slice(0, 10);
  const organizationLocation = String(body?.organizationLocation || "Chile").trim() || "Chile";
  const perPage = Math.min(25, Math.max(1, Number(body?.perPage || 10)));

  if (!domains.length) return NextResponse.json({ error: "No hay dominios empresariales para buscar." }, { status: 400 });

  const params = new URLSearchParams();
  for (const domain of domains) params.append("q_organization_domains_list[]", domain);
  for (const title of titles) params.append("person_titles[]", title);
  for (const seniority of seniorities) params.append("person_seniorities[]", seniority);
  if (organizationLocation) params.append("organization_locations[]", organizationLocation);
  params.set("include_similar_titles", "false");
  params.set("per_page", String(perPage));
  params.set("page", "1");

  try {
    const response = await fetch(`https://api.apollo.io/api/v1/mixed_people/api_search?${params.toString()}`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({}),
      cache: "no-store",
    });

    const raw = await response.text();
    let data: any;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { return NextResponse.json({ error: `Apollo devolvió una respuesta inválida (HTTP ${response.status}).` }, { status: 502 }); }
    if (!response.ok) return NextResponse.json({ error: data?.message || data?.error || `Apollo respondió HTTP ${response.status}.` }, { status: response.status === 429 ? 429 : 502 });

    const people = Array.isArray(data?.people) ? data.people : [];
    return NextResponse.json({
      provider: "apollo",
      configured: true,
      total: Number(data?.total_entries || people.length || 0),
      people: people.map((person: any) => ({
        id: person.id,
        firstName: person.first_name,
        lastName: person.last_name_obfuscated,
        title: person.title,
        emailAvailable: Boolean(person.has_email),
        directPhoneAvailable: Boolean(person.has_direct_phone),
        organization: person.organization?.name,
        organizationDomain: person.organization?.primary_domain,
        linkedinAvailable: Boolean(person.linkedin_url),
      })),
    });
  } catch (error: any) {
    console.error("Scout Apollo B2B search failed", error);
    return NextResponse.json({ error: error?.message || "No fue posible conectar con Apollo." }, { status: 502 });
  }
}
