// THE ENGINE'S TABLES (core step 1011-2). `tg_facts` — whatever happened, one row each, kept before anything is done: what follows from it (`deeds`)
// stands beside it, so a stop at any moment is finished later from the same words. `tg_events` — the events of the matters: what each is, how long, where,
// whether it stands or moves, what became of it. 🔒 Its HOUR is not here: the calendar alone knows it (Roma 3602), an event holds the id of its entry.
// Core step 1011-3: a fact that must be thought over stands with `deeds` NULL — `thought` keeps what the model said (paid once), `lease` — who thinks now, `held` — until when it waits.
// `tg_questions` — what the person is asked about a matter, one open at a time; its hour is the matter's check that carries `ask` (`loop.mjs`).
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
    why     TEXT,
    thought TEXT,
    lease   INTEGER,
    held    INTEGER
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
    day        TEXT,
    not_before TEXT,
    not_after  TEXT,
    asks       INTEGER NOT NULL DEFAULT 0,
    next       TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    ended_at   INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_events_matter ON tg_events (matter, state);
  CREATE INDEX IF NOT EXISTS tg_events_entry ON tg_events (entry);
  CREATE TABLE IF NOT EXISTS tg_questions (
    id         TEXT PRIMARY KEY NOT NULL,
    matter     TEXT NOT NULL,
    kind       TEXT NOT NULL,
    about      TEXT,
    text       TEXT NOT NULL,
    buttons    TEXT NOT NULL DEFAULT '[]',
    state      TEXT NOT NULL DEFAULT 'open',
    answer     TEXT,
    entry      TEXT,
    show_at    INTEGER NOT NULL,
    shown      INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    done_at    INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_questions_matter ON tg_questions (matter, state);
  CREATE INDEX IF NOT EXISTS tg_questions_state ON tg_questions (state, shown, show_at);
`
