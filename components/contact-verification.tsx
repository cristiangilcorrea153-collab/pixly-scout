"use client";

type Prospect = {
  name: string;
  phone?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  contactConfidence?: string;
  contactSources?: Record<string, string | undefined>;
  owner?: string;
};

type Props = { prospects: Prospect[] };

function emailMatchesWebsite(email?: string, website?: string) {
  if (!email || !website || !email.includes("@")) return false;
  try {
    const domain = new URL(website).hostname.replace(/^www\./i, "").toLowerCase();
    return email.split("@")[1]?.toLowerCase() === domain;
  } catch {
    return false;
  }
}

function contactScore(p: Prospect) {
  let score = 0;
  if (p.phone) score += 30;
  if (p.email) score += 25;
  if (p.whatsapp) score += 20;
  if (p.website) score += 10;
  if (p.linkedin || p.instagram || p.facebook) score += 10;
  if (emailMatchesWebsite(p.email, p.website)) score += 5;
  return Math.min(100, score);
}

function confidence(score: number) {
  if (score >= 75) return "alta";
  if (score >= 45) return "media";
  return "baja";
}

function sourceLabel(source?: string) {
  if (!source) return "Scout";
  if (/google/i.test(source)) return "Google Places";
  if (/brave/i.test(source)) return "Brave";
  if (/auditor/i.test(source)) return "Sitio oficial";
  return source;
}

export default function ContactVerification({ prospects }: Props) {
  const rows = prospects
    .map((p) => ({ p, score: contactScore(p) }))
    .filter(({ p }) => Boolean(p.phone || p.email || p.whatsapp || p.linkedin || p.website))
    .sort((a, b) => b.score - a.score)
    .slice(0, 25);

  const high = rows.filter(({ score }) => score >= 75).length;
  const medium = rows.filter(({ score }) => score >= 45 && score < 75).length;

  return (
    <section className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[.035] p-4 shadow-2xl shadow-black/10">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-[.18em] text-emerald-300">Contact Verification Engine</div>
          <h2 className="text-xl font-semibold">Calidad y trazabilidad del contacto</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Scout separa datos detectados de datos verificados. La puntuación mide señales disponibles; no inventa nombres, cargos ni teléfonos personales.</p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="rounded-full border border-emerald-300/20 px-3 py-1.5 text-emerald-200">{high} alta</span>
          <span className="rounded-full border border-white/10 px-3 py-1.5 text-muted-foreground">{medium} media</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-black/20 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-3 py-3">Empresa</th><th className="px-3 py-3">Teléfono</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">WhatsApp</th><th className="px-3 py-3">Fuente</th><th className="px-3 py-3">Confianza</th></tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map(({ p, score }) => (
              <tr key={`${p.name}-${p.phone || p.email || "contact"}`} className="hover:bg-white/[.025]">
                <td className="px-3 py-3 font-medium">{p.name}</td>
                <td className="px-3 py-3">{p.phone || "—"}</td>
                <td className="px-3 py-3">{p.email || "—"}</td>
                <td className="px-3 py-3">{p.whatsapp || "—"}</td>
                <td className="px-3 py-3 text-muted-foreground">{sourceLabel(p.contactSources?.phone || p.contactSources?.email || p.contactConfidence)}</td>
                <td className="px-3 py-3 font-semibold capitalize">{confidence(score)} · {score}/100</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Aún no hay contactos suficientes para verificar.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">La confianza es una señal operativa de Scout, no una certificación de identidad. Para decisor, cargo y teléfono directo personal se requiere una fuente B2B especializada.</p>
    </section>
  );
}
