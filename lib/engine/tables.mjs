// THE ENGINE'S TABLES (core step 1011-2). `tg_facts` — whatever happened, one row each, kept before anything is done: what follows from it (`deeds`)
// stands beside it, so a stop at any moment is finished later from the same words. `tg_events` — the events of the matters: what each is, how long, where,
// whether it stands or moves, what became of it. 🔒 Its HOUR is not here: the calendar alone knows it (Roma 3602), an event holds the id of its entry.
// Declared once, run by both executors (`lib/projects/threads.mjs` ensureTables, `lib/db/index.ts` SCHEMA); written only by `hand.mjs`.
export const ENGINE_TABLES = `
  CREATE TABLE IF NOT EXISTS tg_facts (
    id      TEXT PRIMARY KEY NOT NULL,
    matter  TEXT,
    kind    TEXT NOT NULL,
    data    TEXT NOT NULL DEFAULT '{}',
    at      INTEGER NOT NULL,
    state   TEXT NOT NULL DEFAULT 'new',
    deeds   TEXT,
    answer  TEXT,
    tries   INTEGER NOT NULL DEFAULT 0,
    why     TEXT
  );
  CREATE INDEX IF NOT EXISTS tg_facts_state ON tg_facts (state, at);
  CREATE INDEX IF NOT EXISTS tg_facts_matter ON tg_facts (matter, at);
  CREATE TABLE IF NOT EXISTS tg_events (
    id         TEXT PRIMARY KEY NOT NULL,
    matter     TEXT NOT NULL,
    branch     TEXT,
    lead       INTEGER NOT NULL DEFAULT 0,
    title      TEXT NOT NULL,
    state      TEXT NOT NULL DEFAULT 'open',
    entry      TEXT,
    mode       TEXT,
    words      TEXT,
    what       TEXT,
    minutes    INTEGER,
    wait       INTEGER,
    place      TEXT,
    fixed      INTEGER NOT NULL DEFAULT 0,
    next       TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    ended_at   INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_events_matter ON tg_events (matter, state);
  CREATE INDEX IF NOT EXISTS tg_events_entry ON tg_events (entry);
`
