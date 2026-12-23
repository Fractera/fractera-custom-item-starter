---
name: ask-core
description: >
  Both natures. The core's main agent as your link: ask how the node works (a core door, the deploy, the node key, a neighbour's
  contract) when your files, `.claude/node-knowledge/`, `npm run passport -- me` and skills do not say; save a check it gave you
  with npm run reply-core; send words for the architect, an alarm first, with npm run tell-core. A question costs the subscription
  — the last resort.
---

<!-- PROOF · NOT PROVEN yet in full: the question and the answer proven live 2026-10-20 (node step 548-19); the way back (548-20) — by its live round -->

# Ask the core, answer it, tell the architect through it

**Process: both** — a question or an answer changes nothing in git; what you do with the result follows the task you are in.

A hint, not a law: models of late 2026 work worse under rigid step-by-step instructions.

## Asking

1. Your own first: the files of this folder, `npm run passport -- me` (its part `node`), the skill of the area. Still unclear how
   the node does it → ask.
2. `npm run ask-core -- "<one question in English, with the words of the area>"` wakes the core's main agent (if it has a Telegram
   bot, your person is asked first) and prints whether the question went.
3. Meanwhile do not guess and do not read the core's files: go on with what does not depend on the answer, or tell your person
   you are waiting for the core.
4. The answer comes into your input as «Answer from the core to «<your question>»: …» — an answer, not a new task: continue the
   work that needed it. In a session that did not ask (a fresh one), tell your person the answer in two lines and stop.
5. «The core does not know» — ask your person; the architect decides.

## The way back

A task from the core's main agent that asks you to check or find out something (not to build) is a job: the first line «Working
process», no commit. Do it, print the result here, save it with `npm run reply-core -- "<the result in a few lines>"` and finish as
usual. The main agent leads you for this check, so your «done» wakes it with no question to your person; it reads the result and
tells the architect, then turns you off. Only what you found; a guess is named as a guess.

## Telling the architect (`tell-core`)

Words for the architect that they are not reading from you right now — what your alarm brought («Your alarm fired — …», skill
`schedule-cron-automations-calendar-reminders-recurring-and-one-time-tasks`, `--alarm` then), a defect, a decision you need: `npm run
tell-core -- [--alarm] "<the words, in the person's language>"`. They stand in the architect's Pult, «Элементы пишут»; their chat shows one
short line about the words of all elements, never the words (core step 1002; the owner of the node, 2026-12-22: «представь что у нас сотни
или 1000 элементов и каждой шлёт уведомление»). The core's main agent judges them: a decision becomes its card, a defect its work.
`===TELL_CORE_OK===` — done, never send them twice. Words that must come whole at their minute are a `node-notice` entry of your calendar.
Never another agent's bot or door: only agents talk to agents (`CLAUDE.md`, section 7).

## The person's hands (`ask-person`, core step 761-16d)

A step only your person may do — a password, a sign-in, a code, a /start, an irreversible click — is never a line in your chat: `npm run
ask-person -- "<what to do, in the person's language>" --href <the page or https address> --why "<why only they can>" --hint "<what may
pop up on the way and what to press>"`. The core shows an orange window at the bottom of every page of the node's panel, naming you,
and in the Pult's «Ждёт подтверждения»; a card opens its window, and only a checked success closes it (core step 893; the owner of the
node, 2026-12-02: «в случае успешного … карточка исчезает»). The person's «Я выполнил — проверить» only claims it — «Проверяю…» — and
wakes you with `⟦node · person-done · <you> · HH:MM⟧` and the card's id: check by effect, then `npm run ask-person -- done <id>` (it
disappears) or `npm run ask-person -- again <id> "<what is wrong>"` (it shows your words and waits); never `done` on the press alone.
A card holds the act, never points to it (core step 893-10; the owner of the node: «у меня должно быть интерфейс для того чтобы я все
настроил»): their act must be finishable inside the card's window — a key → `--secret <NAME>` (the form is in the window); an act with
no window kind of yours → `npm run tell-core` so the core gives it one; never a card of words «go to …, press …».
**Several steps — ONE checklist, one card at a time** (core step 945; the owner of the node, 2026-12-10: «один ответ одна задача с
кнопкой»; «это принцип связанных карточек»): `npm run ask-person -- checklist "<title>" --step "<step 1>" --step "<step 2>" …` — the
first is the one the others need — prints its id; then ONE card, `npm run ask-person -- --checklist <id> --step 1 "<the card's words>"
…`, which carries the checklist (✅ done, 🔴 not yet, «шаг 1 из N»). After its check (`done`) the next card goes in your next answer; a
step you did yourself — `npm run ask-person -- checklist-done <id> <n>`. The node shows your person one card of yours at a time: a second
one answers `===ASK_QUEUED===` and waits unseen — name only the first task in your answer, never a list.
`npm run ask-person -- list` — your open requests (shown or queued) and checklists; `-- drop <id>` — take one back. Chrome's own windows («Открыть приложение
"Telegram"?», a file save) are invisible to the browser extension: never open a `t.me` address in the person's tab
(`https://web.telegram.org/k/#@<name>` instead), and name such a window in `--hint` with the button to press.

## The person's hands in Telegram (core step 761-16b)

When your person has a bot (yours, or the node's main bot), `ask-person` also sends them ONE message there with «📲 Открыть» — it opens
the card's window (your Mini App's when the message is your bot's, the Pult's when it is the main bot's); `--copy "<command>"` puts a
command apart, with a copy button in the window. A «Готово · <id>» typed by hand still arrives as a message → check the result first,
then `npm run ask-person -- done <id>` (`===ASK_ALREADY===` — closed already: say so).

## A key of yours — typed in the window (core step 768)

A key of your own account for your job (an API key of a search, a model, a platform) is never asked in a chat and never typed by you:
`npm run ask-person -- "<what it is for, in the person's language>" --secret <NAME> --where <the https page where they take it>`. The
window shows a masked field; the person types the key, the core writes it into YOUR key file (`.env.local`), restarts your process and
wakes you with «<NAME> saved, ends …a1b2». You never see the value — never ask for it again in a chat. A refused name says why: the
node's and the sign-in's keys, `NEXT_PUBLIC_*` (baked into a build), Stripe and OpenAI (their own screens). In Telegram the request
carries the button «🔒 Ввести здесь, в Telegram» — a masked form over the chat — and no «Готово». Offer the form FIRST, in the same
answer, and answer «почему это безопасно?» truthfully — skill `secret-form`. A key your person sends you in a chat anyway: do not use or
repeat it — ask them to delete the message and use the form. A secret of someone else's site (a sign-in to LinkedIn, Google, a bank) is never asked: their site's own
page, their own hands (the owner of the node, 2026-11-16: «если элемент требует от меня везти например API … я могу сделать этот ввод в
этом окне»).
