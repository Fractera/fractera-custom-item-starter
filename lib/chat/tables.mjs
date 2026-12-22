// THE CHAT TABLES — every conversation of this element as a chat of the AI SDK's model (node step 968-A2; the law of both
// instructions, the owner of the node 2026-12-14, Telegram 1096: «изначально … зафиксируем требования работать именно в таком формате»).
// chat → messages → parts: a chat is a matter (its id = the matter's `tg_nodes.id`) or `general`; a message is one `UIMessage` of
// `ai`, its `parts` kept as JSON exactly as the AI SDK gives them (Vercel Chat's `Message_v2`, plus our columns); the file index lists
// the file parts that live in «Хранилище», so a deleted message takes its files with it.
// 🔒 Declared HERE, once, and run by two executors — the server's schema (`lib/db/index.ts` puts this text into its SCHEMA) and a
// script's executor (`ensureChatTables`), which may write before the server ever opened the database. `lib/chat/store.mjs` is the only
// writer; `check:chat-store` refuses a second writer, a second declaration and the loss of a column it pins (its SHAPE).
// 🔒 No `last_at` column: a chat's last moment is MAX(at) of its messages, read through the page index — a stored copy would be a
// second truth that drifts the day one write of the two fails (the data door runs one statement per call, no transaction).
// 🔒 `(tg_chat, tg_msg)` is UNIQUE: Telegram delivers a message again when an answer is late, and one message is never kept twice.
// 🔒 The page index is `(chat_id, at, id)`: the cursor is the pair, because ten messages may share one `at` (a time-only cursor skips
// them — T-A2b).
// 968-D1 (Roma 1121, 1149, 1151): a branch lives IN the chat — a `data-branch` part of the message that opened it, every close or reopen a
// `data-branch-state` part of a message of its own. `chat_branches` is their INDEX: written only by the store right after such a message,
// rebuilt whole by `reindexChat` — it has no truth of its own (a half write is repaired, never trusted).
export const CHAT_TABLES = `
  CREATE TABLE IF NOT EXISTS chat_chats (
    id          TEXT PRIMARY KEY,
    title       TEXT,
    created_at  INTEGER NOT NULL,
    session_id  TEXT,
    tg_thread   INTEGER
  );
  CREATE TABLE IF NOT EXISTS chat_messages (
    id        TEXT PRIMARY KEY,
    chat_id   TEXT NOT NULL,
    branch    TEXT,
    role      TEXT NOT NULL,
    at        INTEGER NOT NULL,
    via       TEXT NOT NULL,
    author    TEXT NOT NULL,
    tg_chat   INTEGER,
    tg_msg    INTEGER,
    reply_to  TEXT,
    parts     TEXT NOT NULL,
    text      TEXT NOT NULL DEFAULT '',
    metadata  TEXT
  );
  CREATE UNIQUE INDEX IF NOT EXISTS chat_messages_tg ON chat_messages (tg_chat, tg_msg);
  CREATE INDEX IF NOT EXISTS chat_messages_page ON chat_messages (chat_id, at, id);
  CREATE INDEX IF NOT EXISTS chat_messages_branch ON chat_messages (chat_id, branch, at, id);
  CREATE INDEX IF NOT EXISTS chat_messages_author ON chat_messages (author);
  CREATE TABLE IF NOT EXISTS chat_files (
    message_id  TEXT NOT NULL,
    idx         INTEGER NOT NULL,
    storage_id  TEXT NOT NULL,
    media_type  TEXT,
    filename    TEXT,
    PRIMARY KEY (message_id, idx)
  );
  CREATE INDEX IF NOT EXISTS chat_files_storage ON chat_files (storage_id);
  CREATE TABLE IF NOT EXISTS chat_branches (
    id          TEXT PRIMARY KEY,
    chat_id     TEXT NOT NULL,
    parent      TEXT,
    title       TEXT NOT NULL,
    parties     TEXT NOT NULL DEFAULT '[]',
    message_id  TEXT NOT NULL,
    at          INTEGER NOT NULL,
    state       TEXT NOT NULL DEFAULT 'open',
    state_at    INTEGER NOT NULL,
    reason      TEXT
  );
  CREATE INDEX IF NOT EXISTS chat_branches_level ON chat_branches (chat_id, parent);
`

const ready = new WeakSet()

/** Creates the chat tables through an executor `sql(text, params) → rows`, once per executor. A script's executor and the data element take
 *  the whole text at once; a door over the element's own local file prepares ONE statement (better-sqlite3) and refused it whole — every
 *  answer that went through here failed on an element without the data element (core step 993-11-4, seen on the bench): they go one by one. */
export async function ensureChatTables(sql) {
  if (ready.has(sql)) return
  try {
    await sql(CHAT_TABLES.trim(), [])
  } catch (e) {
    if (!/more than one statement/i.test(String(e?.message ?? e))) throw e
    for (const one of CHAT_TABLES.split(';').map((q) => q.trim()).filter(Boolean)) await sql(one, [])
  }
  ready.add(sql)
}
