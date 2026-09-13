import { getStore } from "@netlify/blobs";

export type Activity = { at: string; type: string; detail: string };
export type SavedProspect = Record<string, unknown> & {
  placeId: string;
  updatedAt?: string;
  history?: Activity[];
};

const store = () => getStore({ name: "pixly-scout-data", consistency: "strong" });

export async function listProspects() {
  const entries = await store().list({ prefix: "prospect:" });
  const rows = await Promise.all(entries.blobs.map((blob) => store().get(blob.key, { type: "json" }) as Promise<SavedProspect | null>));
  return rows.filter(Boolean).sort((a, b) => String(b?.updatedAt || "").localeCompare(String(a?.updatedAt || "")));
}

export async function getProspect(id: string) {
  return store().get(`prospect:${id}`, { type: "json" }) as Promise<SavedProspect | null>;
}

export async function saveProspect(prospect: SavedProspect, activity?: Activity) {
  const previous = await getProspect(prospect.placeId);
  const history = [...(previous?.history || []), ...(activity ? [activity] : [])].slice(-100);
  const next = { ...previous, ...prospect, history, updatedAt: new Date().toISOString() };
  await store().setJSON(`prospect:${prospect.placeId}`, next);
  return next;
}

export async function deleteProspect(id: string) { await store().delete(`prospect:${id}`); }

export async function getCache<T>(key: string) {
  const value = await store().get(`cache:${key}`, { type: "json" }) as { expiresAt: number; data: T } | null;
  return value && value.expiresAt > Date.now() ? value.data : null;
}

export async function setCache<T>(key: string, data: T, ttlMs = 1000 * 60 * 60 * 24) {
  await store().setJSON(`cache:${key}`, { expiresAt: Date.now() + ttlMs, data });
}
