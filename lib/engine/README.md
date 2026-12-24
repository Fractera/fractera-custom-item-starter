# lib/engine — what happens to a matter, kept by one hand

A matter holds events, an event takes time (the words — `development-docs/glossary.md`). Whatever changes them — a press, a word of the person told by
the agent's command, a minute of the clock — is a FACT told to one hand (core step 1011-2).

## Files

- `tables.mjs` — `tg_facts` and `tg_events`, declared once (the server's SCHEMA and `ensureTables` run them).
- `lock.mjs` — the element's one hand: the server and the command are different processes, whoever writes holds `data/.engine.lock` meanwhile.
- `hand.mjs` — `tell(sql, dir, fact, decide)`: decide on what is there now → keep the fact with all its deeds by one insert → do them; `finishOwed` — what
  a stop left; `editCalendar(dir, change)` — an entry of no matter.
- `events.mjs` — what an event is: `lead` (the one that leads its matter), `endEvent`, `nearestOf` (counted, never kept), `takeIn` (what an older hand wrote).
- `moves.mjs` — the command's verbs. The person's presses live by their screens: `lib/projects/next.mjs`, `lib/projects/reminder-done.mjs`, `lib/day/`.

## A new move

```js
import { inMatter, lead } from '@/lib/engine/events.mjs'
await inMatter(sql, dir, { kind: 'move', matter: id }, async (h, file) => {
  // read through `h`, change `h.plan` freely, say the rest by h.event / h.eventIs / h.record / h.matterIs — a throw keeps nothing
})
```

- Something that may come twice (a press, a minute) gives its fact an `id` that grows out of it: the second time nothing is done, `again: true`.
- Nothing slow inside: no model, no map, no message — the whole element waits for the hand. Send first or after, never within.
- Every deed is a whole row or a value already counted, so doing it twice changes nothing.
- The hour lives on the calendar alone; an event holds the id of its entry. `tg_nodes.next_step` / `next_entry` and the planned rows of `tg_thread_events` are a
  copy for the version before, written here only.
- `npm run check:one-hand` refuses a second writer; `npm run test:engine` turns the power off at every write.
