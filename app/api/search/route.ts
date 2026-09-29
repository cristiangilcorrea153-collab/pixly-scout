import { NextRequest, NextResponse } from "next/server";
import { analyzeWebsite, buildRecommendations, definitiveScores } from "@/lib/website-analysis";
import { isAuthenticated } from "@/lib/auth";
import { getCache, setCache } from "@/lib/scout-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(message: string, status = 502) {
  return NextResponse.json({ error: message, prospects: [], usage: { google: 0, brave: 0 } }, { status });
}

async function parseProviderJson(response: Response, provider: string) {
  const raw = await response.text();
  if (!raw.trim()) throw new Error(`${provider} devolvió una respuesta vacía (HTTP ${response.status}).`);
  try { return JSON.parse(raw) as any; }
  catch { throw new Error(`${provider} devolvió JSON inválido (HTTP ${response.status}).`); }
}

const profileUrl = (p: any, pattern: RegExp) => Array.isArray(p.profiles)
  ? p.profiles.find((profile: any) => pattern.test(String(profile?.url || "")))?.url
  : undefined;

const normalizeMatch = (value: any) => String(value || "")
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const normalizePhone = (value: any) => String(value || "").replace(/\D/g, "").replace(/^56/, "").replace(/^0+/, "");

function websiteDomain(value: any) {
  try {
    return new URL(String(value || "")).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

function braveRating(p: any) {
  return Number(
    p?.rating?.ratingValue ??
    p?.rating?.value ??
    p?.ratingValue ??
    p?.value ??
    p?.rating ??
    0,
  ) || 0;
}

function braveReviews(p: any) {
  return Number(
    p?.rating?.reviewCount ??
    p?.rating?.numberOfReviews ??
    p?.reviewCount ??
    p?.userRatingCount ??
    0,
  ) || 0;
}

function nameTokens(value: any) {
  return new Set(normalizeMatch(value).split(" ").filter((token) => token.length > 2));
}

function tokenOverlap(a: any, b: any) {
  const aa = nameTokens(a);
  const bb = nameTokens(b);
  if (!aa.size || !bb.size) return 0;
  let common = 0;
  for (const token of aa) if (bb.has(token)) common++;
  return common / Math.max(aa.size, bb.size);
}

function coordinatesDistanceKm(a: any, b: any) {
  const aCoords = Array.isArray(a?.coordinates) ? a.coordinates : [];
  const bCoords = Array.isArray(b?.coordinates) ? b.coordinates : [];
  const lat1 = Number(aCoords[0]), lon1 = Number(aCoords[1]);
  const lat2 = Number(bCoords[0]), lon2 = Number(bCoords[1]);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return Number.POSITIVE_INFINITY;
  const toRad = (value: number) => value * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function fuzzyBraveMatch(primary: any, candidate: any) {
  const primaryName = normalizeMatch(primary.title);
  const candidateName = normalizeMatch(candidate.title);
  if (!primaryName || !candidateName) return 0;

  const nameScore = tokenOverlap(primaryName, candidateName);
  const addressScore = tokenOverlap(
    primary.postal_address?.displayAddress || primary.postal_address?.streetAddress,
    candidate.postal_address?.displayAddress || candidate.postal_address?.streetAddress,
  );
  const primaryDomain = websiteDomain(primary.url);
  const candidateDomain = websiteDomain(candidate.url);
  const domainMatch = primaryDomain && candidateDomain && primaryDomain === candidateDomain;
  const phoneMatch = normalizePhone(primary.contact?.telephone || primary.contact?.phone) &&
    normalizePhone(primary.contact?.telephone || primary.contact?.phone) === normalizePhone(candidate.contact?.telephone || candidate.contact?.phone);
  const distanceKm = coordinatesDistanceKm(primary, candidate);
  const coordinateMatch = Number.isFinite(distanceKm) && distanceKm <= 1.5;
  const substringMatch = Math.min(primaryName.length, candidateName.length) >= 8 &&
    (primaryName.includes(candidateName) || candidateName.includes(primaryName));

  if (phoneMatch) return 1;
  if (domainMatch) return 1;
  if (substringMatch && (addressScore >= 0.25 || coordinateMatch)) return 0.95;
  if (nameScore >= 0.45 && addressScore >= 0.4) return 0.9;
  if (nameScore >= 0.5 && coordinateMatch) return 0.88;
  if (nameScore >= 0.6 && addressScore >= 0.2) return 0.82;
  if (nameScore >= 0.72) return 0.78;
  return 0;
}

function makeBraveProspect(p: any, q: string, city: string, countryCode: string) {
  const rating = braveRating(p);
  const reviews = braveReviews(p);
  const website = typeof p.url === "string" && /^https?:\/\//i.test(p.url) ? p.url : undefined;
  const address = p.postal_address?.displayAddress || p.postal_address?.streetAddress || "";
  const category = Array.isArray(p.categories) && p.categories.length ? String(p.categories[0]) : q;
  const coords = Array.isArray(p.coordinates) ? p.coordinates : [];
  const phone = p.contact?.telephone || p.contact?.phone;
  const email = p.contact?.email;
  const stable = String(p.id || `${p.title || "empresa"}|${address}|${phone || ""}`).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 180);
  const capacityScore = Math.min(100,
    (reviews >= 250 ? 40 : reviews >= 100 ? 34 : reviews >= 50 ? 26 : reviews >= 25 ? 16 : 6) +
    (rating >= 4.5 ? 20 : rating >= 4.1 ? 15 : rating > 0 ? 8 : 0) + (website ? 15 : 0) + 10
  );
  const base: any = {
    placeId: `brave-${stable}`, sourcePlaceId: p.id, name: p.title || "Empresa", category,
    address, city: p.postal_address?.addressLocality || city, country: countryCode,
    latitude: Number(coords[0]), longitude: Number(coords[1]), rating, reviews,
    phone, email, website,
    linkedin: profileUrl(p, /linkedin\.com\//i), instagram: profileUrl(p, /instagram\.com\//i), facebook: profileUrl(p, /facebook\.com\//i),
    mapsUrl: p.provider_url, capacityScore,
    estimatedBudget: countryCode === "CO" ? "Desde COP $1.500.000/mes" : "Desde $300.000 CLP/mes",
    recommendedService: capacityScore >= 82 ? "Pixly Plus · USD 1.697" : "Pixly Founder · USD 1.147",
    reason: website ? `Negocio con ${reviews} reseñas; se auditará el sitio oficial.` : `Negocio activo con ${reviews} reseñas y sin sitio web detectado.`,
    status: "nuevo", source: "Brave Place Search", contactConfidence: phone || email ? "alta" : "media"
  };
  return { ...base, ...definitiveScores(base), ...buildRecommendations(`${q} ${category}`, base) };
}

function mergeBraveRatingData(primary: any[], ratedResults: any[]) {
  const byId = new Map<string, any>();
  const byPhone = new Map<string, any>();
  const byDomain = new Map<string, any>();
  const byNameAddress = new Map<string, any>();

  for (const row of ratedResults) {
    if (!row || braveRating(row) <= 0) continue;
    const id = String(row.id || "");
    const phone = normalizePhone(row.contact?.telephone || row.contact?.phone);
    const domain = websiteDomain(row.url);
    const name = normalizeMatch(row.title);
    const address = normalizeMatch(row.postal_address?.displayAddress || row.postal_address?.streetAddress);
    if (id) byId.set(id, row);
    if (phone) byPhone.set(phone, row);
    if (domain) byDomain.set(domain, row);
    if (name && address) byNameAddress.set(`${name}|${address}`, row);
  }

  return primary.map((row) => {
    const id = String(row.id || "");
    const phone = normalizePhone(row.contact?.telephone || row.contact?.phone);
    const domain = websiteDomain(row.url);
    const name = normalizeMatch(row.title);
    const address = normalizeMatch(row.postal_address?.displayAddress || row.postal_address?.streetAddress);
    const exactKey = name && address ? `${name}|${address}` : "";
    const exactMatch =
      (id && byId.get(id)) ||
      (phone && byPhone.get(phone)) ||
      (domain && byDomain.get(domain)) ||
      (exactKey && byNameAddress.get(exactKey));

    let match = exactMatch;
    let bestScore = exactMatch ? 1 : 0;
    if (!match) {
      for (const candidate of ratedResults) {
        if (!candidate || braveRating(candidate) <= 0) continue;
        const score = fuzzyBraveMatch(row, candidate);
        if (score > bestScore) {
          bestScore = score;
          match = candidate;
        }
      }
    }

    if (!match || bestScore < 0.78 || braveRating(match) <= 0) return row;
    return {
      ...row,
      rating: braveRating(match),
      reviews: braveReviews(match),
      contact: match.contact || row.contact,
      postal_address: match.postal_address || row.postal_address,
      profiles: match.profiles || row.profiles,
      categories: match.categories?.length ? match.categories : row.categories,
      url: match.url || row.url,
      provider_url: match.provider_url || row.provider_url,
    };
  });
}

async function enrichBraveResults(results: any, braveKey: string) {
  const rows = Array.isArray(results) ? results : [];
  const ids = rows.map((row: any) => String(row?.id || "")).filter(Boolean);
  if (!ids.length) return rows;

  const detailsById = new Map<string, any>();
  const detailsByNameAddress = new Map<string, any>();
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 20) chunks.push(ids.slice(i, i + 20));

  await Promise.all(chunks.map(async (chunk) => {
    const params = new URLSearchParams({ search_lang: "es", ui_lang: "es-CL", units: "metric" });
    chunk.forEach((id) => params.append("ids", id));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`https://api.search.brave.com/res/v1/local/pois?${params.toString()}`, {
        headers: { Accept: "application/json", "X-Subscription-Token": braveKey }, cache: "no-store", signal: controller.signal
      });
      if (!response.ok) {
        console.warn("Pixly Scout: Brave Local POIs enrichment failed", response.status);
        return;
      }
      const data = await parseProviderJson(response, "Brave Local POIs");
      for (const detail of Array.isArray(data.results) ? data.results : []) {
        if (!detail) continue;
        const detailId = String(detail.id || "");
        if (detailId) detailsById.set(detailId, detail);
        const detailKey = `${normalizeMatch(detail.title)}|${normalizeMatch(detail.postal_address?.displayAddress || detail.postal_address?.streetAddress)}`;
        if (detailKey !== "|") detailsByNameAddress.set(detailKey, detail);
      }
    } catch (error) {
      console.warn("Pixly Scout: Brave Local POIs enrichment skipped", error);
    } finally {
      clearTimeout(timeout);
    }
  }));

  return rows.map((row: any) => {
    const rowKey = `${normalizeMatch(row?.title)}|${normalizeMatch(row?.postal_address?.displayAddress || row?.postal_address?.streetAddress)}`;
    const detail = detailsById.get(String(row?.id || "")) || detailsByNameAddress.get(rowKey);
    if (!detail) return row;

    // Brave can return a rating in Place Search and a different/empty rating
    // object in Local POIs. Never replace a real rating with zero/empty data.
    const rowRating = braveRating(row);
    const detailRating = braveRating(detail);
    const rowReviews = braveReviews(row);
    const detailReviews = braveReviews(detail);
    const mergedRating = detailRating > 0 ? detail.rating : row.rating;
    const mergedReviews = detailRating > 0 ? detailReviews : rowReviews;

    return {
      ...row,
      ...detail,
      rating: mergedRating,
      reviews: mergedReviews,
      contact: detail.contact || row.contact,
      postal_address: detail.postal_address || row.postal_address,
      profiles: detail.profiles || row.profiles,
      categories: detail.categories?.length ? detail.categories : row.categories,
    };
  });
}

