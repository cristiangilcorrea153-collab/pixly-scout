"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  MapPin,
  Building2,
  Phone,
  Mail,
  Globe2,
  MessageCircle,
  Share2,
  ExternalLink,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
  Users,
  Target,
  CheckCircle2,
  X,
  Loader2,
  Save,
  LayoutGrid,
  List,
  Download,
  FileText,
  DollarSign,
  BriefcaseBusiness,
  Eraser,
  Database,
  LogOut,
  Play,
  Square,
  Trash2,
  History,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type Prospect = {
  placeId: string;
  name: string;
  category: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  rating: number | string;
  reviews: number;
  phone?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  linkedin?: string;
  instagram?: string;
  facebook?: string;
  mapsUrl?: string;
  score: number;
  reason: string;
  status: string;
  source: string;
  contactConfidence: string;
  notes?: string;
  websiteChecked?: boolean;
  capacityScore?: number;
  needScore?: number;
  contactabilityScore?: number;
  estimatedBudget?: string;
  recommendedService?: string;
  problems?: string[];
  intelligenceServices?: string[];
  pixlyServices?: string[];
  alojaServices?: string[];
  performanceServices?: string[];
  aestheticProblems?: string[];
  navigationProblems?: string[];
  mobileProblems?: string[];
  conversionProblems?: string[];
  seoProblems?: string[];
  socialProblems?: string[];
  contactSources?: Record<string, string | undefined>;
  owner?: string;
  nextActionAt?: string;
  history?: { at: string; type: string; detail: string }[];
  priceLevel?: string;
};

const demo: Prospect[] = [
  {
    placeId: "demo-1",
    name: "ClimaSur Servicios",
    category: "Climatización",
    address: "Av. Providencia 1845",
    city: "Providencia",
    latitude: -33.426,
    longitude: -70.615,
    rating: 4.8,
    reviews: 87,
    phone: "+56 2 2345 6789",
    email: "contacto@climasur.cl",
    whatsapp: "56987654321",
    website: "https://example.com",
    instagram: "https://instagram.com",
    score: 92,
    reason:
      "Alta reputación y demanda activa; su web carece de una propuesta clara, CTA visible y optimización móvil.",
    status: "nuevo",
    source: "demostración",
    contactConfidence: "alta",
  },
  {
    placeId: "demo-2",
    name: "Constructora Norte",
    category: "Construcción",
    address: "Los Militares 4777",
    city: "Las Condes",
    latitude: -33.414,
    longitude: -70.585,
    rating: 4.5,
    reviews: 42,
    phone: "+56 2 2789 4455",
    email: "ventas@constructoranorte.cl",
    linkedin: "https://linkedin.com",
    website: "https://example.org",
    score: 84,
    reason:
      "Empresa consolidada con presencia digital básica y baja diferenciación frente a competidores.",
    status: "revisar",
    source: "demostración",
    contactConfidence: "alta",
  },
  {
    placeId: "demo-3",
    name: "Dental Nova",
    category: "Clínica dental",
    address: "Irarrázaval 2890",
    city: "Ñuñoa",
    latitude: -33.455,
    longitude: -70.597,
    rating: 4.7,
    reviews: 156,
    phone: "+56 2 2456 2100",
    whatsapp: "56966554433",
    instagram: "https://instagram.com",
    facebook: "https://facebook.com",
    score: 78,
    reason:
      "Buen volumen de reseñas y redes activas, pero sin un sitio propio capaz de capturar búsquedas y reservas.",
    status: "nuevo",
    source: "demostración",
    contactConfidence: "media",
  },
  {
    placeId: "demo-4",
    name: "Inmobiliaria Andes",
    category: "Inmobiliaria",
    address: "Nueva Costanera 3810",
    city: "Vitacura",
    latitude: -33.4,
    longitude: -70.598,
    rating: 4.2,
    reviews: 31,
    phone: "+56 2 2666 1190",
    email: "hola@inmobiliariaandes.cl",
    website: "https://example.net",
    linkedin: "https://linkedin.com",
    score: 71,
    reason:
      "Ticket potencial alto; experiencia web funcional pero visualmente desactualizada y sin contenidos de confianza.",
    status: "contactar",
    source: "demostración",
    contactConfidence: "alta",
  },
  {
    placeId: "demo-5",
    name: "Bistró Central",
    category: "Restaurante",
    address: "José Victorino Lastarria 88",
    city: "Santiago",
    latitude: -33.438,
    longitude: -70.64,
    rating: 4.6,
    reviews: 328,
    phone: "+56 2 2638 0098",
    instagram: "https://instagram.com",
    score: 64,
    reason:
      "Marca conocida y alto tráfico, aunque depende de redes y plataformas externas para comunicar su experiencia.",
    status: "nuevo",
    source: "demostración",
    contactConfidence: "media",
  },
];

const statuses: Record<string, string> = {
  nuevo: "Nuevo",
  revisar: "Revisar",
  prioridad: "Prioridad alta",
  contactar: "Contactar",
  contactado: "Contactado",
  respondio: "Respondió",
  reunion: "Reunión agendada",
  propuesta: "Propuesta enviada",
  cliente: "Cliente ganado",
  descartado: "Descartado",
};

type SearchHistoryEntry = { id:string; country?:string; query:string; city:string; commune:string; searchedAt:string; resultCount:number; braveRequests:number; googleRequests:number; };
const SEARCH_HISTORY_KEY = "pixly-scout-search-history-v1";
function searchHistoryKey(country:string, query:string, city:string, commune:string) { return [country.trim().toUpperCase(), query.trim().toLowerCase(), city.trim().toLowerCase(), commune.trim().toLowerCase()].join("|"); }
function safeFileSlug(value:string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0,70) || "busqueda"; }
const countryLocations: Record<string, { name:string; subdivisionLabel:string; cities:Record<string,string[]> }> = {
  CL: {
    name: "Chile",
    subdivisionLabel: "comuna",
    cities: {
  "Santiago": ["Santiago Centro", "Alhué", "Buin", "Calera de Tango", "Cerrillos", "Cerro Navia", "Colina", "Conchalí", "Curacaví", "El Bosque", "El Monte", "Estación Central", "Huechuraba", "Independencia", "Isla de Maipo", "La Cisterna", "La Florida", "La Granja", "La Pintana", "La Reina", "Lampa", "Las Condes", "Lo Barnechea", "Lo Espejo", "Lo Prado", "Macul", "Maipú", "María Pinto", "Melipilla", "Ñuñoa", "Padre Hurtado", "Paine", "Pedro Aguirre Cerda", "Peñaflor", "Peñalolén", "Pirque", "Providencia", "Pudahuel", "Puente Alto", "Quilicura", "Quinta Normal", "Recoleta", "Renca", "San Bernardo", "San Joaquín", "San José de Maipo", "San Miguel", "San Pedro", "San Ramón", "Talagante", "Tiltil", "Vitacura"],
  "Gran Valparaíso": ["Valparaíso", "Viña del Mar", "Concón", "Quilpué", "Villa Alemana"],
  "Gran Concepción": ["Concepción", "Talcahuano", "Hualpén", "Chiguayante", "San Pedro de la Paz", "Coronel", "Lota", "Penco", "Tomé"],
  "La Serena–Coquimbo": ["La Serena", "Coquimbo"],
  "Antofagasta": ["Antofagasta", "Mejillones"],
  "Temuco": ["Temuco", "Padre Las Casas"],
  "Puerto Montt": ["Puerto Montt", "Puerto Varas"],
  "Rancagua": ["Rancagua", "Machalí"],
  "Iquique": ["Iquique", "Alto Hospicio"],
  "Talca": ["Talca", "Maule", "San Clemente"],
  "Chillán": ["Chillán", "Chillán Viejo"],
  "Valdivia": ["Valdivia", "Corral"],
  "Osorno": ["Osorno", "San Pablo"],
  "Arica": ["Arica"],
  "Copiapó": ["Copiapó", "Tierra Amarilla"],
  "Punta Arenas": ["Punta Arenas"],
    },
  },
  CO: {
    name: "Colombia",
    subdivisionLabel: "localidad o barrio",
    cities: {
      "Bogotá": ["Usaquén", "Chapinero", "Santa Fe", "San Cristóbal", "Usme", "Tunjuelito", "Bosa", "Kennedy", "Fontibón", "Engativá", "Suba", "Barrios Unidos", "Teusaquillo", "Los Mártires", "Antonio Nariño", "Puente Aranda", "La Candelaria", "Rafael Uribe Uribe", "Ciudad Bolívar", "Sumapaz"],
      "Medellín": ["El Poblado", "Laureles-Estadio", "Belén", "La América", "Guayabal", "Buenos Aires", "La Candelaria", "Castilla", "Robledo", "Aranjuez", "Manrique", "Popular", "Santa Cruz", "Villa Hermosa", "San Javier"],
      "Cali": ["Granada", "San Antonio", "El Peñón", "Ciudad Jardín", "Valle del Lili", "Pance", "San Fernando", "Versalles", "La Flora", "Santa Mónica", "Aguablanca", "Centro"],
      "Barranquilla": ["Riomar", "Norte-Centro Histórico", "Metropolitana", "Sur Occidente", "Sur Oriente", "Alto Prado", "El Prado", "Villa Santos", "Buenavista"],
      "Cartagena": ["Bocagrande", "Centro Histórico", "Getsemaní", "Manga", "Castillogrande", "El Laguito", "Crespo", "La Boquilla", "Zona Industrial"],
      "Bucaramanga": ["Cabecera del Llano", "Sotomayor", "Provenza", "Cañaveral", "Centro", "San Francisco", "Real de Minas", "Lagos del Cacique"],
      "Pereira": ["Circunvalar", "Álamos", "Cerritos", "Cuba", "Centro", "Pinares", "Dosquebradas"],
      "Manizales": ["Palogrande", "El Cable", "La Estrella", "Milán", "Centro", "Chipre", "Villamaría"],
      "Santa Marta": ["El Rodadero", "Centro Histórico", "Bello Horizonte", "Pozos Colorados", "Mamatoco", "Taganga"],
      "Cúcuta": ["Caobos", "La Riviera", "Centro", "Quinta Oriental", "La Playa", "Los Patios", "Villa del Rosario"],
    },
  },
};


