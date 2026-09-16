import fs from "node:fs";

const routePath = "app/api/search/route.ts";
let route = fs.readFileSync(routePath, "utf8");

if (!route.includes("function filterProspectsToRequestedLocation")) {
  const marker = "async function auditProspects(rows: any[], limit = rows.length) {";
  const helper = `function filterProspectsToRequestedLocation(rows: any[], requestedLocation: string) {\n  const requested = normalizeMatch(requestedLocation);\n  if (!requested || requested === "santiago" || requested === "gran santiago") return { rows, removed: 0 };\n\n  const aliases: Record<string, string[]> = {\n    "santiago centro": ["santiago"],\n    "gran valparaiso": ["valparaiso", "vina del mar", "concon", "quilpue", "villa alemana"],\n    "la serena coquimbo": ["la serena", "coquimbo"],\n  };\n  const accepted = aliases[requested] || [requested];\n  const withLocationText = rows.filter((row: any) => Boolean(normalizeMatch(row.city) || normalizeMatch(row.address)));\n  const filtered = rows.filter((row: any) => {\n    const city = normalizeMatch(row.city);\n    const address = normalizeMatch(row.address);\n    const haystack = `${city} ${address}`.trim();\n    return accepted.some((token) => token && haystack.includes(token));\n  });\n\n  // If the provider exposes no locality/address at all, keep the provider results rather than inventing a geographic rejection.\n  if (!withLocationText.length) return { rows, removed: 0 };\n  return { rows: filtered, removed: Math.max(0, rows.length - filtered.length) };\n}\n\n`;
  if (!route.includes(marker)) throw new Error("No se encontró auditProspects para insertar el filtro geográfico.");
  route = route.replace(marker, `${helper}${marker}`);
}

route = route.replace(/place:v\d+:/g, "place:v14:");

const braveOld = `      const baseProspects = resultsToProspects(results, q, city);\n      const auditedProspects = await auditProspects(baseProspects, 6);\n      const prospects = [...auditedProspects, ...baseProspects.slice(6)];`;
const braveNew = `      const rawProspects = resultsToProspects(results, q, city);\n      const locationFilter = filterProspectsToRequestedLocation(rawProspects, city);\n      const baseProspects = locationFilter.rows;\n      const auditedProspects = await auditProspects(baseProspects, 6);\n      const prospects = [...auditedProspects, ...baseProspects.slice(6)];`;
if (route.includes(braveOld)) route = route.replace(braveOld, braveNew);

const googleOld = `    const auditedProspects = await auditProspects(baseProspects, 6);\n    const prospects = [...auditedProspects, ...baseProspects.slice(6)];\n    return NextResponse.json({ mode: "live", prospects, nextPageToken: data.nextPageToken || null, usage: { google: 1, brave: 0 }, notice: ` + "`Google Places devolvió ${prospects.length} empresas. Se auditaron hasta 6 sitios para evitar tiempos de espera.`" + ` });`;
const googleNew = `    const locationFilter = filterProspectsToRequestedLocation(baseProspects, city);\n    const filteredProspects = locationFilter.rows;\n    const auditedProspects = await auditProspects(filteredProspects, 6);\n    const prospects = [...auditedProspects, ...filteredProspects.slice(6)];\n    return NextResponse.json({ mode: "live", prospects, nextPageToken: data.nextPageToken || null, usage: { google: 1, brave: 0 }, notice: ` + "`Google Places devolvió ${prospects.length} empresas. Se descartaron ${locationFilter.removed} resultados fuera de la ubicación solicitada y se auditaron hasta 6 sitios.`" + ` });`;
if (route.includes(googleOld)) route = route.replace(googleOld, googleNew);

const braveNoticeOld = `const result = { mode: "live", prospects, nextPageToken: null, usage: { google: 0, brave: fallbackUsed ? 2 : 1 }, notice: ` + "`Brave Place Search devolvió ${prospects.length} empresas. Ratings disponibles en ${ratedCount} resultados${fallbackUsed ? `; se aplicó búsqueda de respaldo` : ""}. ${diagnostic} Se auditaron hasta 6 sitios para evitar tiempos de espera.`" + ` };`;
const braveNoticeNew = `const result = { mode: "live", prospects, nextPageToken: null, usage: { google: 0, brave: fallbackUsed ? 2 : 1 }, notice: ` + "`Brave Place Search devolvió ${prospects.length} empresas. Ratings disponibles en ${ratedCount} resultados${fallbackUsed ? `; se aplicó búsqueda de respaldo` : ""}. ${diagnostic} Se descartaron ${locationFilter.removed} resultados fuera de la ubicación solicitada y se auditaron hasta 6 sitios.`" + ` };`;
if (route.includes(braveNoticeOld)) route = route.replace(braveNoticeOld, braveNoticeNew);

fs.writeFileSync(routePath, route);

const b2bPath = "scripts/patch-b2b-mode.mjs";
let b2b = fs.readFileSync(b2bPath, "utf8");
b2b = b2b.replace('source = source.replace(marker, `${marker}\\n        <B2BProspecting prospects={items} />`);', 'source = source.replace(marker, `${marker}\\n        {prospectingMode === "b2b" && <B2BProspecting prospects={items} />}`);');
fs.writeFileSync(b2bPath, b2b);

const leadPath = "app/lead-intelligence.tsx";
let lead = fs.readFileSync(leadPath, "utf8");
if (!lead.includes('from "@/components/contact-verification"')) {
  lead = lead.replace('import { Textarea } from "@/components/ui/textarea";\n', 'import { Textarea } from "@/components/ui/textarea";\nimport ContactVerification from "@/components/contact-verification";\n');
}
if (!lead.includes("<ContactVerification prospects={items} />")) {
  const marker = '<section className="mx-auto max-w-[1600px] px-4 py-5 lg:px-7">';
  lead = lead.replace(marker, `${marker}\n        {prospectingMode === "b2b" && <ContactVerification prospects={items} />}`);
}
fs.writeFileSync(leadPath, lead);

console.log("Pixly Scout: commercial hardening, location validation and contact verification patch applied");
