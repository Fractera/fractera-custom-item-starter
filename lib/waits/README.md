# lib/waits — what waits for the person (core step 1015, the agreed screens 1–3)

The card «Ждут вас» of the Mini App's home and the feed it opens (`/tg/waits`). Nothing is kept here: a matter's question lives in the engine's tables, a
letter in the element that gives `mailbox`; decided — it is gone from both, and the row with it.

`open.mjs` — the questions about the matters that were shown and not answered, and where each one stands; `face.ts` — pure: the numbers, the one sentence of
the card, the rows of the feed; `drafts.mjs` — a reply that is ready and waits for «да» stands in place of its letter; `door.client.ts` — the browser side of the door `app/[lang]/(protectedLayer)/tg/api/waits`. Samples: `npm run test:waits`.
