export type WebsiteAnalysis = {
  contacts: {
    email?: string;
    phone?: string;
    whatsapp?: string;
    linkedin?: string;
    instagram?: string;
    facebook?: string;
    contactConfidence: "alta" | "media";
  };
  audit: {
    hasTitle: boolean;
    hasDescription: boolean;
    hasViewport: boolean;
    hasForm: boolean;
    summary: string;
  };
};

export type PublicProfiles = {
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  email?: string;
  apiRequests?: number;
};

export type BusinessRecommendations = {
  problems: string[];
  intelligenceServices: string[];
  pixlyServices: string[];
  alojaServices: string[];
};

export function buildRecommendations(
  category: string,
  prospect: { capacityScore?: number; website?: string; email?: string; whatsapp?: string; linkedin?: string; instagram?: string; facebook?: string },
  audit?: WebsiteAnalysis["audit"],
): BusinessRecommendations {
  const problems: string[] = [];
  const intelligenceServices = new Set<string>();
  const pixlyServices = new Set<string>();
  const alojaServices = new Set<string>();
  const hotel = /hotel|hostal|resort|alojamiento|apart\s?hotel|cabañ/i.test(category);

  if (!prospect.website) {
    problems.push("No se detectó un sitio web propio para captar búsquedas, consultas o reservas.");
    pixlyServices.add("Diseño y desarrollo de sitio web orientado a conversión");
    intelligenceServices.add("Pixly Signals AI — competencia, tendencias de búsqueda y señales de mercado");
    intelligenceServices.add("Pixly Audience AI — recorridos, puntos de abandono y oportunidades de remarketing");
    if (hotel) { alojaServices.add("Producto"); alojaServices.add("Presencia"); }
  }
  if (audit && !audit.hasTitle) {
    problems.push("El sitio no presenta un título SEO adecuado.");
    pixlyServices.add("SEO técnico y optimización de contenidos");
    intelligenceServices.add("Pixly Signals AI — competencia, tendencias de búsqueda y señales de mercado");
    if (hotel) alojaServices.add("Captación");
  }
  if (audit && !audit.hasDescription) {
    problems.push("Falta una descripción SEO clara para atraer clics desde buscadores.");
    pixlyServices.add("Estrategia SEO y redacción de metadatos");
    intelligenceServices.add("Pixly Content AI — rendimiento creativo, comparación de mensajes e hipótesis A/B");
    if (hotel) alojaServices.add("Captación");
  }
  if (audit && !audit.hasViewport) {
    problems.push("La experiencia móvil no está correctamente configurada.");
    pixlyServices.add("Optimización web y experiencia móvil");
    intelligenceServices.add("Pixly Audience AI — segmentación, recorridos y puntos de abandono");
    if (hotel) alojaServices.add("Producto");
  }
  if (audit && !audit.hasForm) {
    problems.push("No se detectó un formulario que convierta visitas en oportunidades.");
    pixlyServices.add("Optimización de conversión y formularios de contacto");
    intelligenceServices.add("Pixly Audience AI — segmentación, recorridos y oportunidades de remarketing");
    if (hotel) alojaServices.add("Conversión");
  }
  if (!prospect.email) {
    problems.push("No se encontró un correo comercial público.");
    pixlyServices.add("Optimización de canales de contacto");
  }
  if (!prospect.whatsapp) {
    problems.push("No se detectó un canal directo de WhatsApp.");
    pixlyServices.add("Integración de WhatsApp y automatización comercial");
    if (hotel) alojaServices.add("Conversión");
  }
  if (!prospect.instagram && !prospect.facebook && !prospect.linkedin) {
    problems.push("No se encontraron perfiles sociales corporativos verificables.");
    pixlyServices.add("Estrategia y gestión de presencia en redes sociales");
    intelligenceServices.add("Pixly Marketing AI — rendimiento multicanal y recomendaciones sobre campañas");
    intelligenceServices.add("Pixly Content AI — rendimiento creativo, fatiga publicitaria e hipótesis A/B");
    if (hotel) { alojaServices.add("Presencia"); alojaServices.add("Red de Embajadores Aloja"); }
  }
  if (!problems.length) {
    problems.push("La base digital está presente; falta validar diferenciación, captación y rendimiento comercial.");
    pixlyServices.add("Auditoría digital, estrategia de crecimiento y optimización de conversión");
    intelligenceServices.add("Pixly Marketing AI — rendimiento multicanal, CPA, CPL, ROAS y conversiones");
    intelligenceServices.add("Pixly Signals AI — competencia, tendencias de búsqueda y señales de mercado");
    if (hotel) { alojaServices.add("Estrategia"); alojaServices.add("Medición"); }
  }
  if (hotel) {
    alojaServices.add("Estrategia");
    alojaServices.add("Medición");
    alojaServices.add("Transferencia");
  }
  if ((prospect.capacityScore || 0) >= 75) {
    intelligenceServices.add("Pixly Budget AI — presupuesto, retorno y escenarios de inversión");
  }
  if (!intelligenceServices.size) {
    intelligenceServices.add("Pixly Marketing AI — rendimiento multicanal, CPA, CPL, ROAS y conversiones");
  }
  return { problems, intelligenceServices: [...intelligenceServices], pixlyServices: [...pixlyServices], alojaServices: [...alojaServices] };
}