async function searchBravePlaces(braveKey: string, q: string, city: string, countryCode: string) {
  const countryName = countryCode === "CO" ? "Colombia" : "Chile";
  const location = `${city} ${countryName}`;
  const params = new URLSearchParams({ q, location, country: countryCode, search_lang: "es", ui_lang: countryCode === "CO" ? "es-CO" : "es-CL", units: "metric", count: "100" });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://api.search.brave.com/res/v1/local/place_search?${params.toString()}`, {
      headers: { Accept: "application/json", "X-Subscription-Token": braveKey }, cache: "no-store", signal: controller.signal
    });
    const data = await parseProviderJson(response, "Brave Place Search");
    if (!response.ok) throw new Error(`Brave Place Search respondió HTTP ${response.status}. Revisa la clave, el plan Search y la cuota.`);
    return Array.isArray(data.results) ? data.results : [];
  } finally {
    clearTimeout(timeout);
  }
}

const RATING_COVERAGE_THRESHOLD = 0.3;

async function searchBraveWithRatingFallback(braveKey: string, q: string, city: string, countryCode: string) {
  const primary = await searchBravePlaces(braveKey, q, city, countryCode);
  const primaryRawRatedCount = primary.filter((row: any) => braveRating(row) > 0).length;
  const enrichedPrimary = await enrichBraveResults(primary, braveKey);
  const primaryRatedCount = enrichedPrimary.filter((row: any) => braveRating(row) > 0).length;
  const primaryCoverage = enrichedPrimary.length ? primaryRatedCount / enrichedPrimary.length : 0;

  if (primaryCoverage >= RATING_COVERAGE_THRESHOLD) {
    return {
      results: enrichedPrimary,
      fallbackUsed: false,
      primaryRatedCount,
      primaryRawRatedCount,
      fallbackRatedCount: 0,
      matchedRatedCount: 0,
      finalRatedCount: primaryRatedCount,
    };
  }

  const fallbackQuery = `${q} ${city}`;
  const fallback = await searchBravePlaces(braveKey, fallbackQuery, city, countryCode);
  const fallbackRawRatedCount = fallback.filter((row: any) => braveRating(row) > 0).length;
  const enrichedFallback = await enrichBraveResults(fallback, braveKey);
  const ratedFallback = enrichedFallback.filter((row: any) => braveRating(row) > 0);
  const fallbackRatedCount = ratedFallback.length;
  if (!ratedFallback.length) {
    return {
      results: enrichedPrimary,
      fallbackUsed: false,
      primaryRatedCount,
      primaryRawRatedCount,
      fallbackRatedCount,
      fallbackRawRatedCount,
      matchedRatedCount: 0,
      finalRatedCount: primaryRatedCount,
    };
  }

  const merged = mergeBraveRatingData(enrichedPrimary, ratedFallback);
  const finalRatedCount = merged.filter((row: any) => braveRating(row) > 0).length;
  return {
    results: merged,
    fallbackUsed: true,
    primaryRatedCount,
    primaryRawRatedCount,
    fallbackRatedCount,
    fallbackRawRatedCount,
    matchedRatedCount: Math.max(0, finalRatedCount - primaryRatedCount),
    finalRatedCount,
  };
}

