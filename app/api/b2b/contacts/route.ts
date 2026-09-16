import { NextRequest, NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeDomain(value: unknown) {
  return String(value || "")
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .trim()
    .toLowerCase();
}

const SENIORITY_MAP: Record<string, string> = {
  owner: "Founder/Owner",
  founder: "Founder/Owner",
  c_suite: "C-Suite",
  partner: "Partner",
  vp: "Vice President",
  head: "Head",
  director: "Director",
  manager: "Manager",
};

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const apiKey = process.env.PROSPEO_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "Prospeo no está configurado. Define PROSPEO_API_KEY en las variables de entorno de Scout para activar la capa de decisores B2B.",
      provider: "prospeo",
      configured: false,
    }, { status: 503 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud B2B inválida." }, { status: 400 });
  }

  const domains = Array.from(new Set((Array.isArray(body?.domains) ? body.domains : [])
    .map(normalizeDomain)
    .filter(Boolean))).slice(0, 500);
  const titles = Array.from(new Set((Array.isArray(body?.titles) ? body.titles : [])
    .map((value: unknown) => String(value || "").trim())
    .filter(Boolean))).slice(0, 20);
  const seniorities = Array.from(new Set((Array.isArray(body?.seniorities) ? body.seniorities : [])
    .map((value: unknown) => SENIORITY_MAP[String(value || "").trim()] || String(value || "").trim())
    .filter(Boolean))).slice(0, 10);
  const action = String(body?.action || "search").trim();
  const personId = String(body?.personId || "").trim();
  const enrichMobile = Boolean(body?.enrichMobile);

  if (action === "enrich") {
    if (!personId) return NextResponse.json({ error: "Falta personId para enriquecer el contacto." }, { status: 400 });

    try {
      const response = await fetch("https://api.prospeo.io/enrich-person", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-KEY": apiKey },
        body: JSON.stringify({
          only_verified_email: !enrichMobile,
          enrich_mobile: enrichMobile,
          data: { person_id: personId },
        }),
        cache: "no-store",
      });
      const raw = await response.text();
      let data: any;
      try { data = raw ? JSON.parse(raw) : {}; }
      catch { return NextResponse.json({ error: `Prospeo devolvió una respuesta inválida (HTTP ${response.status}).` }, { status: 502 }); }
      if (!response.ok || data?.error) {
        const code = data?.error_code ? ` (${data.error_code})` : "";
        return NextResponse.json({ error: data?.message || `Prospeo respondió con error${code}.` }, { status: response.status === 429 ? 429 : 502 });
      }

      const person = data?.person || {};
      return NextResponse.json({
        provider: "prospeo",
        configured: true,
        charged: !Boolean(data?.free_enrichment),
        person: {
          id: person.person_id || personId,
          firstName: person.first_name,
          lastName: person.last_name,
          title: person.current_job_title || person.job_title,
          email: person.email?.email || person.email_address || person.email,
          mobile: person.mobile?.number || person.mobile_number || person.mobile,
          linkedin: person.linkedin_url,
          organization: data?.company?.name || person.company_name,
          organizationDomain: data?.company?.website || person.company_website,
        },
      });
    } catch (error: any) {
      console.error("Scout Prospeo B2B enrichment failed", error);
      return NextResponse.json({ error: error?.message || "No fue posible conectar con Prospeo." }, { status: 502 });
    }
  }

  if (!domains.length) return NextResponse.json({ error: "No hay dominios empresariales para buscar." }, { status: 400 });

  const filters: any = {
    company: { websites: { include: domains } },
  };
  if (titles.length) filters.person_job_title = { include: titles, match_mode: "CONTAINS" };
  if (seniorities.length) filters.person_seniority = { include: seniorities };

  try {
    const response = await fetch("https://api.prospeo.io/search-person", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-KEY": apiKey },
      body: JSON.stringify({ page: 1, filters }),
      cache: "no-store",
    });
    const raw = await response.text();
    let data: any;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { return NextResponse.json({ error: `Prospeo devolvió una respuesta inválida (HTTP ${response.status}).` }, { status: 502 }); }
    if (!response.ok || data?.error) {
      const code = data?.error_code ? ` (${data.error_code})` : "";
      return NextResponse.json({ error: data?.message || `Prospeo respondió con error${code}.` }, { status: response.status === 429 ? 429 : 502 });
    }

    const results = Array.isArray(data?.results) ? data.results : [];
    const people = results.map((result: any) => {
      const person = result?.person || {};
      const company = result?.company || {};
      return {
        id: person.person_id,
        firstName: person.first_name,
        lastName: person.last_name,
        title: person.current_job_title || person.job_title,
        emailAvailable: Boolean(person.email),
        directPhoneAvailable: Boolean(person.mobile),
        organization: company.name || person.company_name,
        organizationDomain: company.website || person.company_website,
        linkedinAvailable: Boolean(person.linkedin_url),
        email: null,
        mobile: null,
      };
    }).filter((person: any) => person.id);

    return NextResponse.json({
      provider: "prospeo",
      configured: true,
      chargedSearch: !Boolean(data?.free),
      total: Number(data?.pagination?.total_count || people.length || 0),
      people,
    });
  } catch (error: any) {
    console.error("Scout Prospeo B2B search failed", error);
    return NextResponse.json({ error: error?.message || "No fue posible conectar con Prospeo." }, { status: 502 });
  }
}
