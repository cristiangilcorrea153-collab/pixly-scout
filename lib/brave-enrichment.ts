export type BraveEnrichment = {
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  email?: string;
  whatsapp?: string;
  apiRequests: number;
};

function companyTokens(name: string) {
  const ignored = new Set(["restaurant", "restaurante", "spa", "ltda", "limitada", "chile", "santiago", "servicios", "empresa"]);
  return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((token) => token.length >= 4 && !ignored.has(token));
}

function safeUrl(value: string) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * One Brave Web Search request for all missing public contact/profile data.
 * Website-first detection happens before this function is called.
 */
export async function searchPublicProfilesOptimized(
  name: string,
  city: string,
  website?: string,
  needs: { linkedin?: boolean; social?: boolean; email?: boolean; whatsapp?: boolean } = { linkedin: true, social: true, email: true, whatsapp: true },
): Promise<BraveEnrichment> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return { apiRequests: 0 };
  if (!needs.linkedin && !needs.social && !needs.email && !needs.whatsapp) return { apiRequests: 0 };

  const domain = website ? safeUrl(website)?.hostname.replace(/^www\./, "") : undefined;
  const queryParts = [
    "site:linkedin.com/company",
    "site:instagram.com",
    "site:facebook.com",
    "WhatsApp",
    "site:wa.me",
    "site:api.whatsapp.com",
  ];
  const query = `"${name}" "${city}" (${queryParts.join(" OR ")}${domain ? ` OR "${domain}"` : ""})`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&country=cl&search_lang=es`, {
      signal: controller.signal,
      headers: { Accept: "application/json", "X-Subscription-Token": key },
    });
    if (!response.ok) return { apiRequests: 1 };
    const data = await response.json() as any;
    const results = Array.isArray(data.web?.results) ? data.web.results : [];
    const tokens = companyTokens(name);
    const filtered = results.filter((result: any) => {
      const text = `${result.title || ""} ${result.description || ""} ${result.url || ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return tokens.length === 0 || tokens.some((token) => text.includes(token)) || (domain && text.includes(domain));
    });
    const urlFor = (pattern: RegExp) => filtered.find((result: any) => pattern.test(String(result.url || "")))?.url;
    const allText = filtered.map((result: any) => `${result.title || ""} ${result.description || ""} ${result.url || ""}`).join(" ");
    const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];

    const whatsappUrl = urlFor(/https?:\/\/(?:api\.)?whatsapp\.com\/(?:send|message)|https?:\/\/wa\.me\//i);
    let whatsapp: string | undefined;
    if (whatsappUrl) {
      try {
        const u = new URL(whatsappUrl);
        const candidate = (u.hostname.includes("wa.me") ? u.pathname.replace(/\D/g, "") : u.searchParams.get("phone") || "").replace(/\D/g, "");
        if (candidate) whatsapp = candidate;
      } catch {}
    }
    if (!whatsapp) {
      const candidate = allText.match(/(?:whatsapp|wa\.me)[^+\d]{0,30}(?:\+?56\s*)?9[\s.-]?\d{4}[\s.-]?\d{4}/i)?.[0];
      const digits = candidate?.replace(/\D/g, "");
      if (digits && /^569\d{8}$/.test(digits)) whatsapp = digits;
    }

    return {
      linkedin: needs.linkedin ? urlFor(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/company\//i) : undefined,
      instagram: needs.social ? urlFor(/https?:\/\/(?:www\.)?instagram\.com\/(?!p\/|reel\/|stories\/)/i) : undefined,
      facebook: needs.social ? urlFor(/https?:\/\/(?:www\.)?facebook\.com\/(?!share\/|posts\/|watch\/)/i) : undefined,
      email: needs.email ? email : undefined,
      whatsapp: needs.whatsapp ? whatsapp : undefined,
      apiRequests: 1,
    };
  } catch {
    return { apiRequests: 0 };
  } finally {
    clearTimeout(timer);
  }
}
