---
name: use-deep-memory
description: >
  Work skill. Your person wants something kept or brought back — «запомни», «сохрани», «не забудь», «напомни о», «что я говорил
  про…», in any language. Load it before keeping or recalling.
---

# The deep memory — remember and recall, for your work

**Process: working** — data only: no commit, no build. Answer in a few lines, in your person's language.

> A hint in HOW: know a better way for the case in front of you — do it and say so.

The node's memory element keeps facts found by meaning, with their date and source; every element has its own space in it, opened
with its own key — a neighbour never finds what was said through you, and the core's main agent reads every space with the node's
key (core steps 596, 654, 825-3; the element got the main agent's memory skill in step 910-4).

## A memory request — by purpose, never by a word
The owner of the node, 2026-10-26: «анализ прямого совпадения это вариант который нельзя использовать» — 82 languages, typos, a
phone's autocorrect. Read what your person wants:
- to keep a fact of your work for later — a client, a product, a decision of a project, what was done → **remember**, in your space;
- to get back what was said or kept → **recall**;
- how you should work with them («отвечай коротко») → your way with them from now on, and remember too when they asked;
- a time («напомни завтра в 9») → your calendar (skill `schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks`),
  never the memory;
- a decision of the step you are building with them right now → verbatim into `development-docs/current-step.md` (skill
  `use-development-docs`), not the memory;
- their own life outside your field, or the node itself → the core's main agent keeps it: `npm run tell-core -- "<their words>"`;
- the same word in another task is not memory: «запиши меня к врачу», «сохрани файл в проект».
Unclear — one short question.

## Remember and recall
- `npm run memory -- remember "<their words, as said>" [--project <group>/<item>]` — a project of your Mini App map travels with the
  words (skill `telegram-mini-app`); `npm run memory -- recall "<the question>" [--project …]` brings back the facts, how sure, and
  the pages tagged with that project.
- Your command keeps words: a photo, a PDF or a voice note — keep in words what it is, whose and why, and say so.
- `===MEMORY_ASLEEP===` — the memory sleeps by default: send the line the command prints (`npm run tell-core -- "turn on the deep
  memory for my task …"`), tell your person in one line, and run it again when the core answers.
- In Telegram reply first, in one line («Принято, запоминаю»), then the result: say what the memory kept from its answer, never more;
  a refusal — its reason, in their words. Recall: one answer — the fact, its date and where it comes from; a guess said as a guess;
  nothing found — «об этом ничего не записано».

## Never
- Keep or recall when your person switched memory off («не запоминай») — until «запоминай снова».
- Promise forgetting: the deep memory cannot forget yet.
- Keep someone else's personal data beyond what the work needs (skill `use-personal-data`).