function Score({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="score-ring grid size-10 place-items-center rounded-full"
        style={{ "--score": value } as React.CSSProperties}
      >
        <div className="grid size-8 place-items-center rounded-full bg-[#10111f] text-xs font-bold">
          {value}
        </div>
      </div>
      <span className="hidden text-xs text-muted-foreground xl:inline">
        {value >= 80
          ? "Prioridad alta"
          : value >= 65
            ? "Prioridad media"
            : "Oportunidad"}
      </span>
    </div>
  );
}
function Channel({
  href,
  label,
  children,
}: {
  href?: string;
  label: string;
  children: React.ReactNode;
}) {
  return href ? (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid size-8 place-items-center rounded-lg border bg-white/[.03] text-muted-foreground transition hover:border-cyan-400/50 hover:text-cyan-300"
    >
      {children}
    </a>
  ) : (
    <span
      aria-label={`${label} no disponible`}
      className="grid size-8 place-items-center rounded-lg border opacity-25"
    >
      {children}
    </span>
  );
}

function opportunityList(p: Prospect) {
  return (p.problems?.length ? p.problems : [p.reason])
    .filter(Boolean)
    .slice(0, 4)
    .map((problem) => problem.replace(/\.$/, ""));
}
function serviceList(p: Prospect) {
  return [
    ...(p.pixlyServices || []),
    ...(p.performanceServices || []),
    ...(p.intelligenceServices || []),
    ...(p.alojaServices || []),
  ].filter(Boolean).slice(0, 3);
}
function phoneScript(p: Prospect) {
  const opportunities = opportunityList(p);
  const services = serviceList(p);
  return `Hola, ¿hablo con la empresa ${p.name}? Mi nombre es [NOMBRE] y soy parte de Pixly. Encontramos su empresa mientras revisábamos negocios de ${p.category.toLowerCase()} en ${p.city}. Al conocer su presencia digital vimos algunas oportunidades que podrían ayudarles a recibir más consultas y presentar mejor sus servicios, especialmente: ${opportunities.join("; ").toLowerCase()}. No se trata de una llamada técnica; queremos mostrarles de manera sencilla qué se puede mejorar y qué acciones tendrían mayor prioridad. Desde Pixly podemos apoyarles con ${services.join(", ") || "una revisión digital y un plan de mejora"}. ¿Actualmente están trabajando con alguien en estas áreas? [ESCUCHAR RESPUESTA]. Si le parece, podemos coordinar una conversación breve de 20 minutos para mostrarle los hallazgos y recomendarle los primeros pasos, sin compromiso. ¿Qué día le acomodaría?`;
}
function emailScript(p: Prospect) {
  const opportunities = opportunityList(p);
  const services = serviceList(p);
  const bullets = opportunities.map((item) => `• ${item}`).join("\n");
  return `Asunto: Vimos oportunidades de mejora para ${p.name}\n\nHola, equipo de ${p.name}:\n\nEncontramos su empresa mientras revisábamos negocios de ${p.category.toLowerCase()} en ${p.city} y analizamos su presencia digital. Vimos algunas oportunidades que podrían ayudarles a presentar mejor sus servicios y generar más consultas:\n\n${bullets}\n\nDesde Pixly podemos ayudarles con ${services.join(", ") || "una revisión digital y un plan de mejora priorizado"}. La idea es explicarles los hallazgos de forma sencilla y recomendar solo las acciones que realmente puedan aportar al negocio.\n\n¿Les gustaría que coordinemos una conversación breve de 20 minutos para mostrarles las oportunidades principales?\n\nSaludos,\n[NOMBRE]\nEquipo Pixly`;
}

function contactSource(p: Prospect, label: string) {
  const keys: Record<string,string>={"Teléfono":"phone","Correo":"email","WhatsApp":"whatsapp","Sitio web":"website","LinkedIn":"linkedin","Instagram":"instagram","Facebook":"facebook","Google Maps":"mapsUrl"};
  return p.contactSources?.[keys[label]];
}

function ratingLabel(p: Prospect) {
  return Number(p.rating) > 0 ? `★ ${p.rating}` : "Sin calificación";
}

function reviewsLabel(p: Prospect) {
  return Number(p.reviews) > 0 ? `${p.reviews} reseñas` : "Sin reseñas";
}

