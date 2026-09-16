"use client";

import { useMemo, useState } from "react";

type Prospect = {
  placeId: string;
  name: string;
  category?: string;
  rating?: number | string;
  reviews?: number;
  phone?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  linkedin?: string;
  score?: number;
  capacityScore?: number;
  needScore?: number;
  contactabilityScore?: number;
  owner?: string;
  reason?: string;
};

type Person = {
  id: string;
  firstName?: string;
  lastName?: string;
  title?: string;
  emailAvailable?: boolean;
  directPhoneAvailable?: boolean;
  organization?: string;
  organizationDomain?: string;
  linkedinAvailable?: boolean;
  email?: string | null;
  mobile?: string | null;
};

type Props = { prospects: Prospect[] };

const B2B_KEYWORDS = [
  "software", "tecnologia", "technology", "consultora", "consultoria", "ingenieria", "ingeniería",
  "constructora", "construccion", "construcción", "industrial", "logistica", "logística", "transporte",
  "seguridad", "outsourcing", "recursos humanos", "rrhh", "marketing", "publicidad", "agencia",
  "servicios empresariales", "contabilidad", "contable", "abogados", "legal", "finanzas", "financiera",
  "arquitectura", "proveedor", "distribuidora", "distribucion", "distribución", "importadora", "exportadora",
  "automatizacion", "automatización", "telecomunicaciones", "hosting", "saas", "educacion corporativa",
  "capacitacion", "capacitación", "corredora de seguros", "seguros", "equipos", "maquinaria",
];

function normalize(value: unknown) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function isB2B(p: Prospect) {
  const text = normalize(`${p.name} ${p.category} ${p.reason}`);
  return B2B_KEYWORDS.some((keyword) => text.includes(normalize(keyword)));
}

function estimatedSize(p: Prospect) {
  const capacity = Number(p.capacityScore || 0);
  const reviews = Number(p.reviews || 0);
  if (capacity >= 85 || reviews >= 250) return "grande";
  if (capacity >= 70 || reviews >= 100) return "mediana";
  if (capacity >= 55 || reviews >= 25) return "pequeña";
  return "micro";
}

function commercialTier(p: Prospect) {
  const score = Number(p.capacityScore ?? p.score ?? 0);
  if (score >= 80) return "alta";
  if (score >= 60) return "media";
  return "baja";
}

function digitalTier(p: Prospect) {
  const score = Number(p.needScore ?? 0);
  if (score >= 70) return "alta";
  if (score >= 45) return "media";
  return "baja";
}

function contactTier(p: Prospect) {
  const score = Number(p.contactabilityScore ?? 0);
  if (score >= 70) return "alta";
  if (score >= 40) return "media";
  return "baja";
}

