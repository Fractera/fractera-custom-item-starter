# lib/chat — every conversation of this element, as a chat of the AI SDK's model

The law of both instructions (node step 968; the owner of the node, 2026-12-14, Telegram 1096): talk this element keeps, reads or
shows — Telegram words, a chat of its Mini App, a feed, a matter's history — is **chat → messages → parts** (`UIMessage` of `ai`) in
its own database, and `store.mjs` is its only door. `npm run check:chat-store` (in prebuild) refuses a second writer of the chat
tables, a second declaration, a new table named for talk and a lost column of the format.

## Files

- `tables.mjs` — `CHAT_TABLES` (put into the server's SCHEMA by `lib/db/index.ts`) and `ensureChatTables(sql)` for a script.
- `store.mjs` — the door. Every function takes the executor `sql(text, params) → rows`: the server's or a script's
  (`lib/projects/store.mjs` → `sqlFor(root)`); one statement per call (the data door has no transaction).
- `small-card.mjs` — what is dealt with stands small (core step 1016; the owner of the node, 2026-12-26, Telegram 4778, 4779): the one maker of the thin card for every feed. `settleChat(sql, chat, { at, did, to? })` keeps the
  deed — `metadata.settled` on a question (its keys go, its words stay), `metadata.cardSettled` on the matter's card in the bot's chat (`owedSmall`, `markSmall`) — and is called by the engine's hand alone, with the
  fact that closed the matter or gave it another hour; the words are made at every reading. `one-keyboard.mjs` — one live set of keys in a talk; a card before it becomes the thin one (`past`).
- `store.test.mjs` — the samples (`npm run test:chat`, in prebuild). `store.bench.mjs` — the measurement (`npm run bench:chat`, by hand).

## Use

```js
import { saveMessage, loadChat, storageUrl } from '@/lib/chat/store.mjs'
// a matter's chat id is the matter's id (tg_nodes.id); talk with no matter goes to 'general'
await saveMessage(sql, matterId, {
  role: 'user',
  parts: [{ type: 'text', text: 'фото шкафа' }, { type: 'file', mediaType: 'image/jpeg', url: storageUrl(storageId) }],
  metadata: { via: 'telegram', author: `person:${telegramUserId}`, tg: { chat, msg }, at: date * 1000 },
}) // → { id, chatId, stored } — stored: false is a Telegram message kept before (drop a file uploaded again)
const { messages, before, after } = await loadChat(sql, matterId, { around: messageId, limit: 10 })
```

- `metadata`: `at` (ms, default now) · `via` — telegram, miniapp, terminal, clock, node, import · `author` — `person:<id>`, `agent`
  (the agent your person talks to), `executor` (a matter's own session), `clock`, `node`, `party:<name>` (an outside person an agent
  relays) · `branch` (the id of a branch's event in the matter) · `tg: { chat, msg }` · `replyTo` · `sender` (989-3: who spoke an
  assistant's message — `hq`, `secretary`, `builder`, `reminder`, `node`, `matter:<id>`; anything else is dropped, and `senderOf()` reads
  a message without it as `hq`; `npm run chat -- save … --sender <it>`) · `ask` (993-15: the id of the question a message puts to the
  person — its answer rewrites that message, `messagesOfAsk`; the ones of a chat still holding keys — `openAsksOf`) · anything else is kept as it is.
- Data parts of ours — a closed list, each checked by its schema (`DATA_SCHEMAS`): `data-origin`, `data-branch`, `data-branch-state` and
  `data-buttons` (993-11-1: `{ rows: [[{ label ≤ 60, href }]] }`, at most 8 × 8, `href` an OWN path — never a scheme or `//`): the
  keyboard a Telegram message carried, kept beside its words (`keepReply … rows`); the matter's chat draws it under the bubble (the chat
  tool 1.4.0). `replaceParts(sql, id, parts)` rewrites a message WHOLE — an answered question keeps its outcome and loses its keys; a
  message that holds branches is never rewritten.
- A file lives in «Хранилище»; its part holds `storage:<id>` (`storageUrl`). The browser gets it only through the element's door with
  an access check (`fileAt(sql, messageId, idx)` gives the storage id and the chat) — the open media route serves anyone with the id.
- `loadChat(sql, chat, { before | after | around: messageId, branch, limit })` pages by the pair (at, id), oldest first; `branch` —
  an id, or `null` for the trunk.
- `saveChat` (title, the executor's `sessionId`, `tgThread`), `getChat` / `listChats` (`last_at` = the newest message),
  `chatOfTelegram(chat, msg)`, `moveMessages(ids, toChat)`, `reindexFiles(messageId)`.
- Deletion takes what belongs only to what is deleted: `deleteMessage`, `deleteChat`, `deleteByAuthor` — each with
  `{ dropFile(storageId) }`, called BEFORE the rows go, so a failure leaves rows to retry and never a file behind.

## The command and the doors (968-A3)

- `npm run chat -- save --chat <id> --via telegram --author person:<id> --tg <chat>:<msg> --text "…" --file <path>` — the writer the
  node's hooks call (a Telegram message kept before answers `stored: false` and uploads nothing); `load`, `of-telegram` — the head of
  `scripts/chat.mjs`. Proven over a fake data element by `scripts/chat.test.mjs`.
- `GET /api/chat?chat=<id>&around=<message>&limit=10` (or `tg_chat` + `tg_msg`) and `GET /api/chat/file?message=<id>&idx=<n>` — the
  core's Pult, by this element's own key only (`nodeOnly`): a neighbour's pair key never opens a person's talk.
- `GET|POST /<lang>/tg/api/chat?chat=<id>` and `GET /<lang>/tg/api/chat/file?…` — the Mini App's matter chat, its admin only; a POST
  keeps `{ text, branch?, replyTo? }` as the session's person, via `miniapp`.
- The open media route (`/api/media/<id>/file`) refuses a chat's file: an id is not a permission (912-7).
- `lib/chat/doors.mjs` holds what the doors answer, tested without Next by `doors.test.mjs`; `lib/chat/server.ts` — the server's executor
  and the file response.

## Cost and proof (968-A2, 2026-12-14)

No build cost: plain modules, no page, nothing cached. Measured on a database file (`bench:chat`): a page of a chat holding 100 000
messages beside a neighbour of 100 000 — p95 0.23–0.42 ms (latest, before, after, around, the trunk), through the index
`chat_messages_page`; 8 writers × 100 messages at once — 800 rows, each writer's order kept, 0.33 ms a message with the AI SDK's check.
Reading the node's diary for the same feed took 165–175 ms. Through the data element each statement adds its loopback call.

## Source

The shape is Vercel Chat's (github.com/vercel/chatbot, Apache-2.0): `Message_v2` — parts as JSON beside the message row — save, get
and delete by chat, the `limit + 1 → more` page. No file of it is copied: its Postgres, Drizzle and Blob do not fit this element's
database; the store is written for SQLite and the data door. Ours: the (at, id) cursor (its time-only cursor skips messages that
share a moment — T-A2b shows it), the Telegram key, the file index and the closed list of authors.
