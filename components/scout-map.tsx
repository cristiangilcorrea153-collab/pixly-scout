"use client";

import { useEffect, useMemo, useState } from "react";
import { LocateFixed, Maximize2, Minus, Plus, Map as MapIcon } from "lucide-react";

type ScoutMapProspect = {
  placeId: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  rating?: number;
  score?: number;
};

type ScoutMapProps = {
  prospects: ScoutMapProspect[];
  selectedPlaceId?: string | null;
  onSelect?: (placeId: string) => void;
};

function escapeScriptJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function ScoutMap({ prospects, selectedPlaceId, onSelect }: ScoutMapProps) {
  const [zoom, setZoom] = useState(13);
  const [frameReady, setFrameReady] = useState(false);

  const points = useMemo(
    () => prospects.filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude)),
    [prospects],
  );

  const center = useMemo(() => {
    if (!points.length) return { lat: -33.4489, lng: -70.6693 };
    const lat = points.reduce((sum, p) => sum + p.latitude, 0) / points.length;
    const lng = points.reduce((sum, p) => sum + p.longitude, 0) / points.length;
    return { lat, lng };
  }, [points]);

  const srcDoc = useMemo(() => {
    const data = escapeScriptJson(points);
    const selected = escapeScriptJson(selectedPlaceId ?? null);
    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
<style>
html,body,#map{height:100%;margin:0;background:#07101c}body{overflow:hidden;font-family:Inter,system-ui,sans-serif}.leaflet-container{background:#07101c}.leaflet-control-zoom{display:none}.leaflet-control-attribution{font-size:10px!important;background:rgba(5,10,18,.78)!important;color:#cbd5e1!important}.leaflet-control-attribution a{color:#7dd3fc!important}.scout-pin{width:26px;height:26px;border-radius:999px 999px 999px 4px;transform:rotate(-45deg);background:#ff1f78;border:3px solid #fff;box-shadow:0 5px 18px rgba(255,31,120,.55)}.scout-pin span{display:block;transform:rotate(45deg);font:700 11px/20px Inter,system-ui;color:#fff;text-align:center}.scout-pin.selected{background:#7c3aed;box-shadow:0 0 0 5px rgba(124,58,237,.24),0 6px 20px rgba(124,58,237,.7);z-index:9999!important}.leaflet-popup-content-wrapper,.leaflet-popup-tip{background:#0c1422;color:#e5e7eb;border:1px solid rgba(148,163,184,.2)}.leaflet-popup-content{margin:12px 14px;min-width:190px}.popup-title{font-weight:700;margin-bottom:5px}.popup-meta{font-size:12px;color:#94a3b8}.popup-score{margin-top:8px;color:#f9a8d4;font-weight:700}
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
<script>
const prospects=${data};
const selectedPlaceId=${selected};
const center=${JSON.stringify(center)};
const zoom=${zoom};
const map=L.map('map',{zoomControl:false,preferCanvas:true}).setView([center.lat,center.lng],zoom);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
const bounds=[];
prospects.forEach((p,index)=>{
  const isSelected=p.placeId===selectedPlaceId;
  const icon=L.divIcon({className:'',html:'<div class="scout-pin '+(isSelected?'selected':'')+'"><span>'+(index+1)+'</span></div>',iconSize:[26,26],iconAnchor:[13,25],popupAnchor:[0,-24]});
  const marker=L.marker([p.latitude,p.longitude],{icon}).addTo(map);
  marker.bindPopup('<div class="popup-title">'+escapeHtml(p.name)+'</div><div class="popup-meta">'+escapeHtml(p.address||p.city||'')+'</div><div class="popup-score">Score '+(p.score??'—')+(p.rating?' · ★ '+p.rating:'')+'</div>');
  marker.on('click',()=>parent.postMessage({type:'pixly-scout-map-select',placeId:p.placeId},'*'));
  bounds.push([p.latitude,p.longitude]);
});
if(bounds.length>1) map.fitBounds(bounds,{padding:[45,45],maxZoom:15});
function escapeHtml(value){return String(value).replace(/[&<>'\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','\"':'&quot;'}[c]));}
window.addEventListener('message',(event)=>{if(event.data?.type==='pixly-scout-map-focus'){const p=prospects.find(x=>x.placeId===event.data.placeId);if(p){map.flyTo([p.latitude,p.longitude],Math.max(map.getZoom(),16),{duration:.6});}}});
window.parent.postMessage({type:'pixly-scout-map-ready'},'*');
</script>
</body>
</html>`;
  }, [points, selectedPlaceId, center, zoom]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === "pixly-scout-map-select" && typeof event.data.placeId === "string") onSelect?.(event.data.placeId);
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSelect]);

  useEffect(() => {
    if (!selectedPlaceId) return;
    const frame = document.querySelector<HTMLIFrameElement>("[data-pixly-scout-map]");
    frame?.contentWindow?.postMessage({ type: "pixly-scout-map-focus", placeId: selectedPlaceId }, "*");
  }, [selectedPlaceId, frameReady]);

  return (
    <div className="relative h-full min-h-[520px] overflow-hidden rounded-2xl border border-white/10 bg-[#07101c] shadow-2xl shadow-black/30">
      <iframe
        data-pixly-scout-map
        title="Mapa de empresas encontradas"
        srcDoc={srcDoc}
        onLoad={() => setFrameReady(true)}
        className="absolute inset-0 h-full w-full border-0"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between p-3">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/10 bg-[#07101c]/85 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xl">
          <MapIcon className="size-4 text-cyan-300" />
          Mapa real · {points.length} empresas con ubicación
        </div>
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/10 bg-[#07101c]/85 p-1 backdrop-blur-xl">
          <button type="button" aria-label="Centrar mapa" onClick={() => setZoom(13)} className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><LocateFixed className="size-4" /></button>
          <button type="button" aria-label="Acercar mapa" onClick={() => setZoom((value) => Math.min(18, value + 1))} className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><Plus className="size-4" /></button>
          <button type="button" aria-label="Alejar mapa" onClick={() => setZoom((value) => Math.max(8, value - 1))} className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><Minus className="size-4" /></button>
          <button type="button" aria-label="Abrir mapa completo" onClick={() => window.open(`https://www.openstreetmap.org/?mlat=${center.lat}&mlon=${center.lng}#map=${zoom}/${center.lat}/${center.lng}`, "_blank", "noopener,noreferrer")} className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"><Maximize2 className="size-4" /></button>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl border border-white/10 bg-[#07101c]/85 px-3 py-2 text-[11px] text-slate-300 backdrop-blur-xl">
        Los puntos corresponden a las empresas encontradas · datos cartográficos © OpenStreetMap
      </div>
    </div>
  );
}