function companyTokens(name: string) {
  const ignored = new Set(["restaurant", "restaurante", "spa", "ltda", "limitada", "chile", "santiago", "servicios", "empresa"]);
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((token) => token.length >= 4 && !ignored.has(token));
}

export async function searchPublicProfiles(name: string, city: string, website?: string, needs: { linkedin?: boolean; social?: boolean; email?: boolean } = { linkedin: true, social: true, email: true }): Promise<PublicProfiles> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return {};
  const domain = website ? safeUrl(website)?.hostname.replace(/^www\./, "") : undefined;
  const runSearch = async (query: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&country=cl&search_lang=es`, {
        signal: controller.signal,
        headers: { Accept: "application/json", "X-Subscription-Token": key },
      });
      if (!response.ok) return [];
      const data = await response.json() as any;
      return data.web?.results || [];
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    const queries = [
      needs.linkedin ? runSearch(`"${name}" "${city}" site:linkedin.com/company`) : Promise.resolve([]),
      needs.social || needs.email ? runSearch(`"${name}" "${city}" (site:instagram.com OR site:facebook.com OR "${website || ""}")`) : Promise.resolve([]),
    ];
    const [linkedinResults, socialResults] = await Promise.all(queries);
    const tokens = companyTokens(name);
    const results = [...linkedinResults, ...socialResults].filter((result: any) => {
      const text = `${result.title || ""} ${result.description || ""} ${result.url || ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return tokens.length === 0 || tokens.some((token) => text.includes(token)) || (domain && text.includes(domain));
    });
    const urlFor = (pattern: RegExp) => results.find((result: any) => pattern.test(result.url || ""))?.url;
    const allText = results.map((result: any) => `${result.title || ""} ${result.description || ""}`).join(" ");
    const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
    return {
      linkedin: urlFor(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\//i),
      instagram: urlFor(/https?:\/\/(?:www\.)?instagram\.com\/(?!p\/|reel\/|stories\/)/i),
      facebook: urlFor(/https?:\/\/(?:www\.)?facebook\.com\/(?!share\/|posts\/|watch\/)/i),
      email,
      apiRequests: Number(Boolean(needs.linkedin)) + Number(Boolean(needs.social || needs.email)),
    };
  } catch {
    return { apiRequests: 0 };
  }
}

function safeUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
    ) return null;
    return url;
  } catch {
    return null;
  }
}

async function download(url: URL) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "PixlyLeadIntelligence/1.0" },
      redirect: "follow",
    });
    if (!response.ok) throw new Error("No se pudo abrir el sitio");
    return (await response.text()).slice(0, 750000);
  } finally {
    clearTimeout(timer);
  }
}

function linksFrom(html: string, base: URL) {
  return [...html.matchAll(/href=["']([^"']+)["']/gi)]
    .map((match) => {
      try { return new URL(match[1], base).toString(); } catch { return ""; }
    })
    .filter(Boolean);
}

