# lib/day — the person's day: gathered, asked of the node's map, kept true

No model anywhere here, no timer of its own, no second store: the calendar (`data/cron.json`, `lib/cron/pen.mjs`) is the one truth of time, the matters
stay in their tables, the roads and what goes together are the engine's (Geochron, found by `provides:areas`, `lib/maps/engine.mjs`).

| File | What it does |
|---|---|
| `day.mjs` | a day's matters by their minute, with place, minutes, kind and whether they are done — one reader for «План», «Дела», «Карта дня» and the home |
| `ways.mjs` · `shown.mjs` · `thread.mjs` | its roads as the screens draw them; the day in the minutes of its person's wall |
| `kinds.mjs` | the kinds of activity, their usual minutes, whose hour is agreed with others — copied from the engine's door `kinds`; `waitOf` — how many of a matter's minutes are only a queue |
| `shapes.mjs` | a day as the engine is told of it: numbers, points, hours, kinds; a matter with a queue goes out as two at one place, the waiting and the thing itself |
| `fit.mjs` | one matter against its day: does the person make it, what stands against it, when to leave, the nearest hours that fit |
| `fit-words.mjs` | the words of it, by code: the road stands beside the time there is for it, so anybody checks them |
| `say.mjs` · `send.mjs` | the road from «set to this hour» to what the person hears: a line under the matter's answer, or a question of its own |
| `offer.mjs` · `offer-words.mjs` | the day made lighter: one trip for three, a thing beside a queue, a road or a wait, calls in a row — what the engine proposes, as rows and words |
| `plan.mjs` | that proposal kept (one open for a day, known by what it moves), accepted in one go, taken back, refused for good |
| `asks.mjs` · `answer.mjs` · `move.mjs` | the question's life (`tg_day_asks`: new → asked → taken · left · gone), the press and its way back, several matters moved together or none |
| `leave.mjs` · `keep.mjs` | the minute to set off on the calendar's entry, and today counted again once the calendar changed |

**Who sets an hour asks by itself:** `npm run projects -- add | next | event … --at`, a time the router or the ears heard, «Другое время» and a place marked
later in the Mini App. The hour is set first, as the person said it — no matter is lost to a silent engine — then asked.

**A proposal comes** after an hour that fits was set — one line of the chat with one button — and stands on «Карта дня» above the map while the day is open. A
matter with a day and no hour is laid first; a doctor's hour is asked for instead, by code. **A long gap is spent at home** (`rest`): the road there and out
again stand in the day, and the reminder to set off counts from home.

**What leaves this element:** points, hours, kinds, how the person goes. Never a title, the name of a place, an id or whose day it is.

**What it never does:** move a matter without a press — or half of what a press named; offer again what was refused; repeat a question about the same hour; advise a minute that is over; judge a matter with no kind; promise
anything when the engine did not answer.

The window of the question — `tg/day/<id>` (`?to=<unix>` takes that hour, `?keep=1` leaves it and they set off earlier), its door — `tg/api/day-ask`.
Tests — `npm run test:day`; they run in three time zones in every build.
