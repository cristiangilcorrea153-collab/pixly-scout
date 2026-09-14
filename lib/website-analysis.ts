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
    hasH1: boolean;
    hasNavigation: boolean;
    hasCta: boolean;
    hasAltCoverage: boolean;
    hasSocialLinks: boolean;
    hasOpenGraph: boolean;
    hasStructuredData: boolean;
    aestheticProblems: string[];
    navigationProblems: string[];
    mobileProblems: string[];
    conversionProblems: string[];
    seoProblems: string[];
    socialProblems: string[];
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
  performanceServices: string[];
  aestheticProblems: string[];
  navigationProblems: string[];
  mobileProblems: string[];
  conversionProblems: string[];
  seoProblems: string[];
  socialProblems: string[];
};

export function buildRecommendations(
  category: string,
  prospect: { capacityScore?: number; website?: string; email?: string; whatsapp?: string; linkedin?: string; instagram?: string; facebook?: string },
  audit?: WebsiteAnalysis["audit"],
): BusinessRecommendations {
  const problems: string[] = [];
  const pixlyServices = new Set<string>();
  const performanceServices = new Set<string>();
  const intelligenceServices = new Set<string>();
  const alojaServices = new Set<string>();
  const hotel = /hotel|hostal|resort|alojamiento|apart\s?hotel|cabañ/i.test(category);
  const aestheticProblems = [...(audit?.aestheticProblems || [])];
  const navigationProblems = [...(audit?.navigationProblems || [])];
  const mobileProblems = [...(audit?.mobileProblems || [])];
  const conversionProblems = [...(audit?.conversionProblems || [])];
  const seoProblems = [...(audit?.seoProblems || [])];
  const socialProblems = [...(audit?.socialProblems || [])];

  if (!prospect.website) {
    problems.push("No se detectó un sitio web propio para captar búsquedas, consultas o reservas.");
    aestheticProblems.push("No existe una experiencia visual propia verificable.");
    conversionProblems.push("La empresa depende de plataformas externas para generar contactos.");
    pixlyServices.add("Diseño y desarrollo de sitio web orientado a conversión");
    pixlyServices.add("Identidad visual digital y experiencia de marca");
    intelligenceServices.add("Pixly Signals AI — competencia, tendencias de búsqueda y señales de mercado");
    if (hotel) { alojaServices.add("Producto"); alojaServices.add("Presencia"); }
  }
  if (audit) {
    if (!audit.hasTitle || !audit.hasDescription) {
      pixlyServices.add("SEO técnico, arquitectura de contenidos y metadatos");
      intelligenceServices.add("Pixly Signals AI — competencia y oportunidades de búsqueda");
    }
    if (!audit.hasViewport || mobileProblems.length) pixlyServices.add("Diseño responsive y optimización de experiencia móvil");
    if (!audit.hasNavigation || navigationProblems.length) pixlyServices.add("Rediseño UX, arquitectura de información y navegación");
    if (!audit.hasCta || !audit.hasForm || conversionProblems.length) pixlyServices.add("CRO, llamados a la acción y formularios de captación");
    if (aestheticProblems.length) pixlyServices.add("Rediseño visual premium y sistema de diseño");
    problems.push(...aestheticProblems, ...navigationProblems, ...mobileProblems, ...conversionProblems, ...seoProblems, ...socialProblems);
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

  const networks = [prospect.instagram && "Instagram", prospect.facebook && "Facebook", prospect.linkedin && "LinkedIn"].filter(Boolean);
  if (!networks.length) {
    socialProblems.push("No se encontraron perfiles sociales corporativos verificables.");
    problems.push("No se encontraron perfiles sociales corporativos verificables.");
    performanceServices.add("Configuración y optimización de presencia en Meta y LinkedIn");
  } else {
    if (!prospect.instagram) socialProblems.push("Instagram no encontrado o no enlazado desde los canales oficiales.");
    if (!prospect.facebook) socialProblems.push("Facebook no encontrado o no enlazado desde los canales oficiales.");
    if (!prospect.linkedin) socialProblems.push("LinkedIn corporativo no encontrado; conviene validar si el canal es relevante para el negocio.");
    performanceServices.add("Auditoría y coherencia de perfiles sociales");
    performanceServices.add("Estrategia de contenidos y calendario multicanal");
  }
  if (socialProblems.length) {
    performanceServices.add("Optimización de campañas en Meta Ads, Google Ads y LinkedIn Ads");
    performanceServices.add("Creatividades, segmentación, remarketing y medición de conversiones");
    intelligenceServices.add("Pixly Marketing AI — rendimiento multicanal, CPA, CPL, ROAS y conversiones");
    intelligenceServices.add("Pixly Content AI — rendimiento creativo, fatiga e hipótesis A/B");
  }

  if (!problems.length) problems.push("La base digital está presente; conviene validar diferenciación, captación y rendimiento comercial.");
  if (!pixlyServices.size) pixlyServices.add("Auditoría digital, estrategia web y optimización de conversión");
  if (!performanceServices.size) performanceServices.add("Diagnóstico de campañas, redes y oportunidades de crecimiento");
  if (!intelligenceServices.size) intelligenceServices.add("Pixly Marketing AI — diagnóstico y priorización basada en datos");
  if ((prospect.capacityScore || 0) >= 75) intelligenceServices.add("Pixly Budget AI — presupuesto, retorno y escenarios de inversión");
  if (hotel) {
    alojaServices.add("Estrategia"); alojaServices.add("Presencia"); alojaServices.add("Captación");
    alojaServices.add("Conversión"); alojaServices.add("Medición");
  }

  return {
    problems: [...new Set(problems)],
    pixlyServices: [...pixlyServices],
    performanceServices: [...performanceServices],
    intelligenceServices: [...intelligenceServices],
    alojaServices: [...alojaServices],
    aestheticProblems: [...new Set(aestheticProblems)],
    navigationProblems: [...new Set(navigationProblems)],
    mobileProblems: [...new Set(mobileProblems)],
    conversionProblems: [...new Set(conversionProblems)],
    seoProblems: [...new Set(seoProblems)],
    socialProblems: [...new Set(socialProblems)],
  };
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
  const hasH1 = /<h1\b[^>]*>[^<]{3,}/i.test(home);
  const hasNavigation = /<nav\b/i.test(home) || /role=["']navigation["']/i.test(home);
  const hasCta = /cotiz|contact|reserv|agenda|compr|solicita|hablemos|whatsapp/i.test(home);
  const images = [...home.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
  const hasAltCoverage = !images.length || images.filter((img) => /alt=["'][^"']+["']/i.test(img)).length / images.length >= .7;
  const hasSocialLinks = links.some((href) => /instagram\.com|facebook\.com|linkedin\.com|tiktok\.com|youtube\.com/i.test(href));
  const hasOpenGraph = /property=["']og:(title|description|image)["']/i.test(home);
  const hasStructuredData = /application\/ld\+json/i.test(home);

  const aestheticProblems = [
    !hasH1 && "No se detectó una jerarquía visual clara mediante un encabezado principal.",
    !hasAltCoverage && "Varias imágenes no presentan texto alternativo, lo que afecta accesibilidad y comprensión.",
    !hasOpenGraph && "La marca puede mostrarse de forma poco cuidada al compartir el sitio en redes sociales.",
  ].filter(Boolean) as string[];
  const navigationProblems = [
    !hasNavigation && "No se detectó una estructura de navegación semántica y claramente identificable.",
    homeLinks.filter((href) => { try { return new URL(href).hostname === url.hostname; } catch { return false; } }).length < 3 && "El sitio presenta pocas rutas internas visibles para explorar servicios o contenidos.",
  ].filter(Boolean) as string[];
  const mobileProblems = [!hasViewport && "El sitio no declara una configuración móvil responsive."].filter(Boolean) as string[];
  const conversionProblems = [
    !hasCta && "No se detectó un llamado a la acción comercial claro.",
    !hasForm && "No se detectó un formulario para convertir visitas en oportunidades.",
    !whatsapp && "No se encontró un acceso directo a WhatsApp desde el sitio.",
  ].filter(Boolean) as string[];
  const seoProblems = [
    !hasTitle && "El sitio no presenta un título SEO adecuado.",
    !hasDescription && "Falta una descripción SEO clara para atraer clics desde buscadores.",
    !hasH1 && "No se detectó un H1 que comunique el servicio principal.",
    !hasStructuredData && "No se detectaron datos estructurados para ayudar a los buscadores a interpretar el negocio.",
  ].filter(Boolean) as string[];
  const socialProblems = [
    !hasSocialLinks && "El sitio no enlaza perfiles sociales corporativos.",
    !hasOpenGraph && "No se detectó configuración Open Graph para compartir contenidos correctamente.",
  ].filter(Boolean) as string[];

  const phone = tel?.replace(/^tel:/i, "").split(/[?;]/)[0];
  let whatsappNumber: string | undefined;
  if (whatsapp) {
    try {
      const whatsappUrl = new URL(whatsapp);
      const candidate = whatsappUrl.hostname.includes("wa.me") ? whatsappUrl.pathname.replace(/\D/g, "") : (whatsappUrl.searchParams.get("phone") || "").replace(/\D/g, "");
      if (/^56\d{9}$/.test(candidate)) whatsappNumber = candidate;
    } catch { /* Enlace sin número chileno válido. */ }
  }
  const allProblems = [...aestheticProblems, ...navigationProblems, ...mobileProblems, ...conversionProblems, ...seoProblems, ...socialProblems];
  return {
    contacts: {
      email: emails[0], phone, whatsapp: whatsappNumber,
      linkedin: social("linkedin.com"), instagram: social("instagram.com"), facebook: social("facebook.com"),
      contactConfidence: emails[0] || phone || whatsapp ? "alta" : "media",
    },
    audit: {
      hasTitle, hasDescription, hasViewport, hasForm, hasH1, hasNavigation, hasCta,
      hasAltCoverage, hasSocialLinks, hasOpenGraph, hasStructuredData,
      aestheticProblems, navigationProblems, mobileProblems, conversionProblems, seoProblems, socialProblems,
      summary: allProblems.length ? `Se detectaron ${allProblems.length} oportunidades verificables en el sitio.` : "La base técnica está presente; conviene realizar una revisión visual y comercial manual.",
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
