"use client";

import { useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ScoutMap } from "@/components/scout-map";

type Prospect = {
  placeId: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  rating?: number;
  score?: number;
};

export function ScoutMapEnhancer() {
  useEffect(() => {
    const state = ((window as any).__pixlyScoutMapState ||= {
      prospects: [] as Prospect[],
      selectedPlaceId: null as string | null,
    });
    const roots = new Map<Element, Root>();
    const originalFetch = window.fetch.bind(window);
    let scheduled = false;

    const render = () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        const host = document.querySelector(".map-grid") as HTMLElement | null;
        if (!host) return;
        let mount = host.querySelector("[data-pixly-scout-real-map]") as HTMLElement | null;
        if (!mount) {
          mount = document.createElement("div");
          mount.setAttribute("data-pixly-scout-real-map", "true");
          mount.className = "absolute inset-0 z-20";
          host.appendChild(mount);
        }
        const root = roots.get(mount) || createRoot(mount);
        roots.set(mount, root);
        root.render(
          <ScoutMap
            prospects={state.prospects}
            selectedPlaceId={state.selectedPlaceId}
            onSelect={(id) => {
              state.selectedPlaceId = id;
              window.dispatchEvent(new CustomEvent("pixly-scout-map-select", { detail: id }));
            }}
          />,
        );
      });
    };

    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      try {
        const requestUrl =
          typeof args[0] === "string"
            ? args[0]
            : args[0] instanceof Request
              ? args[0].url
              : String(args[0]);
        if (requestUrl.includes("/api/search") || requestUrl.includes("/api/prospects")) {
          response
            .clone()
            .json()
            .then((data: any) => {
              const prospects = data?.prospects;
              if (Array.isArray(prospects)) {
                state.prospects = prospects;
                state.selectedPlaceId = prospects[0]?.placeId ?? null;
                render();
              }
            })
            .catch(() => {});
        }
      } catch {}
      return response;
    };

    const observer = new MutationObserver(render);
    observer.observe(document.body, { childList: true, subtree: true });
    render();

    return () => {
      observer.disconnect();
      window.fetch = originalFetch;
      roots.forEach((root) => root.unmount());
      roots.clear();
    };
  }, []);

  return null;
}