async function auditProspects(rows: any[], limit = rows.length) {
  const output: any[] = [];
  const rowsToAudit = rows.slice(0, limit);
  for (let i = 0; i < rowsToAudit.length; i += 6) {
    const batch = await Promise.all(rowsToAudit.slice(i, i + 6).map(async (prospect) => {
      if (!prospect.website) return prospect;
      try {
        const site = await analyzeWebsite(prospect.website, prospect.phone);
        const contacts = {
          ...site.contacts,
          phone: site.contacts.phone || prospect.phone,
          email: site.contacts.email || prospect.email,
          linkedin: site.contacts.linkedin || prospect.linkedin,
          instagram: site.contacts.instagram || prospect.instagram,
          facebook: site.contacts.facebook || prospect.facebook,
        };
        const merged = { ...prospect, ...contacts };
        const recommendations = buildRecommendations(`${prospect.category} ${prospect.city}`, merged, site.audit);
        const finalProspect = { ...merged, ...recommendations, source: "Brave Place Search + auditoría del sitio", reason: recommendations.problems?.join(" ") || prospect.reason };
        return { ...finalProspect, ...definitiveScores(finalProspect, site.audit) };
      } catch (error) {
        console.error("Pixly Scout: website audit skipped", prospect.placeId, error);
        return prospect;
      }
    }));
    output.push(...batch);
  }
  return output.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
}

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated())) return errorResponse("No autorizado", 401);
  const q = request.nextUrl.searchParams.get("q")?.trim() || "empresas";
  const country = request.nextUrl.searchParams.get("country")?.trim().toUpperCase() === "CO" ? "CO" : "CL";
  const countryName = country === "CO" ? "Colombia" : "Chile";
  const city = request.nextUrl.searchParams.get("city")?.trim() || (country === "CO" ? "Bogotá" : "Santiago");
  const pageToken = request.nextUrl.searchParams.get("pageToken")?.trim() || "";
  const braveKey = process.env.BRAVE_SEARCH_API_KEY;
  const googleKey = process.env.GOOGLE_PLACES_API_KEY;
  const provider = (process.env.SEARCH_PROVIDER || (googleKey ? "google" : "brave")).toLowerCase();

  if (provider !== "google" && braveKey) {
    if (pageToken) return NextResponse.json({ mode: "live", prospects: [], nextPageToken: null, usage: { google: 0, brave: 0 }, notice: "Brave Place Search no requiere paginación en esta versión." });
    const cacheKey = `place:v13:${country}|${q.toLowerCase()}|${city.toLowerCase()}|100`;
    const cached = await getCache<any>(cacheKey);
    if (cached?.prospects?.length) return NextResponse.json({ ...cached, mode: "cache", usage: { google: 0, brave: 0 }, notice: `Resultados reutilizados desde caché: ${cached.prospects.length} empresas.` });

    try {
      const { results, fallbackUsed, primaryRatedCount, primaryRawRatedCount, fallbackRatedCount, fallbackRawRatedCount, matchedRatedCount, finalRatedCount } = await searchBraveWithRatingFallback(braveKey, q, city, country);
      const baseProspects = resultsToProspects(results, q, city, country);
      const auditedProspects = await auditProspects(baseProspects, 6);
      const prospects = [...auditedProspects, ...baseProspects.slice(6)];
      const ratedCount = prospects.filter((prospect) => Number(prospect.rating || 0) > 0).length;
      const diagnostic = `Diagnóstico ratings: inicial crudo ${primaryRawRatedCount}/${results.length || prospects.length}; inicial enriquecido ${primaryRatedCount}; respaldo crudo ${fallbackRawRatedCount || 0}; respaldo enriquecido ${fallbackRatedCount || 0}; recuperados ${matchedRatedCount}; final ${finalRatedCount}.`;
      const result = { mode: "live", prospects, nextPageToken: null, usage: { google: 0, brave: fallbackUsed ? 2 : 1 }, notice: `Brave Place Search devolvió ${prospects.length} empresas. Ratings disponibles en ${ratedCount} resultados${fallbackUsed ? `; se aplicó búsqueda de respaldo` : ""}. ${diagnostic} Se auditaron hasta 6 sitios para evitar tiempos de espera.` };
      if (prospects.length) await setCache(cacheKey, { ...result, usage: { google: 0, brave: 0 } }, 1000 * 60 * 60 * 12);
      return NextResponse.json(result);
    } catch (error: any) {
      console.error("Brave Place Search request failed", error);
      return errorResponse(error?.name === "AbortError" ? "Brave Place Search tardó demasiado en responder." : error?.message || "No fue posible conectar con Brave Place Search.");
    }
  }

  if (!googleKey) return errorResponse("No hay proveedor de búsqueda configurado. Define BRAVE_SEARCH_API_KEY o GOOGLE_PLACES_API_KEY.", 503);
  const body: any = { textQuery: `${q} en ${city}, ${countryName}`, pageSize: 20, languageCode: "es", regionCode: country };
  if (pageToken) body.pageToken = pageToken;

  const braveFallback = async (googleProblem: string) => {
    if (!braveKey || pageToken) return null;
    try {
      const { results, fallbackUsed } = await searchBraveWithRatingFallback(braveKey, q, city, country);
      const prospects = resultsToProspects(results, q, city, country);
      if (!prospects.length) return null;
      return NextResponse.json({
        mode: "live",
        prospects,
        nextPageToken: null,
        usage: { google: 1, brave: fallbackUsed ? 2 : 1 },
        notice: `${googleProblem} Se usó Brave como respaldo y se encontraron ${prospects.length} empresas. Puedes analizarlas con “Reanalizar selección”.`,
      });
    } catch (fallbackError) {
      console.error("Pixly Scout: Brave fallback failed", fallbackError);
      return null;
    }
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "X-Goog-Api-Key": googleKey,
        "X-Goog-FieldMask": "places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount,places.priceLevel,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.googleMapsUri,places.businessStatus,nextPageToken",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    let data: any;
    try {
      data = await parseProviderJson(response, "Google Places");
    } catch (error: any) {
      console.error("Google Places parse error", error);
      const fallback = await braveFallback(error?.message || "Google Places devolvió una respuesta inválida.");
      return fallback || errorResponse(error?.message || "Google Places devolvió una respuesta inválida.");
    }

    if (!response.ok) {
      const providerMessage = String(data?.error?.message || "").trim();
      const googleProblem = `Google Places respondió HTTP ${response.status}${providerMessage ? `: ${providerMessage}` : "."}`;
      console.error("Google Places provider error", response.status, providerMessage);
      const fallback = await braveFallback(googleProblem);
      return fallback || errorResponse(googleProblem, response.status >= 400 && response.status < 500 ? 400 : 502);
    }

    const baseProspects = (data.places || []).map((p: any) => {
      const rating = Number(p.rating || 0), reviews = Number(p.userRatingCount || 0);
      const base: any = { placeId: p.id, country, name: p.displayName?.text || "Empresa", category: p.primaryTypeDisplayName?.text || p.types?.[0]?.replaceAll("_", " ") || q, address: p.formattedAddress || "", city, latitude: p.location?.latitude, longitude: p.location?.longitude, rating, reviews, phone: p.internationalPhoneNumber || p.nationalPhoneNumber, website: p.websiteUri, mapsUrl: p.googleMapsUri, capacityScore: Math.min(100, (reviews >= 100 ? 34 : reviews >= 25 ? 20 : 8) + (rating >= 4.5 ? 20 : rating >= 4.1 ? 15 : 8) + (p.websiteUri ? 15 : 0) + 10), estimatedBudget: country === "CO" ? "Desde COP $1.500.000/mes" : "Desde $300.000 CLP/mes", recommendedService: "Pixly Founder · USD 1.147", reason: "Resultado obtenido desde Google Places.", status: "nuevo", source: "Google Places", contactConfidence: "media" };
      return { ...base, ...definitiveScores(base), ...buildRecommendations(`${q} ${base.category}`, base) };
    });

    const auditedProspects = await auditProspects(baseProspects, 6);
    const prospects = [...auditedProspects, ...baseProspects.slice(6)];

    return NextResponse.json({
      mode: "live",
      prospects,
      nextPageToken: data.nextPageToken || null,
      usage: { google: 1, brave: 0 },
      notice: `Google Places devolvió ${prospects.length} empresas con sus calificaciones. Scout verificó automáticamente los contactos y formularios de hasta 6 sitios; selecciona otras empresas y usa “Analizar selección” para completar las restantes.`,
    });
  } catch (error: any) {
    console.error("Google Places request failed", error);
    const googleProblem = error?.name === "AbortError"
      ? "Google Places tardó más de 12 segundos en responder."
      : "No fue posible conectar con Google Places.";
    const fallback = await braveFallback(googleProblem);
    return fallback || errorResponse(googleProblem);
  } finally {
    clearTimeout(timeout);
  }
}

function resultsToProspects(results: any, q: string, city: string, countryCode: string) {
  const rows = Array.isArray(results) ? results : [];
  return rows.map((p: any) => makeBraveProspect(p, q, city, countryCode));
}
