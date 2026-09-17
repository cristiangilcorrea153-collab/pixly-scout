import { env } from "cloudflare:workers";

export type Activity = { at: string; type: string; detail: string };
export type SavedProspect = Record<string, unknown> & {
  placeId: string;
  updatedAt?: string;
  history?: Activity[];
};

type StoredValue = {
  kind: "prospect" | "cache";
  value: unknown;
  updatedAt: number;
};

function db() {
  return env.DB;
}

async function getValue<T>(key: string) {
  const row = await db().prepare("SELECT value FROM scout_store WHERE key = ?1").bind(key).first<{ value: string }>();
  if (!row) return null;
  try { return JSON.parse(row.value) as T; }
  catch (error) {
    console.error("Pixly Scout: invalid D1 value", key, error);
    return null;
  }
}

async function setValue(key: string, value: StoredValue) {
  await db().prepare(
    "INSERT INTO scout_store (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
  ).bind(key, JSON.stringify(value), value.updatedAt).run();
}

export async function listProspects() {
  const { results } = await db().prepare(
    "SELECT value FROM scout_store WHERE key LIKE 'prospect:%' ORDER BY updated_at DESC",
  ).all<{ value: string }>();

  const rows = results.map((row) => {
    try {
      const stored = JSON.parse(row.value) as StoredValue;
      return stored.value as SavedProspect;
    } catch (error) {
      console.error("Pixly Scout: corrupted prospect row skipped", error);
      return null;
    }
  });

  return rows.filter(Boolean) as SavedProspect[];
}

export async function getProspect(id: string) {
  const stored = await getValue<StoredValue>(`prospect:${id}`);
  return (stored?.value as SavedProspect | undefined) ?? null;
}

export async function saveProspect(prospect: SavedProspect, activity?: Activity) {
  const previous = await getProspect(prospect.placeId);
  const history = [...(previous?.history || []), ...(activity ? [activity] : [])].slice(-100);
  const next = { ...previous, ...prospect, history, updatedAt: new Date().toISOString() };
  await setValue(`prospect:${prospect.placeId}`, { kind: "prospect", value: next, updatedAt: Date.now() });
  return next;
}

export async function deleteProspect(id: string) {
  await db().prepare("DELETE FROM scout_store WHERE key = ?1").bind(`prospect:${id}`).run();
}

export async function getCache<T>(key: string) {
  const stored = await getValue<StoredValue>(`cache:${key}`);
  const value = stored?.value as { expiresAt: number; data: T } | undefined;
  if (!value || value.expiresAt <= Date.now()) {
    if (stored) await db().prepare("DELETE FROM scout_store WHERE key = ?1").bind(`cache:${key}`).run();
    return null;
  }
  return value.data;
}

export async function setCache<T>(key: string, data: T, ttlMs = 1000 * 60 * 60 * 24) {
  await setValue(`cache:${key}`, {
    kind: "cache",
    value: { expiresAt: Date.now() + ttlMs, data },
    updatedAt: Date.now(),
  });
}