export async function analyzeWebsite(value: string): Promise<WebsiteAnalysis> {
  const url = safeUrl(value);
  if (!url) throw new Error("Sitio web no válido.");

  const home = await download(url);
  const homeLinks = linksFrom(home, url);
  const contactUrl = homeLinks.find((href) => {
    try {
      const candidate = new URL(href);
      return candidate.hostname === url.hostname && /contact|contacto|empresa|nosotros/i.test(candidate.pathname);
    } catch { return false; }
  });
  let html = home;
  if (contactUrl && contactUrl !== url.toString()) {
    try { html += "\n" + await download(new URL(contactUrl)); } catch { /* La portada sigue siendo útil. */ }
  }

  const links = linksFrom(html, url);
  const emails = [...new Set(
    (html.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])
      .filter((email) => !/example|sentry|wixpress|domain/i.test(email))
      .filter((email) => !/\.(png|jpe?g|gif|svg|webp|avif|css|js|woff2?)$/i.test(email)),
  )];
  const social = (domain: string) => links.find((href) => href.toLowerCase().includes(domain));
  const tel = links.find((href) => href.toLowerCase().startsWith("tel:"));
  const whatsapp = links.find((href) => /wa\.me|api\.whatsapp\.com|whatsapp\.com\/send/i.test(href));
  const hasTitle = /<title[^>]*>[^<]{3,}<\/title>/i.test(home);
  const hasDescription = /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i.test(home) || /<meta[^>]+content=["'][^"']{20,}["'][^>]+name=["']description["']/i.test(home);
  const hasViewport = /name=["']viewport["']/i.test(home);
  const hasForm = /<form\b/i.test(html);
  const missing = [!hasTitle && "título SEO", !hasDescription && "descripción", !hasViewport && "configuración móvil", !hasForm && "formulario de contacto"].filter(Boolean);
  const phone = tel?.replace(/^tel:/i, "").split(/[?;]/)[0];
  let whatsappNumber: string | undefined;
  if (whatsapp) {
    try {
      const whatsappUrl = new URL(whatsapp);
      const candidate = whatsappUrl.hostname.includes("wa.me")
        ? whatsappUrl.pathname.replace(/\D/g, "")
        : (whatsappUrl.searchParams.get("phone") || "").replace(/\D/g, "");
      if (/^56\d{9}$/.test(candidate)) whatsappNumber = candidate;
    } catch { /* Se omiten enlaces que no contienen un número chileno válido. */ }
  }

  return {
    contacts: {
      email: emails[0],
      phone,
      whatsapp: whatsappNumber,
      linkedin: social("linkedin.com"),
      instagram: social("instagram.com"),
      facebook: social("facebook.com"),
      contactConfidence: emails[0] || phone || whatsapp ? "alta" : "media",
    },
    audit: {
      hasTitle,
      hasDescription,
      hasViewport,
      hasForm,
      summary: missing.length ? `Se detectaron oportunidades en ${missing.join(", ")}.` : "La base técnica está presente; conviene revisar propuesta, diseño y conversión.",
    },
  };
}

export function definitiveScores(prospect: {
  capacityScore: number;
  phone?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  mapsUrl?: string;
}, audit?: WebsiteAnalysis["audit"]) {
  const needScore = prospect.website
    ? audit
      ? Math.min(95, 45 + (!audit.hasTitle ? 12 : 0) + (!audit.hasDescription ? 12 : 0) + (!audit.hasViewport ? 12 : 0) + (!audit.hasForm ? 12 : 0))
      : 65
    : 90;
  const contactabilityScore = Math.min(100,
    (prospect.phone ? 35 : 0) +
    (prospect.email ? 25 : 0) +
    (prospect.whatsapp ? 20 : 0) +
    (prospect.website ? 10 : 0) +
    (prospect.linkedin || prospect.instagram || prospect.facebook ? 5 : 0) +
    (prospect.mapsUrl ? 5 : 0),
  );
  return {
    needScore,
    contactabilityScore,
    score: Math.round(prospect.capacityScore * 0.4 + needScore * 0.4 + contactabilityScore * 0.2),
  };
}
