# A matter's drawn cover (node step 971-4)

Roma, the owner of Fractera, 2026-12-15 (Telegram 1322): «Генерировать картинку, схематическую использовать для обложки и снипета, чтобы
создавать узнаваемую карточку. Пусть это происходит в момент создания дела.» 1335: «фиксируем для проекта» (the drawn style). 1340, 1344:
the model by the weekly remainder of the subscription — more than 50 % left Opus, 20–50 % Sonnet, below 20 % Haiku.

## What happens

1. The first answer about a matter goes as its card (`npm run projects -- reply … --open <file id>`, `lib/projects/README.md`) with the
   matter's title alone in the snippet.
2. The same command asks the core for the matter's **cover run** (`coverStep`, `step.mjs`): `why: 'cover'` at the
   core's door `/api/agents/matter` (`lib/matters/dispatch.mjs`). The core starts this element's own agent with NO conversation
   (`--no-session-persistence`: it never resumes nor writes the matter's talk, the face never sees it) and picks the model by the
   weekly remainder of the Claude account this element runs on, on medium effort.
3. The run reads `brief`, this folder's `rule.md` and its three `examples/`, writes the SVG into its data folder and calls
   `npm run projects -- cover <file id> --svg <file>`: the code is checked (`svgRefusal` — a drawing only), rendered to a PNG 480×630 —
   the right 40 % of the snippet — kept in the element's storage and in `tg_node_covers`; the matter's last card in Telegram is edited
   to show it (`editMessageMedia`, the caption sent again). The run opens the printed picture, redraws once if it misses, and ends.
4. Every later card of the matter draws its snippet with the cover (`matterCard` reads it from the storage).

## Rules

- **Never SVG out of the element**: the storage keeps the PNG only; the SVG stays in the element's data folder.
- **The person's data**: the open media route refuses a cover's id (`isCoverMedia`); the card, the snippet and the Mini App's locked
  doors show it.
- **At every next step the picture is checked, and drawn when it is not there** (972-7; Roma, 2026-12-15, Telegram 1512: «карточки должны
  на любом следующем шаге проверить существуют или нет картинки а потом отрисовать»): an answer's card, the press «Сделать публичным».
  Drawn → nothing; its run works or waits right now (the core says, `coverBusy`) → nothing; otherwise → the run. So a run the Claude
  limit refused is made up at the next step. Never in a batch, never by a clock. ✗ Before 972-7 — once an hour: two of his matters
  stayed without a picture after the limit came back.
- **A link's picture follows its drawing**: `snippet.png?v=` carries the newer of the two stamps — the words or the cover — and a cover
  kept for a matter with a public artifact draws its page anew (`refreshSite`).
- **The cover of an article is the same drawing two to one** (975, `wide.mjs`): the wall and the floor reach the edges by the standard, so the
  first and the last column are drawn out to both sides — 1260×630, no seam, no model. The public page takes it from `artifacts/<id>/cover.png`,
  the owner's screens from the Mini App's locked door with `&wide=1`.
- An older core without the cover run refuses `why: 'cover'` — the card goes on with its title alone.

## Files

| File | What |
|---|---|
| `rule.md` | the standard: the room, one subject, one detail, the palette, no words — read by the run |
| `examples/*.svg` | three covers by the standard's author, matched by the run's hand |
| `draw.mjs` | `svgRefusal`, `coverPng` |
| `task.mjs` | `coverTask` — the run's task, words only |
| `step.mjs` | `coverStep` — the check at every next step |
| `../projects/covers.mjs` | `tg_node_covers`'s only writer: `matterCover`, `needsCover`, `askCover`, `keepCover`, `isCoverMedia` |

Proof: `node lib/projects/covers.test.mjs` (in the prebuild) — the trigger's negatives, the refused code, the kept row, the edited card.

**Not in it:** redrawing on request; covers of the site's ordinary pages.
