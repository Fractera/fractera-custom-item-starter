# `components/tg` — the Telegram Mini App look, shared (core step 950-3)

The rows and groups of the Mini App's look, used by every branch whose layout carries `data-tg-app` (styles/globals.css gives the
surfaces `--tg-page`, `--tg-card` and the tiles `--tg-tile-*`): the Mini App `app/[lang]/(protectedLayer)/tg/` and the design studio
`app/[lang]/(protectedLayer)/design/`.

| File | What |
|---|---|
| `tg-list.tsx` | `TgGroup` (a quiet head over a card of rows), `TgRow` (a row by an icon's name), `TgRows`, `TgNote`, `TgIcon` |
| `tg-row.tsx` | `TgRowView` — one row with its icon already drawn (browser islands) |
| `tg-plate.tsx` | `TgPlate` — a plate of the home that needs the person: a sign with a number or «!», one sentence, a key of its own or the whole plate as the way (core step 1015) |
| `tg-tone.ts` | the tile colours: a row names its tone, or the icon's name chooses it |
| `tg-bridge.client.tsx` | `TgBridge` — Telegram's side of a branch: ready, expand, theme, header colour, Back (core step 950-4); `tgPost` — any Mini App event |

A row is the act: the whole row opens its screen, with a chevron; a button inside a row is the exception a person asked for by name
(the studio's «Сайт» of a skill, Roma 506). Build cost: none — server components and plain props; no data, no door.

The bridge is mounted ONCE by a branch's layout: the Mini App gives it `under` (its menu's `rows`), the studio gives it `top` — Back
from the studio's own home leads to «Строительство». Where Back leads is the pure `lib/tg-back.mjs` with its test; from a screen a feed
opened (`openedBy`, core step 1015) — to that feed, so what waits is decided one after another.
