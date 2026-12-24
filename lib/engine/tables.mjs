// THE ENGINE'S TABLES (core step 1011-2). `tg_facts` — whatever happened, one row each, kept before anything is done: what follows from it (`deeds`)
// stands beside it, so a stop at any moment is finished later from the same words. `tg_events` — the events of the matters: what each is, how long, where,
// whether it stands or moves, what became of it. 🔒 Its HOUR is not here: the calendar alone knows it (Roma 3602), an event holds the id of its entry.
// Core step 1011-3: a fact that must be thought over stands with `deeds` NULL — `thought` keeps what the model said (paid once), `lease` — who thinks now, `held` — until when it waits.
// `tg_questions` — what the person is asked about a matter, one open at a time; its hour is the matter's check that carries `ask` (`loop.mjs`).
// Core step 1011-6: `live` — asked while the person talks in their chat: a message of its own with its own buttons; `tidy` — answered, that message says so already.
// Core step 1011-4: `tg_actions` — what is done in an event and by which instrument; `allowed` — the hash of the text the person said yes to, `round` — a job of its own each time it is
// begun anew, `look_at` — when its tool is asked again. `tg_people` and `tg_addresses` — whom we write to and by what they answered.
// Core step 1011-5: `tg_forks` — where a matter goes several ways: the event that asked (`event`), the branch it stands in, how it ends, what was chosen (a branch, `all`). `tg_sides` — what
// a branch of the talk is for the matter: whose it is, what they offer, `wrote` — they wrote to us, `told` — what they know from us (yes, no), `visit` — the event that fulfils it.
// 🔒 Whether a branch is open or closed is NOT here: the talk alone knows it (`chat_branches`).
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
    live       INTEGER NOT NULL DEFAULT 0,
    tidy       INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    done_at    INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_questions_matter ON tg_questions (matter, state);
  CREATE INDEX IF NOT EXISTS tg_questions_state ON tg_questions (state, shown, show_at);
  CREATE TABLE IF NOT EXISTS tg_actions (
    id         TEXT PRIMARY KEY NOT NULL,
    matter     TEXT NOT NULL,
    branch     TEXT,
    event      TEXT,
    goal       TEXT NOT NULL,
    tool       TEXT NOT NULL,
    input      TEXT NOT NULL DEFAULT '{}',
    gives      TEXT NOT NULL DEFAULT 'none',
    state      TEXT NOT NULL DEFAULT 'ready',
    allowed    TEXT,
    round      INTEGER NOT NULL DEFAULT 0,
    fails      INTEGER NOT NULL DEFAULT 0,
    look_at    INTEGER,
    until      INTEGER,
    result     TEXT,
    why        TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    ended_at   INTEGER
  );
  CREATE INDEX IF NOT EXISTS tg_actions_matter ON tg_actions (matter, state);
  CREATE INDEX IF NOT EXISTS tg_actions_state ON tg_actions (state, look_at);
  CREATE TABLE IF NOT EXISTS tg_people (
    id         TEXT PRIMARY KEY NOT NULL,
    name       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tg_addresses (
    id         TEXT PRIMARY KEY NOT NULL,
    person     TEXT NOT NULL,
    instrument TEXT NOT NULL,
    address    TEXT NOT NULL,
    source     TEXT NOT NULL,
    heard_at   INTEGER,
    wrote_at   INTEGER,
    chosen_at  INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_addresses_person ON tg_addresses (person);
  CREATE TABLE IF NOT EXISTS tg_forks (
    id         TEXT PRIMARY KEY NOT NULL,
    matter     TEXT NOT NULL,
    branch     TEXT,
    event      TEXT,
    action     TEXT,
    goal       TEXT NOT NULL,
    finish     TEXT NOT NULL DEFAULT 'one',
    state      TEXT NOT NULL DEFAULT 'open',
    chosen     TEXT,
    why        TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_forks_matter ON tg_forks (matter, state);
  CREATE TABLE IF NOT EXISTS tg_sides (
    id         TEXT PRIMARY KEY NOT NULL,
    matter     TEXT NOT NULL,
    fork       TEXT NOT NULL,
    address    TEXT,
    party      TEXT,
    offer      TEXT,
    wrote      INTEGER NOT NULL DEFAULT 0,
    refused    INTEGER NOT NULL DEFAULT 0,
    told       TEXT,
    visit      TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tg_sides_matter ON tg_sides (matter, fork);
`
