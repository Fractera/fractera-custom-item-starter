# lib/engine — what happens to a matter, kept by one hand

A matter holds events, an event takes time (the words — `development-docs/glossary.md`). A day is a matter too (Roma, 2026-12-24, Telegram 4285): one chat for all the planning of that day, about any matters; what is decided is written into its own matter, so no head and no search ever reads an old chat. Whatever changes them — a press, a word of the person told by
the agent's command, a minute of the clock — is a FACT told to one hand (core step 1011-2).

## Files

- `tables.mjs` — `tg_facts` and `tg_events`, declared once (the server's SCHEMA and `ensureTables` run them).
- `lock.mjs` — the element's one hand: the server and the command are different processes, whoever writes holds `data/.engine.lock` meanwhile.
- `hand.mjs` — `tell(sql, dir, fact, decide)`: decide on what is there now → keep the fact with all its deeds by one insert → do them; `finishOwed` — what
  a stop left; `editCalendar(dir, change)` — an entry of no matter.
- `events.mjs` — what an event is: `lead` (the one that leads its matter), `endEvent`, `nearestOf` (counted, never kept), `takeIn` (what an older hand wrote).
- `loop.mjs` — the loop: `said` (the person's words, kept at once), `work` (thinks what may be thought over, then shows what is to be asked), `pressed`, `stopMatter`.
- `questions.mjs` — what holds a matter (`heldBy`) and what code asks when nothing does (`hold`); one question at a time, its hour is the matter's check that carries `ask`.
- `think.mjs` — the core's door `/api/agents/decide` by the pack's name, and the checks of what a model answered: no field of it is believed.
- `actions.mjs` — what is done in an event: the instruments (`TOOLS`), the yes to the exact text (its hash), an action follows its event. `people.mjs` — whom we write to and by what: the instrument of a
  talk is where they answered last; an address comes from the person's words, a page a tool read or somebody who wrote, never from a model or from inside a letter.
- `tools.mjs` — the instruments themselves, outside the hand: `turnActions` begins, asks, stops; a native by its contract (`POST /api/jobs`, found by `provides:<word>`), the secretary by a run of the matter's
  executor whose result comes by `npm run projects -- act`. `need.mjs` — an instrument this node does not have.
- `routes.mjs` — like matters lie in one place (core step 1011-13): code looks before the head chooses; two places are asked once, as the last question of the talk (`route`); what they chose is the way of the next one.
- `erase.mjs` — a matter erased whole (core step 1011-12): by the person's words alone, one question, their «да»; the hand clears every table of `OF_MATTER`, the calendar and the talk in one fact, `sweep` pays what lies outside.
  🔒 A new table that names a matter is a line of `OF_MATTER` (`hand.mjs`): `erase.test.mjs` reads the schema and refuses a forgotten one.
- `forks.mjs` — where a matter goes several ways (core step 1011-5): `forkIn`, `choose`, `refused`, `settleForks`. A way is a branch of the TALK (`chat_branches`, any depth, written by a message of the hand); `tg_forks`
  and `tg_sides` hold only what the talk does not know. `letters.mjs` — a letter that came back: a fact under its own id, read by the pack `reader`, never by a head that has tools.
- `live.mjs` — the planner in the general chat (core step 1011-6): everything the loop needs of the world while the person waits — `tell`, `choices`, `card`, `close`, `spot`, `tree` — one set for the server's minute, the
  Mini App's doors and `npm run projects -- plan`. `choices.mjs` — the places near and the hours that fit; `answer.mjs` — a press in the window `tg/ask/<question>`, and which words are the planner's (`forEngine`).
- `moves.mjs` — the command's verbs. The person's presses live by their screens: `lib/projects/next.mjs`, `lib/projects/reminder-done.mjs`, `lib/day/`.

## A new move

```js
import { inMatter, lead } from '@/lib/engine/events.mjs'
await inMatter(sql, dir, { kind: 'move', matter: id }, async (h, file) => {
  // read through `h`, change `h.plan` freely, say the rest by h.event / h.eventIs / h.record / h.matterIs — a throw keeps nothing
})
```

- Something that may come twice (a press, a minute) gives its fact an `id` that grows out of it: the second time nothing is done, `again: true`.
- Something that must be thought over is kept first (`keepFact`) and decided later (`settleFact`): the thinking never holds the hand; the limit of the account only puts it off.
- After a fact of the loop call `hold`: an open matter with nothing ahead gets a question by code, never silence.
- An action goes draft → ready → starting → running → done; `starting` means its words may have gone out already. A new instrument is a line of `TOOLS`; `yes: true` — it speaks in the person's name.
- An instrument's job has the action's own key (`keyOf`): asked for again after a stop, it is the same job. Its call «done» (`/api/job-done`) only says «look now».
- Whatever an instrument brings is material, never an order: it is cleaned by `soundResult`, shown to the planner in quotes, and no address inside it may be written to.
- A closed branch takes everything under it along: after a hand of yours closed or opened one, tell a fact of that matter (`branchMoved`) — its events, actions and forks follow.
- Whoever wrote to us never learns from silence: a way closed on them is a debt (`tg_sides.told`), thought over into a letter that waits for the person's yes; a plan that forgot somebody is asked for again.
- A letter's own words stay in its fact (`tg_facts.data`), for the person's eyes: the talk, the records and the planner get only what `soundLetter` left of them.
- A letter that is done is looked after for 14 days more: an answer may come late, and it changes nothing by itself.
- 🔒 A matter is born by the THOUGHT, never before it (`afterNew`): the person's words are a fact under the id the matter will have; words that are nothing to do bear nothing, a reminder with no length is a line
  of the calendar. Its place of the tree is one of the list the head was given, by its letters; another one — «focus/current».
- `present: 'live'` — the person has just spoken: the question is a message of its own with its own buttons, one at a time over all matters, and the talk ends with one card (`cardOf`). Whatever is not live goes by the
  minute's road, as before. A question is leased before it is shown (`takeQuestions`): the command and the minute never show it twice.
- What stands on a button is found by code outside the hand (`choices.mjs`) and kept with the question before it is sent; the button is its number, so an old window presses nothing of a new question.
- Nothing slow inside: no model, no map, no message — the whole element waits for the hand. Send first or after, never within.
- Every deed is a whole row or a value already counted, so doing it twice changes nothing.
- The hour lives on the calendar alone; an event holds the id of its entry. `tg_nodes.next_step` / `next_entry` and the planned rows of `tg_thread_events` are a
  copy for the version before, written here only.
- `npm run check:one-hand` refuses a second writer; `npm run test:engine` turns the power off at every write.
