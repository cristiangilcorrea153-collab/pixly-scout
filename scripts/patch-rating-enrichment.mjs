import fs from "node:fs";

const file = "app/api/search/route.ts";
let source = fs.readFileSync(file, "utf8");

const helper = String.raw`
async function enrichRatingsWithGoogle(primary: any[], googleKey: string, q: string, city: string) {
  if (!googleKey) return { results: primary, used: false, matched: 0 };
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": googleKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({ textQuery: q + " en " + city + ", Chile", pageSize: 20, languageCode: "es", regionCode: "CL" }),
  });
  if (!response.ok) return { results: primary, used: false, matched: 0 };
  const data = await parseProviderJson(response, "Google rating enrichment");
  const rated = (data.places || []).filter((p: any) => Number(p.rating || 0) > 0);
  if (!rated.length) return { results: primary, used: false, matched: 0 };

  const merged = primary.map((row: any) => {
    const rowName = normalizeMatch(row.title);
    const rowAddress = normalizeMatch(row.postal_address?.displayAddress || row.postal_address?.streetAddress);
    const rowCoords = Array.isArray(row.coordinates) ? row.coordinates : [];
    let best: any = null;
    let bestScore = 0;
    for (const p of rated) {
      const name = normalizeMatch(p.displayName?.text);
      const address = normalizeMatch(p.formattedAddress);
      const nameScore = tokenOverlap(rowName, name);
      const addressScore = tokenOverlap(rowAddress, address);
      const pCoords = [p.location?.latitude, p.location?.longitude];
      const distance = coordinatesDistanceKm({ coordinates: rowCoords }, { coordinates: pCoords });
      const coordinateMatch = Number.isFinite(distance) && distance <= 2;
      const score = nameScore >= 0.5 && (addressScore >= 0.25 || coordinateMatch) ? 0.9 : nameScore >= 0.7 ? 0.8 : 0;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    if (!best || bestScore < 0.8) return row;
    return { ...row, rating: Number(best.rating || 0), reviews: Number(best.userRatingCount || 0) };
  });
  const matched = merged.filter((row: any, index: number) => Number(row.rating || 0) > 0 && Number(primary[index]?.rating || 0) <= 0).length;
  return { results: merged, used: true, matched };
}
`;

if (!source.includes("async function enrichRatingsWithGoogle")) {
  source = source.replace("const RATING_COVERAGE_THRESHOLD = 0.3;", `${helper}\nconst RATING_COVERAGE_THRESHOLD = 0.3;`);
}

const start = source.indexOf("async function searchBraveWithRatingFallback");
const end = source.indexOf("\nasync function auditProspects", start);
if (start < 0 || end < 0) throw new Error("No se encontró searchBraveWithRatingFallback para parchear.");

const replacement = String.raw`async function searchBraveWithRatingFallback(braveKey: string, q: string, city: string, googleKey?: string) {
  const primary = await searchBravePlaces(braveKey, q, city);
  const primaryRawRatedCount = primary.filter((row: any) => braveRating(row) > 0).length;
  const enrichedPrimary = await enrichBraveResults(primary, braveKey);
  const primaryRatedCount = enrichedPrimary.filter((row: any) => braveRating(row) > 0).length;
  const primaryCoverage = enrichedPrimary.length ? primaryRatedCount / enrichedPrimary.length : 0;

  if (primaryCoverage >= RATING_COVERAGE_THRESHOLD) {
    return { results: enrichedPrimary, fallbackUsed: false, primaryRatedCount, primaryRawRatedCount, fallbackRatedCount: 0, fallbackRawRatedCount: 0, matchedRatedCount: 0, googleMatchedCount: 0, googleUsed: false, finalRatedCount: primaryRatedCount };
  }

  const fallbackQuery = city.toLowerCase() === "santiago" ? q : q + " " + city;
  const fallback = await searchBravePlaces(braveKey, fallbackQuery, "Santiago");
  const fallbackRawRatedCount = fallback.filter((row: any) => braveRating(row) > 0).length;
  const enrichedFallback = await enrichBraveResults(fallback, braveKey);
  const ratedFallback = enrichedFallback.filter((row: any) => braveRating(row) > 0);
  const fallbackRatedCount = ratedFallback.length;

  let merged = ratedFallback.length ? mergeBraveRatingData(enrichedPrimary, ratedFallback) : enrichedPrimary;
  const beforeGoogle = merged.filter((row: any) => braveRating(row) > 0).length;
  const google = await enrichRatingsWithGoogle(merged, googleKey || "", q, city);
  merged = google.results;
  const finalRatedCount = merged.filter((row: any) => braveRating(row) > 0).length;

  return {
    results: merged,
    fallbackUsed: ratedFallback.length > 0,
    primaryRatedCount,
    primaryRawRatedCount,
    fallbackRatedCount,
    fallbackRawRatedCount,
    matchedRatedCount: Math.max(0, beforeGoogle - primaryRatedCount),
    googleMatchedCount: google.matched,
    googleUsed: google.used,
    finalRatedCount,
  };
}
`;
source = source.slice(0, start) + replacement + source.slice(end + 1);
source = source.replace(/place:v12:/g, "place:v13:");
source = source.replace("searchBraveWithRatingFallback(braveKey, q, city)", "searchBraveWithRatingFallback(braveKey, q, city, googleKey)");
source = source.replace(
  "const { results, fallbackUsed, primaryRatedCount, primaryRawRatedCount, fallbackRatedCount, fallbackRawRatedCount, matchedRatedCount, finalRatedCount } = await searchBraveWithRatingFallback(braveKey, q, city, googleKey);",
  "const { results, fallbackUsed, primaryRatedCount, primaryRawRatedCount, fallbackRatedCount, fallbackRawRatedCount, matchedRatedCount, googleMatchedCount, googleUsed, finalRatedCount } = await searchBraveWithRatingFallback(braveKey, q, city, googleKey);"
);
source = source.replace(
  "const diagnostic = `Diagnóstico ratings: inicial crudo ${primaryRawRatedCount}/${results.length || prospects.length}; inicial enriquecido ${primaryRatedCount}; respaldo crudo ${fallbackRawRatedCount || 0}; respaldo enriquecido ${fallbackRatedCount || 0}; recuperados ${matchedRatedCount}; final ${finalRatedCount}.`;",
  "const diagnostic = `Diagnóstico ratings: inicial crudo ${primaryRawRatedCount}/${results.length || prospects.length}; inicial enriquecido ${primaryRatedCount}; respaldo crudo ${fallbackRawRatedCount || 0}; respaldo enriquecido ${fallbackRatedCount || 0}; recuperados Brave ${matchedRatedCount}; Google ${googleMatchedCount || 0}; final ${finalRatedCount}.`;"
);
source = source.replace(
  'usage: { google: 0, brave: fallbackUsed ? 2 : 1 }, notice:',
  'usage: { google: googleUsed ? 1 : 0, brave: fallbackUsed ? 2 : 1 }, notice:'
);
source = source.replace(
  'Ratings disponibles en ${ratedCount} resultados${fallbackUsed ? `; se aplicó búsqueda de respaldo` : ""}. ${diagnostic}',
  'Ratings disponibles en ${ratedCount} resultados${fallbackUsed ? `; se aplicó búsqueda de respaldo` : ""}${googleUsed ? "; se aplicó enriquecimiento puntual con Google" : ""}. ${diagnostic}'
);

fs.writeFileSync(file, source);
console.log("Pixly Scout: rating enrichment patch applied");
