import fs from "node:fs";

const path = "app/lead-intelligence.tsx";
let source = fs.readFileSync(path, "utf8");

if (!source.includes("prospectingMode")) {
  source = source.replace(
    '  const [query, setQuery] = useState("");\n',
    '  const [query, setQuery] = useState("");\n  const [prospectingMode, setProspectingMode] = useState<"local" | "b2b">("local");\n',
  );

  source = source.replace(
    '        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[.03] px-4 py-2 text-xs"><div className="flex items-center gap-2 text-muted-foreground"><History className="size-4 text-cyan-300"/><span>{searchHistory.length} búsquedas registradas en este navegador.</span>{alreadySearched&&<Badge variant="outline" className="border-amber-300/30 text-amber-300">Esta búsqueda ya existe</Badge>}</div><Button size="sm" variant="ghost" onClick={()=>setHistoryOpen(true)}>Ver historial</Button></div>\n',
    '        <div className="mb-3 flex flex-col gap-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[.03] px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">\n          <div className="flex items-center gap-2 text-muted-foreground"><History className="size-4 text-cyan-300"/><span>{searchHistory.length} búsquedas registradas en este navegador.</span>{alreadySearched&&<Badge variant="outline" className="border-amber-300/30 text-amber-300">Esta búsqueda ya existe</Badge>}</div>\n          <div className="flex items-center gap-2">\n            <Button size="sm" variant={prospectingMode === "local" ? "default" : "outline"} onClick={()=>setProspectingMode("local")}>Negocios locales</Button>\n            <Button size="sm" variant={prospectingMode === "b2b" ? "default" : "outline"} onClick={()=>setProspectingMode("b2b")}>B2B</Button>\n            <Button size="sm" variant="ghost" onClick={()=>setHistoryOpen(true)}>Ver historial</Button>\n          </div>\n        </div>\n        {prospectingMode === "b2b" && (\n          <div className="mb-3 rounded-xl border border-violet-400/20 bg-violet-400/[.05] px-4 py-3 text-sm">\n            <div className="flex items-center gap-2 font-semibold text-violet-200"><BriefcaseBusiness className="size-4"/> Modo B2B</div>\n            <p className="mt-1 text-xs text-muted-foreground">Aquí verás únicamente las empresas que Scout identifica como B2B dentro de la búsqueda actual. Los filtros y el guardado B2B son independientes de la vista de negocios locales.</p>\n          </div>\n        )}\n',
  );

  source = source.replace(
    'placeholder="Rubro: clínicas, inmobiliarias..."',
    'placeholder={prospectingMode === "b2b" ? "B2B: software, constructoras, consultoras..." : "Rubro: clínicas, inmobiliarias..."}',
  );

  source = source.replace(
    '    setQuery("");\n    setCity("");',
    '    setQuery("");\n    setProspectingMode("local");\n    setCity("");',
  );
}

if (!source.includes('from "@/components/b2b-prospecting"')) {
  source = source.replace(
    'import { Textarea } from "@/components/ui/textarea";\n',
    'import { Textarea } from "@/components/ui/textarea";\nimport B2BProspecting from "@/components/b2b-prospecting";\n',
  );
}

if (!source.includes("<B2BProspecting prospects={items} />")) {
  const marker = '<section className="mx-auto max-w-[1600px] px-4 py-5 lg:px-7">';
  if (!source.includes(marker)) throw new Error("No se encontró la sección principal de Scout para insertar B2B.");
  source = source.replace(marker, `${marker}\n        {prospectingMode === "b2b" && <B2BProspecting prospects={items} />}`);
}

source = source.replace(
  '<section className="mx-auto grid max-w-[1600px] grid-cols-2 gap-3 px-4 pb-5 lg:grid-cols-4 lg:px-7">',
  '<section className={`${prospectingMode === "b2b" ? "hidden" : ""} mx-auto grid max-w-[1600px] grid-cols-2 gap-3 px-4 pb-5 lg:grid-cols-4 lg:px-7 scout-general-view`}>',
);
source = source.replace(
  '<section className="mx-auto max-w-[1600px] px-4 pb-8 lg:px-7">\n        <div className="overflow-hidden rounded-2xl border bg-card/75">',
  '<section className={`${prospectingMode === "b2b" ? "hidden" : ""} mx-auto max-w-[1600px] px-4 pb-8 lg:px-7 scout-general-view`}>\n        <div className="overflow-hidden rounded-2xl border bg-card/75">',
);

fs.writeFileSync(path, source);
console.log("Pixly Scout: separated local and B2B prospecting views");