export default function LeadIntelligence() {
  useEffect(() => {
    window.history.replaceState(null, "", "/");
    return undefined;
  }, []);
  const [introVisible, setIntroVisible] = useState(true);
  const [showScout, setShowScout] = useState(false);
  const [introLeaving, setIntroLeaving] = useState(false);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("CL");
  const [city, setCity] = useState("");
  const [commune, setCommune] = useState("");
  const [minRating, setMinRating] = useState("");
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Prospect[]>([]);
  const [selected, setSelected] = useState<Prospect | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [source, setSource] = useState("idle");
  const [status, setStatus] = useState("todos");
  const [advancedFilter, setAdvancedFilter] = useState("todos");
  const [view, setView] = useState<"table" | "map">("table");
  const [notice, setNotice] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchProgress, setBatchProgress] = useState<{current:number;total:number}|null>(null);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());
  const [usage, setUsage] = useState({google:0,brave:0});
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const batchController = useRef<AbortController | null>(null);
  const activeLocationConfig = countryLocations[country] || countryLocations.CL;
  const cityCommunes = activeLocationConfig.cities;
  const currentSearchKey = searchHistoryKey(country, query, city, commune);
  const alreadySearched = searchHistory.some((entry) => searchHistoryKey(entry.country || "CL", entry.query, entry.city, entry.commune) === currentSearchKey);
  const filtered = useMemo(
    () =>
      items.filter(
        (p) =>
          (status === "todos" || p.status === status) &&
          Number(p.rating) >= Number(minRating) &&
          (advancedFilter === "todos" ||
            (advancedFilter === "sin-web" && !p.website) ||
            (advancedFilter === "sin-whatsapp" && !p.whatsapp) ||
            (advancedFilter === "reputacion-brecha" && Number(p.rating) >= 4.3 && (p.needScore || 0) >= 65) ||
            (advancedFilter === "intelligence" && !!p.intelligenceServices?.length) ||
            (advancedFilter === "pixly" && !!p.pixlyServices?.length) ||
            (advancedFilter === "aloja" && !!p.alojaServices?.length)),
      ),
    [items, status, minRating, advancedFilter],
  );
  const exportRows = filtered.filter((p) => !selectedIds.size || selectedIds.has(p.placeId));
  const high = items.filter((x) => x.score >= 80).length;
  const withContact = items.filter(
    (x) => x.phone || x.email || x.whatsapp,
  ).length;

  useEffect(() => {
    try { const raw=window.localStorage.getItem(SEARCH_HISTORY_KEY); if(raw) setSearchHistory(JSON.parse(raw)); } catch {}
    const scoutTimer = window.setTimeout(() => setShowScout(true), 1700);
    const leaveTimer = window.setTimeout(() => setIntroLeaving(true), 3000);
    const finishTimer = window.setTimeout(() => setIntroVisible(false), 3500);
    return () => {
      window.clearTimeout(scoutTimer);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(finishTimer);
    };
  }, []);

  function persistSearchHistory(next:SearchHistoryEntry[]) { setSearchHistory(next); try { window.localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next.slice(0,100))); } catch {} }
  function resetVisibleSearchResults() {
    setItems([]);
    setSelected(null);
    setSelectedIds(new Set());
    setFailedIds(new Set());
    setNextPageToken(null);
    setSource("idle");
    setNotice("");
  }
  async function search(force=false) {
    if (!query.trim() || !city || !commune) return;
    if (!force && alreadySearched) { setHistoryOpen(true); setNotice("Esta combinación de nicho + ciudad + comuna ya fue buscada. Revisa el Historial antes de volver a gastar una búsqueda."); return; }
    setLoading(true);
    try {
      const location = commune || city;
      const r = await fetch(
        `/api/search?q=${encodeURIComponent(query)}&city=${encodeURIComponent(location)}&country=${encodeURIComponent(country)}`,
      );
      const raw = await r.text();
      let data: any = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch {
        throw new Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}). Revisa el deploy de Netlify y vuelve a intentar.`);
      }
      if (!r.ok) throw new Error(data.error || `La búsqueda falló (HTTP ${r.status}).`);
      setItems(data.prospects || []);
      setSelected(data.prospects?.[0] || null);
      setSelectedIds(new Set());
      setNextPageToken(data.nextPageToken || null);
      setUsage((current)=>({google:current.google+(data.usage?.google||0),brave:current.brave+(data.usage?.brave||0)}));
      setSource(data.mode || "live");
      const historyEntry:SearchHistoryEntry={id:Date.now().toString(),country,query:query.trim(),city,commune,searchedAt:new Date().toISOString(),resultCount:data.prospects?.length||0,braveRequests:data.usage?.brave||0,googleRequests:data.usage?.google||0};
      persistSearchHistory([historyEntry,...searchHistory.filter((entry)=>searchHistoryKey(entry.country || "CL",entry.query,entry.city,entry.commune)!==currentSearchKey)]);
      setNotice(data.notice || (data.prospects?.length ? "" : "No se encontraron empresas que cumplan el perfil Pixly."));
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!nextPageToken || loading) return;
    setLoading(true);
    try {
      const location = commune || city;
      const r = await fetch(`/api/search?q=${encodeURIComponent(query)}&city=${encodeURIComponent(location)}&country=${encodeURIComponent(country)}&pageToken=${encodeURIComponent(nextPageToken)}`);
      const raw = await r.text();
      let data: any = {};
      try { data = raw ? JSON.parse(raw) : {}; } catch { throw new Error(`El servidor devolvió una respuesta no válida (HTTP ${r.status}).`); }
      if (!r.ok) throw new Error(data.error || "No fue posible cargar más empresas.");
      setItems((current) => {
        const merged = [...new Map([...current, ...(data.prospects || [])].map((item) => [item.placeId, item])).values()].sort((a,b)=>b.score-a.score);
        setNextPageToken(merged.length >= 60 ? null : (data.nextPageToken || null));
        return merged.slice(0,60);
      });
      setUsage((current)=>({google:current.google+(data.usage?.google||0),brave:current.brave+(data.usage?.brave||0)}));
      setNotice(data.notice || "Se agregaron más empresas.");
    } catch (error: any) {
      setNotice(error.message || "No fue posible cargar más empresas.");
    } finally {
      setLoading(false);
    }
  }

  function clearAll() {
    setQuery("");
    setCity("");
    setCommune("");
    setMinRating("");
    setItems([]);
    setSelected(null);
    setDetailOpen(false);
    setSource("idle");
    setStatus("todos");
    setAdvancedFilter("todos");
    setView("table");
    setSelectedIds(new Set());
    setFailedIds(new Set());
    setUsage({google:0,brave:0});
    setNextPageToken(null);
    setNotice("");
  }

  async function downloadExcel() {
    const XLSX = await import("xlsx");
    const rows = exportRows.map((p) => ({
      Empresa: p.name, Rubro: p.category, Comuna: p.city, "Oportunidad Pixly": p.score,
      Teléfono: p.phone ?? "", Correo: p.email ?? "", WhatsApp: p.whatsapp ?? "",
      Web: p.website ?? "", LinkedIn: p.linkedin ?? "",
      Instagram: p.instagram ?? "", Facebook: p.facebook ?? "", "Google Maps": p.mapsUrl ?? "",
      Dirección: p.address, "Capacidad comercial": p.capacityScore ?? "",
      "Necesidad digital": p.needScore ?? "", "Contactabilidad": p.contactabilityScore ?? "",
      "Presupuesto estimado": p.estimatedBudget ?? "", "Plan Pixly recomendado": p.recommendedService ?? "",
      "Problemas encontrados": (p.problems || [p.reason]).join(" | "),
      "Problemas estéticos": (p.aestheticProblems || []).join(" | "),
      "Problemas de navegación": (p.navigationProblems || []).join(" | "),
      "Problemas móviles": (p.mobileProblems || []).join(" | "),
      "Problemas de conversión": (p.conversionProblems || []).join(" | "),
      "Problemas SEO": (p.seoProblems || []).join(" | "),
      "Problemas e incongruencias en redes": (p.socialProblems || []).join(" | "),
      "Servicios Pixly específicos": (p.pixlyServices || []).join(" | "),
      "Servicios Pixly Performance": (p.performanceServices || []).join(" | "),
      "Servicios Pixly Intelligence": (p.intelligenceServices || []).join(" | "),
      "Servicios Aloja Agency": (p.alojaServices || []).join(" | "),
      "Guion para llamada": phoneScript(p),
      "Guion para correo": emailScript(p),
      Responsable: p.owner ?? "", "Próxima acción": p.nextActionAt ?? "",
      Historial: (p.history || []).map((entry)=>`${entry.at}: ${entry.detail}`).join(" | "),
      Calificación: ratingLabel(p), Reseñas: reviewsLabel(p),
      Estado: statuses[p.status] ?? p.status, Motivo: p.reason, Fuente: p.source, Notas: p.notes ?? "",
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    sheet["!cols"] = [{wch:30},{wch:20},{wch:18},{wch:18},{wch:20},{wch:30},{wch:18},{wch:34},{wch:38},{wch:34},{wch:34},{wch:42},{wch:42},{wch:18},{wch:18},{wch:18},{wch:25},{wch:28},{wch:14},{wch:12},{wch:16},{wch:55},{wch:34},{wch:30}];
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Prospectos");
    XLSX.writeFile(book, `pixly-scout-${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  function loadHistoryEntry(entry:SearchHistoryEntry){setCountry(entry.country || "CL");setQuery(entry.query);setCity(entry.city);setCommune(entry.commune);setHistoryOpen(false);setNotice("Búsqueda cargada desde el historial. Pulsa Buscar empresas para repetirla.");}
  function deleteHistoryEntry(id:string){persistSearchHistory(searchHistory.filter((entry)=>entry.id!==id));}
  function clearSearchHistory(){persistSearchHistory([]);}
  async function repeatHistoryEntry(entry:SearchHistoryEntry){const entryCountry=entry.country || "CL";setCountry(entryCountry);setQuery(entry.query);setCity(entry.city);setCommune(entry.commune);setHistoryOpen(false);setLoading(true);try{const location=entry.commune||entry.city;const r=await fetch(`/api/search?q=${encodeURIComponent(entry.query)}&city=${encodeURIComponent(location)}&country=${encodeURIComponent(entryCountry)}`);const data:any=await r.json();if(!r.ok)throw new Error(data.error||"No fue posible repetir la búsqueda.");setItems(data.prospects||[]);setSelected(data.prospects?.[0]||null);setSelectedIds(new Set());setNextPageToken(data.nextPageToken||null);setUsage((current)=>({google:current.google+(data.usage?.google||0),brave:current.brave+(data.usage?.brave||0)}));setSource(data.mode||"live");const repeated={...entry,country:entryCountry,id:Date.now().toString(),searchedAt:new Date().toISOString(),resultCount:data.prospects?.length||0,braveRequests:data.usage?.brave||0,googleRequests:data.usage?.google||0};persistSearchHistory([repeated,...searchHistory.filter((item)=>searchHistoryKey(item.country || "CL",item.query,item.city,item.commune)!==searchHistoryKey(entryCountry,entry.query,entry.city,entry.commune))]);setNotice(data.notice||"Búsqueda repetida correctamente.");}catch(error:any){setNotice(error.message||"No fue posible repetir la búsqueda.");}finally{setLoading(false);}}
  async function downloadPdf() {
    setNotice("Generando reporte PDF...");
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
      const pageWidth = 210;
      const pageHeight = 297;
      const marginX = 16;
      const contentWidth = 178;
      const topMargin = 18;
      const bottomMargin = 16;
      const lineHeight = 4.2;
      let y = topMargin;
      let logoDataUrl = "";

      try {
        const logoResponse = await fetch("/pixly-logo.png");
        if (logoResponse.ok) {
          const logoBlob = await logoResponse.blob();
          logoDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(logoBlob);
          });
        }
      } catch {
        // El reporte puede generarse sin la imagen.
      }

      const paintBackground = () => {
        pdf.setFillColor(8, 8, 18);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");
      };

      const addPage = () => {
        pdf.addPage();
        paintBackground();
        if (logoDataUrl) pdf.addImage(logoDataUrl, "PNG", marginX, 8, 8, 8);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(255, 255, 255);
        pdf.text("pixly", logoDataUrl ? 26 : marginX, 13);
        pdf.setTextColor(37, 217, 242);
        pdf.text("/ scout", logoDataUrl ? 33 : marginX + 8, 13);
        y = topMargin;
      };

      const ensureSpace = (height: number) => {
        if (y + height > pageHeight - bottomMargin) addPage();
      };

      const writeText = (
        text: string,
        options: {
          color?: [number, number, number];
          size?: number;
          bold?: boolean;
          gapBefore?: number;
          gapAfter?: number;
          indent?: number;
        } = {},
      ) => {
        const {
          color = [220, 224, 236],
          size = 9,
          bold = false,
          gapBefore = 0,
          gapAfter = 2.5,
          indent = 0,
        } = options;
        y += gapBefore;
        pdf.setFont("helvetica", bold ? "bold" : "normal");
        pdf.setFontSize(size);
        const lines = pdf.splitTextToSize(String(text || ""), contentWidth - indent);
        const height = Math.max(lineHeight, lines.length * lineHeight);
        ensureSpace(height + gapAfter);
        pdf.setTextColor(...color);
        pdf.text(lines, marginX + indent, y);
        y += height + gapAfter;
      };

      const writeSection = (
        label: string,
        values: string[] | undefined,
        color: [number, number, number],
      ) => {
        const cleanValues = (values || []).filter(Boolean);
        if (!cleanValues.length) return;
        writeText(label, { color, size: 9, bold: true, gapBefore: 1, gapAfter: 1 });
        cleanValues.forEach((value) => {
          writeText(`• ${value}`, { size: 8.5, indent: 2, gapAfter: 1.2 });
        });
      };

      paintBackground();
      if (logoDataUrl) pdf.addImage(logoDataUrl, "PNG", marginX, 10, 12, 12);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(12);
      pdf.text("pixly", 31, 16);
      pdf.setTextColor(37, 217, 242);
      pdf.text("/ scout", 42, 16);
      y = 31;
      writeText("Reporte de oportunidades", {
        color: [255, 255, 255],
        size: 22,
        bold: true,
        gapAfter: 2,
      });
      writeText(`${query || "Búsqueda"} · ${commune || city || "Ubicación no especificada"} · ${new Date().toLocaleDateString("es-CL")}`, {
        color: [170, 176, 196],
        size: 10,
        gapAfter: 4,
      });
      writeText(`${exportRows.length} prospectos seleccionados · ${exportRows.filter((p) => p.score >= 80).length} de prioridad alta`, {
        color: [255, 255, 255],
        size: 11,
        bold: true,
        gapAfter: 6,
      });

      exportRows.forEach((p, i) => {
        ensureSpace(35);
        if (i > 0) {
          pdf.setDrawColor(52, 54, 84);
          pdf.line(marginX, y, pageWidth - marginX, y);
          y += 6;
        }

        writeText(`#${i + 1} · ${p.score}/100`, {
          color: [255, 43, 133],
          size: 9,
          bold: true,
          gapAfter: 1,
        });
        writeText(p.name, {
          color: [255, 255, 255],
          size: 13,
          bold: true,
          gapAfter: 1,
        });
        writeText(`${p.category} · ${p.city} · ${ratingLabel(p)} · ${reviewsLabel(p)}`, {
          color: [170, 176, 196],
          size: 9,
          gapAfter: 3,
        });

        writeSection("Oportunidad detectada", [p.reason || "Sin observaciones adicionales."], [255, 255, 255]);
        writeSection("Datos de contacto", [
          `Teléfono: ${p.phone || "No encontrado"}`,
          `Correo: ${p.email || "No encontrado"}`,
          `WhatsApp: ${p.whatsapp || "No encontrado"}`,
          `Sitio web: ${p.website || "No encontrado"}`,
          `LinkedIn: ${p.linkedin || "No encontrado"}`,
          `Instagram: ${p.instagram || "No encontrado"}`,
          `Facebook: ${p.facebook || "No encontrado"}`,
        ], [37, 217, 242]);

        writeSection("Problemas estéticos y de marca", p.aestheticProblems, [255, 255, 255]);
        writeSection("Problemas de navegación e interacción", p.navigationProblems, [255, 255, 255]);
        writeSection("Problemas en dispositivos móviles", p.mobileProblems, [255, 255, 255]);
        writeSection("Problemas para convertir visitas en consultas", p.conversionProblems, [255, 255, 255]);
        writeSection("Problemas de posicionamiento", p.seoProblems, [255, 255, 255]);
        writeSection("Problemas en redes y plataformas", p.socialProblems, [255, 255, 255]);

        writeSection("1. Pixly · Web, diseño y conversión", p.pixlyServices || [p.recommendedService || "Servicio por definir"], [199, 243, 54]);
        writeSection("2. Pixly Performance · Campañas y redes", p.performanceServices || ["Diagnóstico de redes y campañas"], [255, 43, 133]);
        writeSection("3. Pixly Intelligence · Datos y decisiones", p.intelligenceServices || ["Diagnóstico de marketing"], [166, 103, 255]);
        if (p.alojaServices?.length) {
          writeSection("4. Aloja Agency · Soluciones para hotelería", p.alojaServices, [37, 217, 242]);
        }

        writeSection("Guion para llamada", [phoneScript(p)], [199, 243, 54]);
        writeSection("Guion para correo", [emailScript(p)], [37, 217, 242]);
        y += 4;
      });

      const totalPages = pdf.getNumberOfPages();
      for (let page = 1; page <= totalPages; page += 1) {
        pdf.setPage(page);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);
        pdf.setTextColor(110, 116, 140);
        pdf.text(`Pixly Scout · Página ${page} de ${totalPages}`, pageWidth - marginX, pageHeight - 7, { align: "right" });
      }

      const filename = `pixly-scout-${safeFileSlug(query)}-${safeFileSlug(commune || city)}-${new Date().toISOString().slice(0, 10)}.pdf`;
      const blob = pdf.output("blob");
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
      setNotice("Reporte PDF descargado correctamente.");
    } catch (error) {
      console.error("No fue posible generar el PDF", error);
      setNotice("No fue posible generar el PDF. Intenta nuevamente o reduce la cantidad de resultados.");
    }
  }
  function open(p: Prospect) {
    setSelected(p);
    setDetailOpen(true);
    if (p.website && !p.websiteChecked) {
      void analyzeOne(p, undefined, true)
        .then((next) => {
          setItems((current) => current.map((item) => item.placeId === next.placeId ? next : item));
          setSelected((current) => current?.placeId === next.placeId ? next : current);
        })
        .catch(() => {
          // La ficha sigue disponible aunque el sitio no permita la inspección automática.
        });
    }
  }
  function changeStatus(value: string) {
    if (!selected) return;
    const next = { ...selected, status: value };
    setSelected(next);
    setItems((v) => v.map((x) => (x.placeId === next.placeId ? next : x)));
  }
  async function analyzeOne(prospect: Prospect, signal?: AbortSignal, websiteOnly = false) {
    const r = await fetch("/api/analyze", {
      method: "POST", signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ website: prospect.website, name: prospect.name, city: prospect.city, category: prospect.category, capacityScore: prospect.capacityScore, phone: prospect.phone, websiteOnly }),
    });
    const data: any = await r.json();
    if (!r.ok) throw new Error(data.error || "No fue posible analizar");
    const needScore = data.audit
      ? Math.min(95, 45 + (data.audit.hasTitle ? 0 : 12) + (data.audit.hasDescription ? 0 : 12) + (data.audit.hasViewport ? 0 : 12) + (data.audit.hasForm ? 0 : 12))
      : prospect.website ? (prospect.needScore ?? 65) : 90;
    const mergedContacts = { ...prospect, ...data.contacts, contactSources: {...prospect.contactSources,...data.contactSources}, phone: data.contacts?.phone || prospect.phone };
    const contactabilityScore = Math.min(100, (mergedContacts.phone ? 35 : 0) + (mergedContacts.email ? 25 : 0) + (mergedContacts.whatsapp ? 20 : 0) + (mergedContacts.website ? 10 : 0) + (mergedContacts.linkedin || mergedContacts.instagram || mergedContacts.facebook ? 5 : 0) + (mergedContacts.mapsUrl ? 5 : 0));
    setUsage((current)=>({google:current.google,brave:current.brave+(data.usage?.brave||0)}));
    return { ...mergedContacts, ...data.recommendations, websiteChecked: true, needScore, contactabilityScore, score: Math.round((prospect.capacityScore ?? 65) * .4 + needScore * .4 + contactabilityScore * .2), reason: data.recommendations?.problems?.join(" ") || `${prospect.reason} Auditoría: ${data.audit.summary}` } as Prospect;
  }
  async function analyze() {
    if (!selected) {
      setNotice("Selecciona una empresa para analizar.");
      return;
    }
    setAnalyzing(true);
    setNotice("");
    try {
      const next = await analyzeOne(selected);
      setSelected(next);
      setItems((v) => v.map((x) => (x.placeId === next.placeId ? next : x)));
      setNotice("Empresa analizada y datos actualizados.");
    } catch (e: any) {
      setNotice(e.message);
    } finally {
      setAnalyzing(false);
    }
  }
  async function saveProspect() {
    if (!selected) return;
    try {
      const response=await fetch("/api/prospects",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({prospect:selected,activity:{at:new Date().toISOString(),type:"guardado",detail:`Estado: ${statuses[selected.status]||selected.status}`}})});
      const data:any=await response.json(); if(!response.ok)throw new Error(data.error);
      setSelected(data.prospect); setItems((current)=>current.map((item)=>item.placeId===data.prospect.placeId?data.prospect:item));
      setNotice("Prospecto guardado permanentemente en Pixly Scout.");
    } catch (e: any) {
      setNotice(e.message || "No fue posible guardar el prospecto.");
    }
  }
  async function loadSaved() {
    const response=await fetch("/api/prospects"); const data:any=await response.json();
    if(!response.ok){setNotice(data.error||"No fue posible cargar los prospectos.");return;}
    setItems(data.prospects||[]); setSelected(data.prospects?.[0]||null); setSelectedIds(new Set((data.prospects||[]).map((p:Prospect)=>p.placeId))); setSource("saved");
    setNotice(`${data.prospects?.length||0} prospectos guardados cargados.`);
  }
  async function deleteSelectedProspect() {
    if (!selected) return;
    const prospectToDelete = selected;
    const wasPersisted = source === "saved" || Boolean(prospectToDelete.history?.length);
    setItems((current) => current.filter((item) => item.placeId !== prospectToDelete.placeId));
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(prospectToDelete.placeId);
      return next;
    });
    setDetailOpen(false);
    setSelected(null);

    if (!wasPersisted) {
      setNotice("Prospecto eliminado de la lista actual.");
      return;
    }

    try {
      const response = await fetch(`/api/prospects?id=${encodeURIComponent(prospectToDelete.placeId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setNotice("Prospecto eliminado de la base y de la lista actual.");
    } catch {
      setNotice("El prospecto se quitó de la lista actual, pero no fue posible eliminar su copia guardada.");
    }
  }
  async function runBatch(ids:Set<string>) {
    const targets=items.filter((item)=>ids.has(item.placeId));
    if(!targets.length){setNotice("Selecciona al menos una empresa.");return;}
    const controller=new AbortController(); batchController.current=controller; setAnalyzing(true); setBatchProgress({current:0,total:targets.length});
    let completed=0; let failures=0; const nextFailed=new Set<string>();
    for(const prospect of targets){
      if(controller.signal.aborted)break;
      try{const next=await analyzeOne(prospect,controller.signal);setItems((current)=>current.map((item)=>item.placeId===next.placeId?next:item));if(selected?.placeId===next.placeId)setSelected(next);completed++;}
      catch(error){if(controller.signal.aborted)break;failures++;nextFailed.add(prospect.placeId);}
      setBatchProgress({current:completed+failures,total:targets.length});
    }
    setFailedIds(nextFailed); setAnalyzing(false); setBatchProgress(null); batchController.current=null; setNotice(controller.signal.aborted?`Análisis cancelado después de ${completed} empresas.`:`Análisis finalizado: ${completed} empresas actualizadas${failures?`, ${failures} pendientes para reintentar`:""}.`);
  }
  async function analyzeBatch(){await runBatch(selectedIds);}
  async function retryFailures(){await runBatch(failedIds);}

  useEffect(() => {
    const context = (document as any).modelContext;
    if (!context?.registerTool) return;
    const lifecycle = new AbortController();
    Promise.resolve(
      context.registerTool(
        {
          name: "search_b2b_companies",
          title: "Buscar empresas B2B",
          description: "Busca empresas por rubro y ciudad y actualiza la lista visible de prospectos.",
          inputSchema: { type: "object", properties: { query: { type: "string" }, city: { type: "string" } }, required: ["query", "city"], additionalProperties: false },
          annotations: { readOnlyHint: true, untrustedContentHint: true },
          execute: async (input: any) => {
            if (!input?.query || !input?.city) throw new Error("Rubro y ciudad son obligatorios");
            const r = await fetch(`/api/search?q=${encodeURIComponent(input.query)}&city=${encodeURIComponent(input.city)}`);
            const data: any = await r.json();
            if (!r.ok) throw new Error(data.error || "Búsqueda no disponible");
            setQuery(input.query); setCity(input.city); setItems(data.prospects || []); setSelected(data.prospects?.[0] || null); setSource(data.mode || "live");
            return { count: data.prospects?.length || 0, mode: data.mode };
          },
        },
        { signal: lifecycle.signal },
      ),
    ).catch(() => {});
    return () => lifecycle.abort();
  }, []);

  return (
    <main className="min-h-screen text-foreground">
      {introVisible && (
        <div className={`pixly-intro ${introLeaving ? "pixly-intro--leaving" : ""}`} aria-label="Pixly Scout">
          <div className="pixly-intro__glow" />
          <div className="pixly-intro__brand">
            <div className="pixly-intro__logo" aria-hidden="true">
              {Array.from({ length: 9 }, (_, index) => <span key={index} />)}
            </div>
            <div className="pixly-intro__name">
              <span className="pixly-intro__pixly">pixly</span>
              <span className={`pixly-intro__scout ${showScout ? "pixly-intro__scout--visible" : ""}`}>scout</span>
            </div>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-40 border-b bg-[#080812]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-4 lg:px-7">
          <div className="flex items-center gap-3">
            <img
              src="/pixly-logo.png"
              alt="Logo oficial de Pixly"
              width={40}
              height={40}
              className="size-10 shrink-0 object-contain"
            />
            <div>
              <div className="font-semibold tracking-tight">
                pixly <span className="text-cyan-300">/ scout</span>
              </div>
              <div className="text-[11px] text-muted-foreground">
                Explorador comercial
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={
                source === "live"
                  ? "border-lime-300/40 text-lime-300"
                  : source === "idle"
                    ? "border-white/20 text-muted-foreground"
                    : "border-amber-300/40 text-amber-300"
              }
            >
              <span className="mr-1.5 size-1.5 rounded-full bg-current" />
              {source === "live" ? "Datos en vivo" : source === "cache" ? "Caché reutilizada" : source === "saved" ? "Base guardada" : source === "idle" ? "Sin búsqueda" : "Modo demostración"}
            </Badge>
            <Button size="sm" variant="outline" className="hidden md:flex" onClick={()=>setHistoryOpen(true)}><History/>Historial</Button>
            <Button size="sm" variant="outline" className="hidden lg:flex" onClick={loadSaved}><Database/>Guardados</Button>
            <Button
              size="sm"
              className="hidden sm:flex"
              onClick={analyze}
              disabled={analyzing}
            >
              {analyzing ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Reanalizar selección
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Cerrar sesión" onClick={async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.reload();}}><LogOut/></Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1600px] px-4 py-5 lg:px-7">
        <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[.18em] text-cyan-300">
              Inteligencia comercial
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Empresas que necesitan a Pixly y pueden invertir
            </h1>
          </div>
          <p className="max-w-xl text-sm text-muted-foreground">
            Filtra capacidad comercial, necesidad digital y contactabilidad. Umbral mínimo estimado: {country === "CO" ? "COP $1.500.000 mensuales" : "$300.000 CLP mensuales"}.
          </p>
        </div>
        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[.03] px-4 py-2 text-xs"><div className="flex items-center gap-2 text-muted-foreground"><History className="size-4 text-cyan-300"/><span>{searchHistory.length} búsquedas registradas en este navegador.</span>{alreadySearched&&<Badge variant="outline" className="border-amber-300/30 text-amber-300">Esta búsqueda ya existe</Badge>}</div><Button size="sm" variant="ghost" onClick={()=>setHistoryOpen(true)}>Ver historial</Button></div>
        <div className="grid gap-3 rounded-2xl border bg-card/80 p-3 shadow-2xl shadow-black/20 sm:grid-cols-2 xl:grid-cols-[1.2fr_150px_1fr_1fr_140px_auto_auto]">
          <label className="relative">
            <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => { resetVisibleSearchResults(); setQuery(e.target.value); }}
              className="h-10 pl-9"
              aria-label="Rubro o tipo de empresa"
              placeholder="Rubro: clínicas, inmobiliarias..."
            />
          </label>
          <Select value={country} onValueChange={(value) => { resetVisibleSearchResults(); setCountry(value); setCity(""); setCommune(""); }}>
            <SelectTrigger className="h-10 w-full" aria-label="País">
              <SelectValue placeholder="País" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CL">🇨🇱 Chile</SelectItem>
              <SelectItem value="CO">🇨🇴 Colombia</SelectItem>
            </SelectContent>
          </Select>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-3 z-10 size-4 text-muted-foreground" />
            <Select value={city} onValueChange={(value) => { resetVisibleSearchResults(); setCity(value); setCommune(""); }}>
              <SelectTrigger className="h-10 w-full pl-9" aria-label={`Ciudad de ${activeLocationConfig.name}`}>
                <SelectValue placeholder="Selecciona una ciudad" />
              </SelectTrigger>
              <SelectContent className="max-h-80">
                {Object.keys(cityCommunes).map((cityName) => (
                  <SelectItem key={cityName} value={cityName}>
                    {cityName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Select value={commune} onValueChange={(value) => { resetVisibleSearchResults(); setCommune(value); }} disabled={!city}>
            <SelectTrigger className="h-10 w-full" aria-label={activeLocationConfig.subdivisionLabel}>
              <SelectValue placeholder={city ? `Selecciona ${activeLocationConfig.subdivisionLabel}` : "Primero elige ciudad"} />
            </SelectTrigger>
            <SelectContent className="max-h-80">
              {city && <SelectItem value={city}>{city} (toda el área)</SelectItem>}
              {(cityCommunes[city] || []).filter((name) => name !== city).map((communeName) => (
                <SelectItem key={communeName} value={communeName}>{communeName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={minRating} onValueChange={setMinRating}>
            <SelectTrigger className="h-10 w-full">
              <SelectValue placeholder="Calificación" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Cualquier nota</SelectItem>
              <SelectItem value="4">4,0 o más</SelectItem>
              <SelectItem value="4.5">4,5 o más</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => search()} disabled={loading || !query.trim() || !city || !commune} className="h-10 px-6">
            {loading ? <Loader2 className="animate-spin" /> : <Target />}Buscar
            empresas
          </Button>
          <Button onClick={clearAll} variant="outline" className="h-10 px-4" aria-label="Limpiar búsqueda y resultados">
            <Eraser />Limpiar
          </Button>
        </div>
        {notice && (
          <div
            role="status"
            className={`mt-3 rounded-xl border px-4 py-3 text-sm ${notice.includes("Se usó Brave como respaldo") ? "border-amber-400/30 bg-amber-400/10 text-amber-100" : "border-cyan-400/20 bg-cyan-400/5 text-cyan-100"}`}
          >
            <span className="font-semibold">{notice.includes("Se usó Brave como respaldo") ? "Respaldo activo: " : "Resultado: "}</span>
            {notice}
          </div>
        )}
        {(usage.google>0||usage.brave>0) && <p className="mt-2 text-right text-xs text-muted-foreground">Consumo de esta sesión: Google Places {usage.google} · Brave Search {usage.brave}</p>}
        {!!items.length && <p className="mt-1 text-right text-xs text-cyan-300">Analizar {selectedIds.size} seleccionados consumirá hasta {selectedIds.size * 2} consultas Brave. La auditoría inicial y “Cargar 20 más” no consumen Brave.</p>}
      </section>

      <section className="mx-auto grid max-w-[1600px] grid-cols-2 gap-3 px-4 pb-5 lg:grid-cols-4 lg:px-7">
        {[
          {
            label: "Prospectos encontrados",
            value: items.length,
            icon: Building2,
            color: "text-cyan-300",
          },
          {
            label: "Prioridad alta",
            value: high,
            icon: Target,
            color: "text-pink-400",
          },
          {
            label: "Con datos de contacto",
            value: withContact,
            icon: Phone,
            color: "text-lime-300",
          },
          {
            label: "En seguimiento",
            value: items.filter(
              (x) => !["nuevo", "descartado"].includes(x.status),
            ).length,
            icon: Users,
            color: "text-violet-400",
          },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border bg-card/70 p-4">
            <div className="flex items-center justify-between">
              <m.icon className={`size-4 ${m.color}`} />
              <span className="text-2xl font-semibold">{m.value}</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{m.label}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-[1600px] px-4 pb-8 lg:px-7">
        <div className="overflow-hidden rounded-2xl border bg-card/75">
          <div className="flex flex-col gap-3 border-b p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-[150px]">
                  <SlidersHorizontal />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los estados</SelectItem>
                  {Object.entries(statuses).map(([v, l]) => (
                    <SelectItem key={v} value={v}>
                      {l}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={advancedFilter} onValueChange={setAdvancedFilter}>
                <SelectTrigger className="w-[190px]"><Target/><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas las oportunidades</SelectItem>
                  <SelectItem value="sin-web">Sin sitio web</SelectItem>
                  <SelectItem value="sin-whatsapp">Sin WhatsApp</SelectItem>
                  <SelectItem value="reputacion-brecha">Alta reputación + brecha</SelectItem>
                  <SelectItem value="intelligence">Pixly Intelligence</SelectItem>
                  <SelectItem value="pixly">Servicios Pixly</SelectItem>
                  <SelectItem value="aloja">Hoteles · Aloja</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">
                {selectedIds.size} seleccionados · {filtered.length} resultados
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {nextPageToken && <Button size="sm" variant="outline" onClick={loadMore} disabled={loading}><Download/>Cargar 20 más</Button>}
              {batchProgress && <span className="text-xs text-cyan-300">Analizando {batchProgress.current}/{batchProgress.total}</span>}
              {analyzing && batchProgress ? <Button size="sm" variant="outline" onClick={()=>batchController.current?.abort()}><Square/>Cancelar</Button> : <Button size="sm" variant="outline" onClick={analyzeBatch} disabled={!selectedIds.size}><Play/>Analizar selección</Button>}
              {!!failedIds.size && !analyzing && <Button size="sm" variant="outline" onClick={retryFailures}><Loader2/>Reintentar {failedIds.size}</Button>}
              <Button size="sm" variant="outline" onClick={downloadExcel} disabled={!exportRows.length}><Download />Excel</Button>
              <Button size="sm" variant="outline" onClick={downloadPdf} disabled={!exportRows.length}><FileText />PDF</Button>
              <div className="flex rounded-lg border p-1">
              <Button
                size="icon-sm"
                variant={view === "table" ? "secondary" : "ghost"}
                onClick={() => setView("table")}
                aria-label="Vista de tabla"
              >
                <List />
              </Button>
              <Button
                size="icon-sm"
                variant={view === "map" ? "secondary" : "ghost"}
                onClick={() => setView("map")}
                aria-label="Vista de mapa"
              >
                <LayoutGrid />
              </Button>
              </div>
            </div>
          </div>
          {view === "table" ? (
            <div className="overflow-x-auto"><Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"><input type="checkbox" aria-label="Seleccionar todos" checked={filtered.length>0&&filtered.every((p)=>selectedIds.has(p.placeId))} onChange={(event)=>setSelectedIds((current)=>{const next=new Set(current);filtered.forEach((p)=>{if(event.target.checked)next.add(p.placeId);else next.delete(p.placeId);});return next;})}/></TableHead>
                  <TableHead className="min-w-[250px]">Empresa</TableHead>
                  <TableHead>Oportunidad</TableHead>
                  <TableHead>Contacto</TableHead>
                  <TableHead>Reputación</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow
                    key={p.placeId}
                    className="cursor-pointer"
                    onClick={() => open(p)}
                  >
                    <TableCell onClick={(event)=>event.stopPropagation()}><input type="checkbox" aria-label={`Seleccionar ${p.name}`} checked={selectedIds.has(p.placeId)} onChange={(event)=>setSelectedIds((current)=>{const next=new Set(current);if(event.target.checked)next.add(p.placeId);else next.delete(p.placeId);return next;})}/></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-pink-500/20 to-cyan-400/10 text-cyan-300">
                          <Building2 />
                        </div>
                        <div>
                          <div className="font-medium">{p.name}</div>
                          <div className="max-w-[260px] truncate text-xs text-muted-foreground">
                            {p.category} · {p.city}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Score value={p.score} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Channel
                          href={p.phone ? `tel:${p.phone}` : undefined}
                          label="Teléfono"
                        >
                          <Phone />
                        </Channel>
                        <Channel
                          href={p.email ? `mailto:${p.email}` : undefined}
                          label="Correo"
                        >
                          <Mail />
                        </Channel>
                        <Channel
                          href={
                            p.whatsapp
                              ? `https://wa.me/${p.whatsapp}`
                              : undefined
                          }
                          label="WhatsApp"
                        >
                          <MessageCircle />
                        </Channel>
                        <Channel href={p.website} label="Sitio web">
                          <Globe2 />
                        </Channel>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-amber-300">
                        {ratingLabel(p)}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {reviewsLabel(p)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{statuses[p.status]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Abrir ${p.name}`}
                      >
                        <ChevronRight />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table></div>
          ) : (
            <div className="grid min-h-[510px] lg:grid-cols-[1fr_340px]">
              <div className="map-grid relative min-h-[420px] overflow-hidden bg-[#0b1220]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent,#080812_85%)]" />
                {filtered.map((p, i) => (
                  <button
                    key={p.placeId}
                    onClick={() => {
                      setSelected(p);
                      setDetailOpen(true);
                    }}
                    className="absolute grid size-9 place-items-center rounded-full border-2 border-[#0b1220] bg-pink-500 font-bold shadow-[0_0_24px_rgba(255,43,133,.5)] transition hover:scale-110"
                    style={{
                      left: `${18 + ((i * 17) % 70)}%`,
                      top: `${18 + ((i * 23) % 66)}%`,
                    }}
                    aria-label={`Abrir ${p.name}`}
                  >
                    {p.score}
                  </button>
                ))}
                <div className="absolute bottom-4 left-4 rounded-xl border bg-[#080812]/90 px-3 py-2 text-xs text-muted-foreground">
                  <MapPin className="mr-1 inline size-3" />
                  Representación de ubicación · abre Google Maps desde cada
                  ficha
                </div>
              </div>
              <div className="border-l p-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Selección
                </p>
                {selected && (
                  <>
                    <h2 className="mt-2 text-xl font-semibold">
                      {selected.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selected.address}, {selected.city}
                    </p>
                    <div className="mt-5">
                      <Score value={selected.score} />
                    </div>
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                      {selected.reason}
                    </p>
                    <Button
                      className="mt-5 w-full"
                      onClick={() => setDetailOpen(true)}
                    >
                      Ver oportunidad completa
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto border-[#343654] bg-[#0f1020]"><DialogHeader><DialogTitle className="flex items-center gap-2"><History className="size-5 text-cyan-300"/>Historial de búsquedas</DialogTitle></DialogHeader><div className="space-y-3"><div className="rounded-xl border border-cyan-400/10 bg-cyan-400/[.03] p-3 text-sm text-muted-foreground">Se registra nicho + ciudad + comuna para evitar repetir búsquedas por accidente. Se guarda localmente y no consume API.</div>{!searchHistory.length?<div className="rounded-xl border p-6 text-center text-sm text-muted-foreground">Todavía no hay búsquedas.</div>:searchHistory.map((entry)=><div key={entry.id} className="rounded-xl border p-4"><div className="flex flex-col gap-3 md:flex-row md:justify-between"><div><div className="font-semibold">{entry.query}</div><div className="text-sm text-muted-foreground">{entry.country === "CO" ? "🇨🇴 Colombia" : "🇨🇱 Chile"} · {entry.city} · {entry.commune}</div><div className="mt-1 text-xs text-muted-foreground">{new Date(entry.searchedAt).toLocaleString("es-CL")} · {entry.resultCount} resultados · Brave {entry.braveRequests} · Google {entry.googleRequests}</div></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>loadHistoryEntry(entry)}><RotateCcw/>Cargar</Button><Button size="sm" onClick={()=>repeatHistoryEntry(entry)}><Search/>Repetir</Button><Button size="icon-sm" variant="ghost" onClick={()=>deleteHistoryEntry(entry.id)}><Trash2/></Button></div></div></div>)}{!!searchHistory.length&&<div className="flex justify-end"><Button size="sm" variant="ghost" className="text-pink-400" onClick={clearSearchHistory}><Trash2/>Borrar historial</Button></div>}</div></DialogContent></Dialog>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-[#343654] bg-[#0f1020]">
          <DialogHeader>
            <DialogTitle className="flex items-start justify-between gap-4 pr-8">
              <span>{selected?.name}</span>
              {selected && <Score value={selected.score} />}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="rounded-xl border bg-white/[.025] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Problemas encontrados
                </p>
                <ul className="mt-2 space-y-2 text-sm leading-6 text-muted-foreground">
                  {(selected.problems || [selected.reason]).map((problem) => <li key={problem} className="flex gap-2"><span className="text-pink-400">•</span><span>{problem}</span></li>)}
                </ul>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ["Estética y marca", selected.aestheticProblems],
                  ["Navegación", selected.navigationProblems],
                  ["Experiencia móvil", selected.mobileProblems],
                  ["Conversión", selected.conversionProblems],
                  ["SEO", selected.seoProblems],
                  ["Redes y plataformas", selected.socialProblems],
                ].filter(([,values]) => (values as string[] | undefined)?.length).map(([label,values]) => (
                  <div key={label as string} className="rounded-xl border p-3">
                    <p className="text-xs font-medium text-cyan-300">{label as string}</p>
                    <ul className="mt-2 space-y-1 text-xs leading-5 text-muted-foreground">
                      {(values as string[]).map((value) => <li key={value}>• {value}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Capacidad comercial</p><p className="mt-1 text-xl font-semibold">{selected.capacityScore ?? "—"}<span className="text-sm text-muted-foreground">/100</span></p></div>
                <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Necesidad digital</p><p className="mt-1 text-xl font-semibold">{selected.needScore ?? "—"}<span className="text-sm text-muted-foreground">/100</span></p></div>
                <div className="rounded-xl border p-3"><p className="text-xs text-muted-foreground">Contactabilidad</p><p className="mt-1 text-xl font-semibold">{selected.contactabilityScore ?? "—"}<span className="text-sm text-muted-foreground">/100</span></p></div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border p-3"><p className="flex items-center gap-2 text-xs text-muted-foreground"><DollarSign className="size-4"/>Capacidad mínima estimada</p><p className="mt-1 font-medium">{selected.estimatedBudget || "Desde $300.000 CLP/mes"}</p></div>
                <div className="rounded-xl border p-3"><p className="flex items-center gap-2 text-xs text-muted-foreground"><BriefcaseBusiness className="size-4"/>Plan Pixly recomendado</p><p className="mt-1 font-medium text-lime-300">{selected.recommendedService || "Auditoría Pixly"}</p></div>
              </div>
              <div className="rounded-xl border border-lime-300/20 bg-lime-300/[.03] p-4">
                <h3 className="font-medium text-lime-300">1. Pixly · Web, diseño y conversión</h3>
                <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  {(selected.pixlyServices || ["Auditoría digital y estrategia de crecimiento"]).map((service) => <li key={service} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lime-300"/><span>{service}</span></li>)}
                </ul>
              </div>
              <div className="rounded-xl border border-pink-400/20 bg-pink-400/[.04] p-4">
                <h3 className="font-medium text-pink-300">2. Pixly Performance · Campañas y redes</h3>
                <p className="mt-1 text-xs text-muted-foreground">Corrige incongruencias entre plataformas y transforma la presencia social en campañas medibles.</p>
                <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  {(selected.performanceServices || ["Diagnóstico de redes y campañas"]).map((service) => <li key={service} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pink-300"/><span>{service}</span></li>)}
                </ul>
                <a href="https://pixlyaimarketing.com/performance" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-pink-300 hover:underline">Conocer Pixly Performance <ExternalLink className="size-3"/></a>
              </div>
              <div className="rounded-xl border border-violet-400/20 bg-violet-400/[.04] p-4">
                <h3 className="font-medium text-violet-300">3. Pixly Intelligence · Datos y decisiones</h3>
                <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  {(selected.intelligenceServices || ["Pixly Marketing AI — diagnóstico de rendimiento multicanal"]).map((service) => <li key={service} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-violet-300"/><span>{service}</span></li>)}
                </ul>
                <a href="https://pixlyaimarketing.com/marketing-intelligence" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-violet-300 hover:underline">Conocer Pixly Intelligence <ExternalLink className="size-3"/></a>
              </div>
              {!!selected.alojaServices?.length && (
                <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[.03] p-4">
                  <h3 className="font-medium text-cyan-300">4. Aloja Agency · Soluciones para hotelería</h3>
                  <ul className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                    {selected.alojaServices.map((service) => <li key={service} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-300"/><span>{service}</span></li>)}
                  </ul>
                  <a href="https://aloja-agency.web.app" target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline">Visitar Aloja Agency <ExternalLink className="size-3"/></a>
                </div>
              )}
              <div>
                <h3 className="mb-3 font-medium">Canales de contacto</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    [
                      Phone,
                      selected.phone,
                      "Teléfono",
                      selected.phone ? `tel:${selected.phone}` : "",
                    ],
                    [
                      Mail,
                      selected.email,
                      "Correo",
                      selected.email ? `mailto:${selected.email}` : "",
                    ],
                    [
                      MessageCircle,
                      selected.whatsapp,
                      "WhatsApp",
                      selected.whatsapp
                        ? `https://wa.me/${selected.whatsapp}`
                        : "",
                    ],
                    [
                      Globe2,
                      selected.website,
                      "Sitio web",
                      selected.website || "",
                    ],
                    [
                            Share2,
                      selected.linkedin,
                      "LinkedIn",
                      selected.linkedin || "",
                    ],
                    [
                            Share2,
                      selected.instagram,
                      "Instagram",
                      selected.instagram || "",
                    ],
                    [
                            Share2,
                      selected.facebook,
                      "Facebook",
                      selected.facebook || "",
                    ],
                    [
                      MapPin,
                      selected.mapsUrl,
                      "Google Maps",
                      selected.mapsUrl || "",
                    ],
                  ].map(([Icon, value, label, href]: any) => (
                    <div
                      key={label}
                      className="flex items-center gap-3 rounded-xl border p-3"
                    >
                      <Icon className="size-4 text-cyan-300" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-muted-foreground">
                          {label}
                        </div>
                        <div className="truncate text-sm">
                          {value || "No encontrado"}
                        </div>
                        {contactSource(selected,label) && <div className="text-[10px] text-cyan-300">Fuente: {contactSource(selected,label)}</div>}
                      </div>
                      {href && (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Abrir ${label}`}
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Confianza de datos: {selected.contactConfidence}. Verifica la
                  información antes de contactar.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm">Estado comercial</label>
                  <Select value={selected.status} onValueChange={changeStatus}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(statuses).map(([v, l]) => (
                        <SelectItem key={v} value={v}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-2 block text-sm">Fuente</label>
                  <div className="flex h-9 items-center rounded-lg border px-3 text-sm text-muted-foreground">
                    {selected.source}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm">Responsable</label>
                  <Input value={selected.owner||""} onChange={(event)=>{const next={...selected,owner:event.target.value};setSelected(next);setItems((current)=>current.map((item)=>item.placeId===next.placeId?next:item));}} placeholder="Nombre del responsable"/>
                </div>
                <div>
                  <label className="mb-2 block text-sm">Próxima acción</label>
                  <Input type="date" value={selected.nextActionAt||""} onChange={(event)=>{const next={...selected,nextActionAt:event.target.value};setSelected(next);setItems((current)=>current.map((item)=>item.placeId===next.placeId?next:item));}}/>
                </div>
              </div>
              <div className="grid gap-3">
                <div className="rounded-xl border bg-white/[.025] p-4">
                  <h3 className="text-sm font-medium">Guion para llamada telefónica</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{phoneScript(selected)}</p>
                </div>
                <div className="rounded-xl border bg-white/[.025] p-4">
                  <h3 className="text-sm font-medium">Guion para correo</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">{emailScript(selected)}</p>
                </div>
              </div>
              {!!selected.history?.length && <div><h3 className="mb-2 text-sm font-medium">Historial</h3><div className="max-h-36 space-y-2 overflow-y-auto">{[...selected.history].reverse().map((entry,index)=><div key={`${entry.at}-${index}`} className="rounded-lg border px-3 py-2 text-xs"><span className="text-muted-foreground">{new Date(entry.at).toLocaleString("es-CL")}</span><span className="ml-2">{entry.detail}</span></div>)}</div></div>}
              <div>
                <label className="mb-2 block text-sm">Notas</label>
                <Textarea
                  value={selected.notes || ""}
                  onChange={(event) => {
                    const next = { ...selected, notes: event.target.value };
                    setSelected(next);
                    setItems((current) => current.map((item) => item.placeId === next.placeId ? next : item));
                  }}
                  placeholder="Agrega contexto para el próximo contacto..."
                  rows={3}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <div className="flex gap-2"><Button variant="outline" onClick={() => setDetailOpen(false)}>
                  <X />
                  Cerrar
                </Button><Button variant="outline" className="text-pink-400" onClick={deleteSelectedProspect}><Trash2/>Eliminar</Button></div>
                <Button onClick={saveProspect}>
                  <Save />
                  Guardar prospecto
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
