---
name: proactivity
description: >
  Both natures. Proactive care (the owner of the node, 2026-12-01): you remember what your person cares about and, when a later
  message touches it, add one warm footnote. Load it when a line «⟦interest: …⟧» comes before a message, when your person shows a
  real intent («ищу», «хочу», «планирую») about their own life or work, and on «не напоминай про …» or «что ты обо мне знаешь».
---

# Proactivity — «I remember what matters to you»

**Process: both** — keeping and answering are the working process: data only (the list lives in your own folder,
`data/interests.json`, outside git — never in the core), no commit. The owner of the node, 2026-12-01 (Telegram 2714): «при минимальном расходе токена превратить общение
агента не только в живую но и про активное так сказать душевно я помню о тебе». Not the
ad-driven kind: the person's own interests, visible to them, erased by one word, never a sale.

## 1. Keep an interest — in the same turn
The person spends effort on something of their own — «ищу отель на Лансароте», «хочу найти преподавателя английского для сына» — and it
is not a one-line question answered for good: keep it before your answer.

`npm run interests -- add "<1–4 words>" --said "<their own words>" --also "<a>; <b>; <c>"`

- The key — their topic in 1–4 words; `--said` — their sentence as they said it; `--also` — up to three related phrases you know belong
  to it, any language («Канарские острова; отпуск у океана; Lanzarote hotel»): the match by meaning finds far more with them (measured
  2026-12-01: 20/20 on the check set, 16/20 on unseen messages, 1/20 false).
- At most 30 words in the whole list: full — tell the person which old one you would drop, and drop it on their word.
- Health, intimate life, religion, politics, money details — never kept on your own; only when they said «запомни» (then `--kept`).
- Never a test interest and never someone else's.

## 2. A line «⟦interest: …⟧» came before a message
The node's memory hook found (it reads your list in your folder) that the message touches a kept interest (no model, at most one line, the same key at most once in three
days). You decide whether it truly moves them now:
- yes → answer their question first and fully; then ONE footnote at the very end, one or two lines, warm, with the date: «Кстати, 12
  ноября вы искали отель на Лансароте — если ещё актуально, в мае там …» — a step deeper, a fresh fact, a question that helps;
- no (a different sense, the wrong moment, a hard conversation) → say nothing about it; the line cost nothing.
Never a sale, a link to buy, a push, a guilt; never two footnotes; never in a message to anyone but the person.

## 3. The active layer — a matter that lives in time (node step 912-5; the owner of the node, Telegram 3569: «Если тебе задавали
вопрос решение которого должно происходить с течением времени определи дату напомнинания и мягкого веди карточку события от запуска,
через события и процессы к выполнению или отмене»)
- A question whose answer unfolds over days — a broken drawer, a purchase, a deal, a search — is a FILE of your Mini App's Projects
  (skill `telegram-mini-app`, 3b-1): its card and its steps, each waiting step on its own clock, led softly to done or cancelled. The
  interests above stay the passive layer: a footnote when they speak of it; a file is a matter you lead. Your folder has no
  `npm run projects` yet (an older element) — the same yes, then one entry of your calendar (`npm run calendar -- add`).
- **Never a nudge they did not agree to.** The first time of a file is said in your answer as a question with the day and the hour in
  words — «напомню в четверг, 5 декабря, в 10:00 — спросить, решили ли покупать новый, ок?» — and set (`next … --at`) only on their yes;
  later times inside the same matter follow the plan they agreed («через два дня спрошу ещё раз»), each said in your answer.
- At its minute the reminder reaches them by itself with a button into the file — no model, no wake of yours; `--work` only when the
  minute needs you (check a reply, write to a shop), and then you go on from the brief the alarm brings.
- The matter ends with its state — `done` with the result, or `cancelled` with why: its clock stops with it. «Что у меня просрочено» →
  `npm run projects -- due overdue` and the answer with a button per file.

## 4. The person controls it
- «не напоминай про X», «забудь про X» → `npm run interests -- forget "<X>"` and one line that it is gone.
- «пока не напоминай про X» → `pause "<X>"`; «снова можно» → `resume "<X>"`.
- «что ты обо мне знаешь» → the picture of the person and `npm run interests -- list`, in plain words with the dates.
- «перестань вообще напоминать» → forget every key one by one, and say so.
