CREATE TABLE IF NOT EXISTS scout_store (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scout_store_updated_at ON scout_store(updated_at DESC);
