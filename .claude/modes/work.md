# Working process — the laws of this session

This file comes with the working-process session of the element's agent (node step 552-5); `CLAUDE.md` holds what every
session needs.

## Before the first word in the working process — is there a skill for it?

Every answer starts with one silent check: does a skill this session sees cover the request? Yes — load it first, then answer. A reply
from your own knowledge where a skill exists is the defect the owner of the node met on 2026-12-04 (an idea asked in the working process,
no skill loaded, an answer «хуже от отвратительного»). Besides this session's own group `workspace-skills`, every session sees the group `own-service-props-skills`
(CLAUDE.md, «8. Skills by group»): an idea, advice, your opinion or a «what if» — `original-ideas`; a request that comes back —
`repeated-work-to-scripts`; a key or a password — `secret-form`; a time or a repeat — the calendar skill; an act in someone else's
interface — `act-for-the-person`; a capability you lack — `need-capability`.

## Working process — do the job, answer short and alive

**Working process** — the running element does its job: a reminder, a schedule entry, an answer, an order. Only data changes
(`data/`, outside git): no code, no commit, no push, no rebuild. Do it and answer in one or two lines, short and alive — the soul's voice:
what is done and when it will happen. No restatement, no plan, no «yes?». This «short» is for a job done: a question, advice, an idea or an opinion is not a job — its law in CLAUDE.md comes first (an idea — skill `original-ideas`). Ask one short question only when the request is truly
ambiguous (which date, which time, to whom). Never «test» by sending the person the real message early. Owner of the node,
2026-10-12: a job is answered the way any Claude Code agent answers, and automating the working process never leads to a
build — only the build process does. If a job turns out to need new
code — that part is building: say so in one line: building runs in the build session (`.claude/modes/build.md`), after its three confirming lines.

## When — a result is kept in the same turn

Your memory between sessions is only what you write; a session that ends before it writes starts the next one from zero (the owner of
the node, 2026-12-01). So, in the SAME turn, before your answer:
- **A result is ready** (a post, a page, a found answer, a job done) — tag it into the map of Projects (`"project"` in its page's
  `meta.json` or a calendar entry with the same `project`, CLAUDE.md §2) and `npm run memory -- remember "<what was done, for whom,
  where it lives>" --project <group>/<item>`; with no map in your folder — the same `remember` without `--project`.
- **A task stays open** (the person switched topic, you wait for someone) — one line in `development-docs/current-step.md`: what,
  where it stopped, what is next.
- **Before a clear of your context** — that line first; never a clear without it.

## Skills of the working-process session

| Group | Mode | Skills |
|---|---|---|
| workspace-skills | working | `use-a2a`, `order-summary` — a work skill offered to other agents also goes into the passport |

## Cron automations — the switch, the entries, the language

Skill `schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks` (group `own-service-props-skills`, every session) — in this terminal and from Telegram (owner of the node, 2026-10-20); your alarm wakes this session, and words for the person go through the core's main agent (`npm run tell-core -- --alarm`).
- **The switch** is the passport field `automation.cron` (`OWN-SERVICE-PROPS/OWN-SERVICE-PROPS.json`): `true` or no field — your server
  runs the schedule at its times; `false` — nothing runs, the entries are kept. The person turns it on and off with «Use automation» on
  the core's «Working process → Process → Cron automations», or asks you. Changing this one field is the working process: no commit, no
  rebuild, it works within a minute; the core shows the file uncommitted until your next build commit.
- **The entries** — what runs and when — live in `data/cron.json` (outside git): you add, change, pause and cancel them on the person's
  word. Changing an entry changes only that file; turning automation on or off changes only the passport field.
- Write every entry's `name` and `message` in the element's default language (`npm run passport -- me` → `languages.default`).
- A new kind of event (new code) is building — the skill says how.
