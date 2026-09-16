import fs from "node:fs";

const routePath = "app/api/search/route.ts";
let route = fs.readFileSync(routePath, "utf8");

if (!route.includes("function filterProspectsToRequestedLocation")) {
  const marker = "async function auditProspects(rows: any[], limit = rows.length) {";
  const helper = fs.readFileSync("scripts/location-filter-snippet.txt", "utf8").trimEnd() + "\n\n";
  if (!route.includes(marker)) throw new Error("No se encontró auditProspects para insertar el filtro geográfico.");
  route = route.replace(marker, helper + marker);
}

route = route.replace(/place:v\\d+:/g, "place:v14:");

const braveOld = `      const baseProspects = resultsToProspects(results, q, city);
      const auditedProspects = await auditProspects(baseProspects, 6);
      const prospects = [...auditedProspects, ...baseProspects.slice(6)];`;
const braveNew = `      const rawProspects = resultsToProspects(results, q, city);
      const locationFilter = filterProspectsToRequestedLocation(rawProspects, city);
      const baseProspects = locationFilter.rows;
      const auditedProspects = await auditProspects(baseProspects, 6);
      const prospects = [...auditedProspects, ...baseProspects.slice(6)];`;
if (route.includes(braveOld)) route = route.replace(braveOld, braveNew);

const googleOld = `    const auditedProspects = await auditProspects(baseProspects, 6);
    const prospects = [...auditedProspects, ...baseProspects.slice(6)];`;
const googleNew = `    const locationFilter = filterProspectsToRequestedLocation(baseProspects, city);
    const filteredProspects = locationFilter.rows;
    const auditedProspects = await auditProspects(filteredProspects, 6);
    const prospects = [...auditedProspects, ...filteredProspects.slice(6)];`;
if (route.includes(googleOld)) route = route.replace(googleOld, googleNew);

fs.writeFileSync(routePath, route);
console.log("Pixly Scout: commercial hardening and location validation patch applied");
