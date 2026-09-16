"use client";

import { useMemo, useState } from "react";
import { Check, Save } from "lucide-react";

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
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);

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

  async function saveB2B(p: Prospect) {
    if (savedIds.has(p.placeId) || savingId === p.placeId) return;
    setSavingId(p.placeId);
    try {
      const response = await fetch("/api/prospects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prospect: p,
          activity: { at: new Date().toISOString(), type: "guardado-b2b", detail: "Guardado desde Prospección B2B" },
        }),
      });
      if (!response.ok) throw new Error("No fue posible guardar el prospecto B2B.");
      setSavedIds((current) => new Set(current).add(p.placeId));
    } catch (error) {
      console.error(error);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-violet-400/20 bg-violet-400/[.035] p-4 shadow-2xl shadow-black/10">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[.18em] text-violet-300">Prospección B2B</div>
          <h2 className="text-xl font-semibold">Empresas que venden a otras empresas</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Esta vista trabaja sobre la búsqueda actual y muestra únicamente las empresas que Scout identifica como B2B. Sus filtros y su guardado son independientes de la vista de negocios locales.</p>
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
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="bg-black/20 text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="px-3 py-3">Empresa</th><th className="px-3 py-3">Rubro</th><th className="px-3 py-3">Tamaño*</th><th className="px-3 py-3">Capacidad</th><th className="px-3 py-3">Necesidad</th><th className="px-3 py-3">Contacto</th><th className="px-3 py-3">Score</th><th className="px-3 py-3">Acción</th></tr></thead>
          <tbody className="divide-y divide-white/5">
            {filtered.slice(0, 50).map((p) => <tr key={p.placeId} className="hover:bg-white/[.025]"><td className="px-3 py-3 font-medium">{p.name}</td><td className="px-3 py-3 text-muted-foreground">{p.category || "—"}</td><td className="px-3 py-3 capitalize">{estimatedSize(p)}</td><td className="px-3 py-3 capitalize">{commercialTier(p)}</td><td className="px-3 py-3 capitalize">{digitalTier(p)}</td><td className="px-3 py-3 capitalize">{contactTier(p)}</td><td className="px-3 py-3 font-semibold">{p.score ?? 0}</td><td className="px-3 py-3"><button type="button" onClick={() => saveB2B(p)} disabled={savedIds.has(p.placeId) || savingId === p.placeId} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-300/20 px-2.5 text-xs hover:bg-violet-300/10 disabled:cursor-default disabled:opacity-70">{savedIds.has(p.placeId) ? <Check className="size-3.5" /> : <Save className="size-3.5" />}{savedIds.has(p.placeId) ? "Guardado" : savingId === p.placeId ? "Guardando..." : "Guardar"}</button></td></tr>)}
            {!filtered.length && <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No hay empresas que coincidan con estos filtros.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-4 rounded-lg border border-white/10 bg-black/10 p-3 text-xs text-muted-foreground">
        * El tamaño es una estimación basada en señales disponibles en Scout; no representa headcount ni facturación oficial. Los filtros B2B funcionan sin proveedores externos de contactos. Los datos de personas a cargo solo aparecerán si están publicados como información pública de la propia empresa o de sus canales.
      </div>
    </section>
  );
}
