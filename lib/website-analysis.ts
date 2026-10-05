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

function selectPriorityProblems(groups: string[][], fallback: string[]) {
  const selected: string[] = [];
  const seen = new Set<string>();
  const add = (problem?: string) => {
    const clean = problem?.trim();
    if (!clean) return;
    const key = clean.toLowerCase().replace(/[^a-záéíóúñ0-9]+/g, " ").trim();
    if (seen.has(key)) return;
    seen.add(key);
    selected.push(clean);
  };

  // Primero toma un hallazgo de cada área para evitar tres observaciones repetidas.
  groups.forEach((group) => add(group[0]));
  // Si faltan hallazgos, completa respetando el orden de impacto comercial.
  groups.flat().forEach(add);
  fallback.forEach(add);

  return selected.slice(0, 3);
}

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

  const priorityProblems = selectPriorityProblems([
    !prospect.website ? ["No se encontró un sitio web propio donde los clientes puedan conocer los servicios y contactar a la empresa."] : [],
    conversionProblems,
    mobileProblems,
    navigationProblems,
    socialProblems,
    aestheticProblems,
    seoProblems,
  ], problems);

  return {
    problems: priorityProblems,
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
      host === "0.0.0.0" ||
      host === "[::1]" ||
      host.includes(":") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "metadata.google.internal" ||
      /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.100\.100\.)/.test(host)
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
    let current = safeUrl(url.toString());
    if (!current) throw new Error("Sitio web no válido.");
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      const response = await fetch(current, {
        signal: controller.signal,
        headers: { "user-agent": "PixlyLeadIntelligence/1.0" },
        redirect: "manual",
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location || redirects === 3) throw new Error("El sitio redirige demasiadas veces.");
        const next = safeUrl(new URL(location, current).toString());
        if (!next) throw new Error("El sitio intentó redirigir a una dirección no permitida.");
        current = next;
        continue;
      }
      if (!response.ok) throw new Error("No se pudo abrir el sitio");
      return (await response.text()).slice(0, 750000);
    }
    throw new Error("No se pudo abrir el sitio");
  } finally {
    clearTimeout(timer);
  }
}