export default function B2BProspecting({ prospects }: Props) {
  const [sector, setSector] = useState("todos");
  const [size, setSize] = useState("todos");
  const [commercial, setCommercial] = useState("todos");
  const [digital, setDigital] = useState("todos");
  const [contact, setContact] = useState("todos");
  const [decision, setDecision] = useState("todos");
  const [minScore, setMinScore] = useState("0");
  const [decisionTitle, setDecisionTitle] = useState("gerente general");
  const [seniority, setSeniority] = useState("owner");
  const [people, setPeople] = useState<Person[]>([]);
  const [peopleTotal, setPeopleTotal] = useState(0);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleError, setPeopleError] = useState("");
  const [enrichingId, setEnrichingId] = useState("");

  const b2b = useMemo(() => prospects.filter(isB2B), [prospects]);
  const sectors = useMemo(() => Array.from(new Set(b2b.map((p) => String(p.category || "Otros")).filter(Boolean))).sort(), [b2b]);

  const filtered = useMemo(() => b2b.filter((p) => {
    const hasDecisionSignal = Boolean(p.owner || p.linkedin || p.email || p.phone);
    return (
      (sector === "todos" || String(p.category || "Otros") === sector) &&
      (size === "todos" || estimatedSize(p) === size) &&
      (commercial === "todos" || commercialTier(p) === commercial) &&
      (digital === "todos" || digitalTier(p) === digital) &&
      (contact === "todos" || contactTier(p) === contact) &&
      (decision === "todos" || (decision === "si" ? hasDecisionSignal : !hasDecisionSignal)) &&
      Number(p.score || 0) >= Number(minScore)
    );
  }), [b2b, sector, size, commercial, digital, contact, decision, minScore]);

  const reset = () => {
    setSector("todos"); setSize("todos"); setCommercial("todos"); setDigital("todos");
    setContact("todos"); setDecision("todos"); setMinScore("0");
  };

  const searchDecisionMakers = async () => {
    setPeopleLoading(true);
    setPeopleError("");
    setPeople([]);
    try {
      const domains = filtered.map((p) => p.website).filter(Boolean).map((website) => {
        try { return new URL(String(website)).hostname.replace(/^www\./i, ""); } catch { return ""; }
      }).filter(Boolean).slice(0, 50);
      if (!domains.length) throw new Error("Los resultados B2B filtrados no tienen sitios web para identificar empresas en Prospeo.");
      const response = await fetch("/api/b2b/contacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domains, titles: [decisionTitle], seniorities: [seniority] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "No fue posible buscar decisores.");
      setPeople(Array.isArray(data.people) ? data.people : []);
      setPeopleTotal(Number(data.total || 0));
    } catch (error: any) {
      setPeopleError(error?.message || "No fue posible buscar decisores.");
    } finally {
      setPeopleLoading(false);
    }
  };

  const enrichPerson = async (personId: string, enrichMobile = false) => {
    setEnrichingId(`${personId}:${enrichMobile ? "mobile" : "email"}`);
    setPeopleError("");
    try {
      const response = await fetch("/api/b2b/contacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "enrich", personId, enrichMobile }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "No fue posible enriquecer el contacto.");
      const enriched = data?.person || {};
      setPeople((current) => current.map((person) => person.id === personId ? {
        ...person,
        firstName: enriched.firstName || person.firstName,
        lastName: enriched.lastName || person.lastName,
        title: enriched.title || person.title,
        email: enriched.email || person.email,
        mobile: enriched.mobile || person.mobile,
        emailAvailable: Boolean(enriched.email) || person.emailAvailable,
        directPhoneAvailable: Boolean(enriched.mobile) || person.directPhoneAvailable,
      } : person));
    } catch (error: any) {
      setPeopleError(error?.message || "No fue posible enriquecer el contacto.");
    } finally {
      setEnrichingId("");
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-violet-400/20 bg-violet-400/[.035] p-4 shadow-2xl shadow-black/10">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[.18em] text-violet-300">Prospección B2B</div>
          <h2 className="text-xl font-semibold">Empresas que venden a otras empresas</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Scout detecta empresas y primero busca decisores sin revelar datos de contacto. El enriquecimiento de email o móvil queda como una acción separada para controlar costos.</p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-full border border-violet-300/20 px-3 py-1.5 text-violet-200">{b2b.length} B2B detectados</span>
          <span className="rounded-full border border-white/10 px-3 py-1.5 text-muted-foreground">{filtered.length} coinciden</span>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        <label className="text-xs text-muted-foreground">Industria / rubro<select value={sector} onChange={(e) => setSector(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todas</option>{sectors.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
        <label className="text-xs text-muted-foreground">Tamaño comercial estimado<select value={size} onChange={(e) => setSize(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todos</option><option value="micro">Micro</option><option value="pequena">Pequeña</option><option value="mediana">Mediana</option><option value="grande">Grande</option></select></label>
        <label className="text-xs text-muted-foreground">Capacidad comercial<select value={commercial} onChange={(e) => setCommercial(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todas</option><option value="alta">Alta</option><option value="media">Media</option><option value="baja">Baja</option></select></label>
        <label className="text-xs text-muted-foreground">Necesidad digital<select value={digital} onChange={(e) => setDigital(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todas</option><option value="alta">Alta</option><option value="media">Media</option><option value="baja">Baja</option></select></label>
        <label className="text-xs text-muted-foreground">Contactabilidad<select value={contact} onChange={(e) => setContact(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todas</option><option value="alta">Alta</option><option value="media">Media</option><option value="baja">Baja</option></select></label>
        <label className="text-xs text-muted-foreground">Señal de decisor/contacto<select value={decision} onChange={(e) => setDecision(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="todos">Todos</option><option value="si">Con señal</option><option value="no">Sin señal</option></select></label>
        <label className="text-xs text-muted-foreground">Score mínimo<select value={minScore} onChange={(e) => setMinScore(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-foreground"><option value="0">0+</option><option value="60">60+</option><option value="70">70+</option><option value="80">80+</option><option value="90">90+</option></select></label>
        <button type="button" onClick={reset} className="mt-5 h-10 rounded-lg border border-white/10 px-3 text-sm text-muted-foreground hover:bg-white/[.05]">Restablecer filtros</button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-black/20 text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="px-3 py-3">Empresa</th><th className="px-3 py-3">Rubro</th><th className="px-3 py-3">Tamaño*</th><th className="px-3 py-3">Capacidad</th><th className="px-3 py-3">Necesidad</th><th className="px-3 py-3">Contacto</th><th className="px-3 py-3">Score</th></tr></thead>
          <tbody className="divide-y divide-white/5">
            {filtered.slice(0, 50).map((p) => <tr key={p.placeId} className="hover:bg-white/[.025]"><td className="px-3 py-3 font-medium">{p.name}</td><td className="px-3 py-3 text-muted-foreground">{p.category || "—"}</td><td className="px-3 py-3 capitalize">{estimatedSize(p)}</td><td className="px-3 py-3 capitalize">{commercialTier(p)}</td><td className="px-3 py-3 capitalize">{digitalTier(p)}</td><td className="px-3 py-3 capitalize">{contactTier(p)}</td><td className="px-3 py-3 font-semibold">{p.score ?? 0}</td></tr>)}
            {!filtered.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No hay empresas que coincidan con estos filtros.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-5 rounded-xl border border-violet-300/15 bg-black/15 p-4">
        <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-sm font-semibold">Decisores B2B</div>
            <p className="text-xs text-muted-foreground">La búsqueda de personas es una capa de descubrimiento. Prospeo no revela email ni móvil en esta etapa; Scout solo los solicita cuando tú lo eliges.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input value={decisionTitle} onChange={(e) => setDecisionTitle(e.target.value)} placeholder="Cargo: gerente general" className="h-9 w-52 rounded-lg border border-white/10 bg-black/20 px-3 text-sm" />
            <select value={seniority} onChange={(e) => setSeniority(e.target.value)} className="h-9 rounded-lg border border-white/10 bg-black/20 px-3 text-sm"><option value="owner">Owner / Founder</option><option value="c_suite">C-Suite</option><option value="partner">Partner</option><option value="vp">VP</option><option value="head">Head</option><option value="director">Director</option><option value="manager">Manager</option></select>
            <button type="button" disabled={peopleLoading || !filtered.length} onClick={searchDecisionMakers} className="h-9 rounded-lg bg-violet-500 px-4 text-sm font-medium text-white disabled:opacity-50">{peopleLoading ? "Buscando…" : "Buscar decisores"}</button>
          </div>
        </div>
        {peopleError && <div className="mb-3 rounded-lg border border-amber-300/20 bg-amber-300/[.05] px-3 py-2 text-xs text-amber-200">{peopleError}</div>}
        {people.length > 0 && <div className="overflow-x-auto rounded-lg border border-white/10"><table className="w-full min-w-[1100px] text-left text-sm"><thead className="bg-black/20 text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="px-3 py-2">Persona</th><th className="px-3 py-2">Cargo</th><th className="px-3 py-2">Empresa</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Móvil</th><th className="px-3 py-2">Acción</th></tr></thead><tbody className="divide-y divide-white/5">
          {people.map((person) => <tr key={person.id}><td className="px-3 py-2 font-medium">{[person.firstName, person.lastName].filter(Boolean).join(" ") || "Persona encontrada"}</td><td className="px-3 py-2">{person.title || "—"}</td><td className="px-3 py-2">{person.organization || person.organizationDomain || "—"}</td><td className="px-3 py-2">{person.email ? person.email : person.emailAvailable ? "Disponible" : "No disponible"}</td><td className="px-3 py-2">{person.mobile ? person.mobile : person.directPhoneAvailable ? "Disponible" : "No disponible"}</td><td className="px-3 py-2"><div className="flex gap-2"><button type="button" disabled={enrichingId !== ""} onClick={() => enrichPerson(person.id, false)} className="rounded-md border border-white/10 px-2 py-1 text-xs hover:bg-white/[.05] disabled:opacity-50">{enrichingId === `${person.id}:email` ? "…" : "Revelar email"}</button><button type="button" disabled={enrichingId !== ""} onClick={() => enrichPerson(person.id, true)} className="rounded-md border border-white/10 px-2 py-1 text-xs hover:bg-white/[.05] disabled:opacity-50">{enrichingId === `${person.id}:mobile` ? "…" : "Revelar móvil"}</button></div></td></tr>)}
        </tbody></table></div>}
        {people.length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">Prospeo permite buscar y filtrar personas sin revelar sus datos de contacto. El email verificado cuesta 1 crédito cuando se encuentra; el móvil cuesta 10 créditos e incluye el email. Scout mantiene esas acciones separadas para controlar el gasto.</p>}
        {peopleTotal > people.length && <p className="mt-1 text-[11px] text-muted-foreground">Prospeo encontró {peopleTotal} coincidencias; Scout muestra las primeras {people.length} en esta vista.</p>}
      </div>

      <p className="mt-2 text-[11px] text-muted-foreground">* Para headcount, facturación y señales firmográficas oficiales necesitaremos una fuente B2B específica; Scout no inventa esos datos.</p>
    </section>
  );
}
