# lib/browser — what two branches say about the node's browser (core step 1012-2)

`face.ts` — pure: the state «Браузер» gives turned into the plate of the Mini App's home and into one exact reason; `door.client.ts` — the browser
side of the door `app/[lang]/(protectedLayer)/browser/api/browser`. Shared by the home of `tg/` and by the branch `browser/`; no data is kept.

Core step 1015 (Roma, Telegram 4868, 4873, 4888). `fresh.client.ts` — the state with a fresh check behind it: an answer older than ten minutes, or of another Claude account, is asked again when a screen opens, never by a clock;
`ago.mjs` — its hour in words; `neighbour.ts` — the doors of «Браузер» that need no press; `moved.mjs` — the bot's messages after a change of the Claude account: the core calls `POST /api/hq {do:'account'}`, one message goes from
«Проверяю» to the answer, «Понятно» takes it away. Its number stands in `browser-said.json` of the data folder until then; nothing is kept in a chat. Tests: `node lib/browser/face.test.mjs`, `node lib/browser/moved.test.mjs`.