function decodeContactHtml(html: string) {
  return html
    .replace(/&amp;/gi, "&")
    .replace(/&commat;|&#64;|&#x40;/gi, "@")
    .replace(/&#x2F;|&#47;/gi, "/")
    .replace(/\\u0040/gi, "@")
    .replace(/\\\//g, "/");
}

function linksFrom(html: string, base: URL) {
  const decoded = decodeContactHtml(html);
  const values = [
    ...[...decoded.matchAll(/(?:href|data-href|data-url|data-link)=["']([^"']+)["']/gi)].map((match) => match[1]),
    ...[...decoded.matchAll(/https?:\/\/[^\s"'<>\\)]+/gi)].map((match) => match[0]),
  ];
  return [...new Set(values
    .map((value) => {
      try { return new URL(value, base).toString(); } catch { return ""; }
    })
    .filter(Boolean))];
}

function normalizeWhatsapp(value: string | undefined) {
  if (!value) return undefined;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 10) digits = digits.slice(1);
  if (/^9\d{8}$/.test(digits)) digits = `56${digits}`;
  if (/^3\d{9}$/.test(digits)) digits = `57${digits}`;
  if (/^56\d{9}$/.test(digits) || /^57\d{10}$/.test(digits)) return digits;
  return undefined;
}

function whatsappNumberFromCandidates(candidates: string[], html: string, phone?: string) {
  const whatsappCandidates = candidates.filter((value) =>
    /wa\.me|wa\.link|whatsapp\.com|whatsapp:|whatsapp/i.test(value),
  );
  const decodedHtml = (() => {
    try { return decodeURIComponent(html.replace(/&amp;/gi, "&").replace(/\\\//g, "/")); }
    catch { return html.replace(/&amp;/gi, "&").replace(/\\\//g, "/"); }
  })();
  const texts = [...whatsappCandidates, ...[...decodedHtml.matchAll(/(?:wa\.me|whatsapp\.com|whatsapp:)[^\s"'<>]{0,240}/gi)].map((match) => match[0])];

  for (const text of texts) {
    let decoded = text;
    try { decoded = decodeURIComponent(text); } catch {}
    const matches = [
      decoded.match(/(?:phone|number|jid|user|contact)=\+?([0-9]{9,15})/i)?.[1],
      decoded.match(/wa\.me\/(?:send\/)?\+?([0-9]{9,15})/i)?.[1],
      decoded.match(/whatsapp\.com\/(?:send|message)\/\+?([0-9]{9,15})/i)?.[1],
    ];
    for (const match of matches) {
      const normalized = normalizeWhatsapp(match);
      if (normalized) return normalized;
    }
  }

  // Algunos widgets ocultan el destino en JavaScript o tras una redirección.
  // Si el canal de WhatsApp está comprobado, reutilizamos el teléfono público de Chile o Colombia.
  return whatsappCandidates.length || /whatsapp/i.test(decodedHtml)
    ? normalizeWhatsapp(phone)
    : undefined;
}

export async function analyzeWebsite(value: string, fallbackPhone?: string): Promise<WebsiteAnalysis> {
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
  const decodedHtml = decodeContactHtml(html);
  const visibleText = decodedHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const emails = [...new Set(
    (decodedHtml.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])
      .filter((email) => !/example|sentry|wixpress|domain/i.test(email))
      .filter((email) => !/\.(png|jpe?g|gif|svg|webp|avif|css|js|woff2?)$/i.test(email)),
  )];
  const social = (domain: string) => links.find((href) => href.toLowerCase().includes(domain));
  const tel = links.find((href) => href.toLowerCase().startsWith("tel:"));
  const whatsapp = links.find((href) => /wa\.me|wa\.link|api\.whatsapp\.com|web\.whatsapp\.com|whatsapp\.com|whatsapp:/i.test(href));
  const plainPhone = visibleText.match(/\+?\s*(?:56|57)[\s().-]*(?:\d[\s().-]*){9,10}/)?.[0]?.trim();
  const phone = tel?.replace(/^tel:/i, "").split(/[?;]/)[0] || plainPhone || fallbackPhone;
  const whatsappNumber = whatsappNumberFromCandidates(links, decodedHtml, phone);
  const titleText = home.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || "";
  const descriptionText = home.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i)?.[1]?.trim()
    || home.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i)?.[1]?.trim() || "";
  const hasTitle = titleText.length >= 3;
  const hasDescription = descriptionText.length >= 20;
  const hasViewport = /name=["']viewport["']/i.test(home);
  const hasEmbeddedForm = /<iframe\b[^>]*(?:form|contact|survey|appointment|booking|calendar|lead|kreed|highlevel|jotform|typeform|hubspot)/i.test(decodedHtml);
  const hasForm = /<form\b/i.test(decodedHtml) || hasEmbeddedForm || /<input\b[^>]*(?:type=["\'](?:text|email|tel)|name=["\'][^"\']*(?:email|phone|nombre|name))/i.test(decodedHtml);
  const h1Count = (home.match(/<h1\b/gi) || []).length;
  const h2Count = (home.match(/<h2\b/gi) || []).length;
  const hasH1 = h1Count > 0;
  const hasNavigation = /<nav\b/i.test(home) || /role=["']navigation["']/i.test(home);
  const hasCta = /cotiz|contact|reserv|agenda|compr|solicita|hablemos|whatsapp|conversemos|llámanos|escríbenos/i.test(home);
  const images = [...home.matchAll(/<img\b[^>]*>/gi)].map((match) => match[0]);
  const hasAltCoverage = !images.length || images.filter((img) => /alt=["'][^"']+["']/i.test(img)).length / images.length >= .7;
  const socialLinks = links.filter((href) => /instagram\.com|facebook\.com|linkedin\.com|tiktok\.com|youtube\.com/i.test(href));
  const hasSocialLinks = socialLinks.length > 0;
  const hasOpenGraph = /property=["']og:(title|description|image)["']/i.test(home);
  const hasStructuredData = /application\/ld\+json/i.test(home);
  const hasCanonical = /rel=["']canonical["']/i.test(home);
  const hasLanguage = /<html[^>]+lang=["'][a-z]{2}/i.test(home);
  const hasFavicon = /rel=["'][^"']*(?:icon|shortcut icon)[^"']*["']/i.test(home);
  const isNoIndex = /name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(home);
  const internalLinks = homeLinks.filter((href) => { try { return new URL(href).hostname === url.hostname; } catch { return false; } });
  const hasInteraction = /<button\b|details\b|accordion|carousel|swiper|slider|<video\b|<canvas\b|animation-name|@keyframes/i.test(home);
  const emptyLinks = (home.match(/<a\b[^>]*>\s*(?:<[^>]+>\s*)*<\/a>/gi) || []).length;
  const hasFormLabels = !hasForm || hasEmbeddedForm || /<label\b|aria-label=|aria-labelledby=/i.test(decodedHtml);
  const hasContactInformation = Boolean(contactUrl || emails.length || phone || /contacto|contáctanos|escríbenos|necesitas asesoría|agendar cita/i.test(visibleText));
  const insecureLinks = links.filter((href) => href.startsWith("http://")).length;

  const aestheticProblems = [
    !hasH1 && "La portada no comunica con claridad una idea principal que guíe al visitante.",
    h1Count > 1 && "La portada presenta más de un mensaje principal y puede generar una lectura confusa.",
    h2Count === 0 && "No se observa una división clara de los contenidos principales de la página.",
    !hasAltCoverage && "Varias imágenes no tienen una descripción útil para personas que utilizan lectores de pantalla.",
    !hasFavicon && "El sitio no muestra un ícono de marca claramente configurado en la pestaña del navegador.",
    !hasOpenGraph && "Al compartir el sitio en redes, la marca podría mostrarse sin una imagen o presentación cuidada.",
    !hasInteraction && "No se detectaron elementos interactivos que ayuden a explicar servicios, mostrar trabajos o mantener el interés.",
  ].filter(Boolean) as string[];
  const navigationProblems = [
    !hasNavigation && "No se distingue claramente un menú principal para recorrer el sitio.",
    internalLinks.length < 3 && "Hay pocas rutas visibles para conocer servicios, proyectos, información de confianza o contacto.",
    emptyLinks > 0 && "Se encontraron enlaces sin un texto claro, lo que puede dificultar saber hacia dónde llevan.",
    insecureLinks > 0 && "Algunos enlaces dirigen a direcciones sin conexión segura.",
  ].filter(Boolean) as string[];
  const mobileProblems = [
    !hasViewport && "El sitio no está preparado correctamente para adaptarse a teléfonos y tablets.",
    !hasAltCoverage && "Parte del contenido visual puede ser difícil de comprender en navegación asistida desde móviles.",
  ].filter(Boolean) as string[];
  const conversionProblems = [
    !hasCta && "No se encontró una invitación clara para cotizar, reservar, comprar o contactar.",
    !hasForm && "No se encontró un formulario para transformar visitas en consultas.",
    hasForm && !hasFormLabels && "El formulario puede resultar confuso porque sus campos no están identificados claramente.",
    !whatsappNumber && "No se encontró un acceso directo a WhatsApp desde el sitio.",
    !phone && "No se encontró un teléfono de contacto visible.",
    !hasContactInformation && "No se identificó una página de contacto o información empresarial fácilmente accesible.",
  ].filter(Boolean) as string[];
  const seoProblems = [
    !hasTitle && "El resultado del sitio en Google no tiene un título claramente definido.",
    titleText.length > 60 && "El título puede aparecer cortado en los resultados de Google.",
    !hasDescription && "El resultado de Google no cuenta con una descripción atractiva del negocio.",
    descriptionText.length > 165 && "La descripción puede aparecer cortada en los resultados de búsqueda.",
    !hasH1 && "La página no comunica con claridad cuál es su servicio o propuesta principal.",
    !hasCanonical && "No se encontró una indicación clara de cuál es la versión principal de la página.",
    !hasLanguage && "El sitio no informa correctamente el idioma principal de su contenido.",
    !hasStructuredData && "Google recibe poca información adicional para comprender el tipo de negocio y sus servicios.",
    isNoIndex && "La página solicita no aparecer en los resultados de los buscadores.",
  ].filter(Boolean) as string[];
  const socialProblems = [
    !hasSocialLinks && "El sitio no conduce a perfiles sociales oficiales.",
    socialLinks.length === 1 && "Solo se encontró una red social enlazada; conviene revisar la coherencia con las demás plataformas de la empresa.",
    !hasOpenGraph && "Los enlaces del sitio pueden compartirse en redes sin imagen, título o descripción adecuados.",
    !social("instagram.com") && "Instagram no está enlazado desde el sitio oficial.",
    !social("facebook.com") && "Facebook no está enlazado desde el sitio oficial.",
    !social("linkedin.com") && "LinkedIn no está enlazado desde el sitio oficial; se debe validar si es relevante para su público.",
  ].filter(Boolean) as string[];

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
