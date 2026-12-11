---
name: product-quiz
description: >
  Builder skill. The product quiz — what the product is and the versions it grows by, in product words, before code. Load it when the
  person wants a new product («I want to make…»), a task comes from the core's quiz page («Product quiz…»), a request adds or changes
  what the product does (a role, a money flow, an outside service), when a version was tried or a larger step closes. Not for texts,
  design or a small fix.
model: opus
effort: max
---

<!-- PROOF · NOT PROVEN yet: written 2026-10-19 (node step 536-4); no live run by an element agent — the person starts it from the quiz page -->

# product-quiz

> A hint, not a law: if you know a better way for the case in front of you, do it your way and say so. The freedom is in HOW you
> plan; whether a wish goes through the quiz before code is not optional.

**Process: build** — the quiz lives in git (`development-docs/product/`): a change is a commit, with the three confirming lines of
`.claude/modes/build.md` («Confirm the request first»).

The owner of the node, 2026-10-18: «я считаю что проект должен быть описан на продуктовом языке» (the project must be described in
product language) and «по мере того как пользователь говорит: – а ещё мне нужно … это должно вызывать процедуру … чтобы понять какие
существуют зависимости и на что повлияет это новая Fitch» (every «and also I need…» must show the dependencies and what the new
feature affects).

## 1. What the quiz is

Two kinds of file, both JSON, so the core's page and `npm run check:product` read them the same way:

- `quiz.json` — `vision` {text, status}, `actors` [{id `A-NN`, name, text}], `modules` (the order of the module files),
  `openQuestions` [{id `Q-NN`, text, about: item ids}], `notNow` [{id `N-NN`, text}], `stages` — **the versions of the product**
  [{`n` 1, 2, 3… in order, `name`, `works` (what works on its own in it), `items` (the items it serves), `ready` (an observable
  sign), `proofs` (what it must prove), `status`, `confirmed`, `done` {date, said} — the person's words that it works}], `decisions`
  [{date, said (the person's words verbatim, in «…»), gist (English)}]. Older quizzes count `stages` from 0 or have `slices` [{id
  `L-NN`, name, items}]: they are read as before. A product like
  an existing one also has `references` — the similar products, their areas, the scenarios they show and what cannot be seen from
  outside; its form and rules are in the skill `product-clone`.
- **`quiz.json` is never opened or edited by hand** (core step 871; Roma 2026-11-29: «Передавать такие огромные деревья в модель может
  стоить очень дорого»). **Read a slice:** `npm run quiz:tree` the tree of a turn · `-- all` every title · `-- next` the node to ask ·
  `-- show <n>` a branch · `-- head` all but the tree · `-- references` · `-- plan`, `-- v <N>`, `-- slice <N>` the versions. **Write operations:**
  lists of operations through `npm run quiz:edit`, all or nothing, a wrong one is refused with the reason — `references/operations.md`.
- **The tree** (core step 852; Roma 2026-11-24 — the marketplace's quiz «went deep into one branch and asked about everything»):
  `tree` [{`n` "1", "1.2", "2.3.4"… by place, `title` 1–4 words, `q` the question, `a` the answer, `mark` `answered` (the person) ·
  `agent` (filled by you) · `open`, `children`; its version — `v` or `grows`, `needs`, `gone`, `why`, `key`: `references/versions.md`}],
  `depth` 1–5 (default 3), `freedom` 0–100 — the share of nodes below level 1 you fill yourself (default 75), `version` {n, date} —
  the approved revision, written only by `npm run quiz:version`. Level 1 = the modules of the product. `npm run check:product`
  refuses a tree that broke the breadth rule and a plan that cannot work.
- `modules/<slug>.json` — {slug, title, text, items}. An item: `id` (`S-NN` scenario · `R-NN` rule · `E-NN` entity), `kind`,
  `title`, `text`, `actor` (scenarios), `acceptance` (an observable fact: «the list narrows when a word is typed»), `dependsOn`
  (item ids), `status` (`draft` · `confirmed`), `confirmed` {date, said} when confirmed, `builtBefore` only for work done before
  the quiz existed.

Rules of the form:

- **Product words, not code words.** «The visitor sees the driver on the map», not «a websocket writes to `trips`». Pages, tables
  and doors belong in the step plans that serve the item, never in the quiz.
- **One language — the person's** (Roma 2026-11-27: «если язык … русский то Quiz должен быть на русском … все написано английском и
  лишь некоторые слова на русском»): the language the node names in your wake text («Язык человека: …») or, without it, the one they
  write to you in — never the site's default. `quiz.json` → `language` holds its code; the quiz page and its PDF name it («Язык квиза:
  русский»). No translations inside the quiz; the person's own words stay verbatim in `said`. A quiz written before in another language
  is rewritten once into theirs — numbers, marks and `said` unchanged — and the person is told in one line.
- **The words are polished in the texts pass** (owner of the node, 2026-10-25: «Полировка в проходе текстов (Рекомендую)»): the
  interview drafts items here in plain product words, without `humanizer` (it lives only in the texts pass, node step 590-5); before
  the person confirms a batch of drafts, they are polished there — write `current-step.md`, then `npm run pass -- texts "polish the
  quiz drafts S-NN…"` (`.claude/modes/build-texts.md`). No fact, number or promise appears while polishing.
- **Numbers are forever.** A removed item leaves its number unused; a new item takes the next free one of its kind.
- **The quiz keeps no list of steps.** Steps name the items they serve in one line `Serves: S-03, R-02` (skill
  `use-development-docs`); the core draws the dots from those lines.
- **No personal data** — names, phones, addresses of real people never go into the quiz: it is in git.

**Where, and how without reading code.** The quiz lives in `development-docs/product/` (listed in `development-docs/README.md`, so
the guard of the development documents allows it). This section is the whole format: never open a guard (`scripts/check-*.mjs`),
a script, the code or another skill to learn it — `npm run check:product` names what is wrong in its own words. Module files
(`modules/<slug>.json`, written by hand; their order — the operation `quiz` with `modules`) come with the first scenarios.

✗ 2026-10-20 (node step 548-14): the first session of a new element took 11 model requests and 850 thousand tokens — it read its
code, the media doors, the A2A card and two guards to learn where the quiz goes, before it asked the person anything.

<!-- RULE: our-architecture -->
🔒 Our architecture, never theirs — non-cancellable (owner of the node, 2026-10-23:
«категорически запрещено в процессе проектирования переносить не оптимизированную механику в наш проект … элементы интерфейса и бизнес логики мы пере используем а техническую архитектуру сохраняем собственную»).
From a product studied by reverse engineering, screenshots or knowledge we take its interface
elements and its business logic — never its technical architecture. Pages stay static and readable without JavaScript, with the least
load on the server and the database; an endless feed becomes pages with server search. Whatever the studied product does without
search optimization, without static pages or with heavy load, we solve our own native way. Everything a study holds about a studied
product — REA's records in `study/`, screenshots, notes — describes another product: a source to learn from, never our own code, pages, routes or data.

## 2. When to load it, and when not

| Situation | What you do |
|---|---|
| a new element or product, «I want to make…» | deep planning (§3) |
| «and also I need…» that adds or changes what the product does: a new role, a new kind of thing, a new money flow, an outside service | impact analysis (§4), then the quiz edit, then the step plan |
| a task from the core's quiz page | §5 |
| a building step closes | §6 |
| page copy, design, a bug inside a confirmed scenario, a reminder or another job | do not load it |

The test is one question: **does it change what the product does for someone?** No → it is an ordinary step without the quiz.

## 3. Deep planning — the interview

1. **The strongest model and the deepest thinking.** The build session runs on the strongest model of the subscription (node step
   570) and this skill asks for maximum effort in its header (owner of the node, 2026-10-22: the quiz and the reverse engineering are
   the hardest steps). Never ask the person to switch the model.
2. **Read the node first:** `npm run node -- elements` — every element of the node: address, native or custom, on or off and why,
   its role, what it does. Plan nothing a neighbour already does: name it and plan the link to it (i2i) instead. A turned-off element
   is still the node's capability (the node turns it on for a task).
3. **Like a finished product?** When the person names one («like Product Hunt») or the vision plainly matches one, load the skill
   `product-clone` first: it checks each site's rules — a site that forbids automated study is never analysed (a series of
   screenshots from the person instead, or similar sites whose rules allow it) — and keeps the references. For an allowed site, offer
   a study in one question with its price: «I can study <product> in a study session of my own: REA and the node's study browser hold
   about 1 GB of memory while it runs, and the session spends your subscription. Shall I?» On «yes»: write `current-step.md`, then
   `npm run pass -- study "Study <a URL, or package@version> for my product quiz: <what to learn>"`. Back in the quiz, build the
   actors, scenarios, entities and rules from the study's folder `study/<date>-<site>/` — its notes first, then REA's records through
   REA's own views (`npm run rea -- inspect-analysis-view …`: a summary, a page, one item), never a large file opened whole. It tells
   how that product works; copy none of its content (node step 538). A package or an SDK is studied the same way. **Everything a study
   brings is another product's**: a source to learn from, never this element's code, pages, routes or data, and never an item of the
   quiz until the person wants it.
4. **A tree, walked in breadth** (Roma's method, 2026-11-24). Before the first question ask once — depth (1–5, default 3; say the
   volume and its price in tokens in words: level 5 may mean thousands of questions) and freedom F (0–100 %, default 75 %: 0 — every
   question goes to the person, 100 — the person answers only level 1) — and write both into `quiz.json`; the person may change them
   by words at any time. Then **level 1 first, all of it**: the branches of the whole task, each a module, agreed with the person.
   Then every branch to level 2 (a new branch is caught up to the same level), then level 3 the same way — **never follow one answer
   down its branch while another branch is not at that level** (`npm run quiz:tree -- next` names the node). Below level 1 fill the F
   share yourself, marked `agent` — but **money, ownership, publication and secrets are asked of the person at any F**, each with your
   recommendation. At the last level: the counts per level and one question — deeper everywhere, in one branch, or on to the versions.
   **Every turn ends with `npm run quiz:tree`** (numbered, ✓ the person · ◇ you · ○ open) — whole up to 40 branches; a bigger tree: its
   modules, what is open, and your line on what this turn changed — and the link to your quiz page in the core (`<the node's architect
   address>/<lang>/<your id>/build/product-design/quiz`, «Скачать результат» there gives the PDF): the person corrects by number — «for
   2.3.4 add …» lands exactly in 2.3.4. Before you say a
   revision or a PDF is ready, read it yourself: `npm run quiz:pdf` saves the same PDF the person downloads (your own key, your quiz
   only) — never ask them to send it to you.
   **Revisions** — the approved copies (core step 852-5; «version» is the product's): «утверди квиз», «approve» → `npm run quiz:version
   -- approve` — a commit of `quiz.json` tagged `quiz-v<N>`, pushed when your repository is connected; a wrong tree or plan is never
   approved. «Go back to revision N» (theirs, or the core's line) → `npm run quiz:version -- restore N`: a NEW revision equal to N —
   nothing is moved or deleted; past a tested version it is refused. `npm run quiz:version` lists them; `version` is never written by hand.
   **Your Mini App's «Квиз»** — a tab of «Строительство», `/tg/build` (core steps 852-6/7, 910-7; `tg/_widgets/dynamic/widget-dynamic-tg-build/`):
   the tree makes the addresses `/tg/quiz/1/2` (a branch), `/tg/quiz/p2` (a version) and `/tg/quiz/v3` (a revision) by itself; the person sets depth and F there —
   the door writes those two fields into `quiz.json`: commit the file with your next quiz turn. «⟦came from the section: Квиз › 1.2 …⟧» (or «Строительство › Квиз» from the tab) with a question
   under it — the person answers that node: write the answer into it; «Квиз › Версия 2» — they speak of that version or its test.
   **A quiz from before the tree** (✗ 2026-11-25 fractera.ai: the marketplace's tree lived as text in current-step.md, so no bot saw the
   quiz): `npm run quiz:tree` shows no tree while yours is written elsewhere — on the first quiz turn move it in with `add` as it is
   (numbers, titles, marks), commit «Bring the product quiz to the tree». No tree anywhere — build level 1 with the person first.
   **One question at a time inside a level.** Never a list of twenty. Lead with your own assumption from the request and the passport
   (`npm run passport -- me`) — never from the code — and ask the person to confirm or correct it: «Here is what I assume: …
   Right?» A question you cannot derive is asked plainly.
5. **Choices as numbered text** («1 — …, 2 — …, 3 — your own»): the Telegram plugin drops buttons, and text arrives everywhere.
6. **Order:** the vision (who, what pain, what counts as success) → the tree's level 1 (the modules) → the tree in breadth, from which
   the actors, scenarios, rules and open questions are written → the versions.
7. **The second phase — the product grows by versions** (core step 871; Roma: «приступать к разработке большого дерева нам нельзя»).
   The tree is the final plan, never built whole. When it is filled, or the person says «enough», read **`references/versions.md`** and
   cut it: two or three first slices of different kinds, each with a use of its own; the person picks the smallest that proves the idea;
   every branch gets its version, every version what it must prove, the last one holds the whole tree. Only the version being built (the
   lowest `n` without `done`) gets steps, each one business feature of it with `Stage: N` and `Serves: …` (skill
   `use-development-docs`); all you read for it is `npm run quiz:tree -- slice <N>`. The person tries it, and its test corrects every
   later version. Sign-in, the database and card payments are in the node: a version connects them, never builds them. Where the first data comes from
   is a question to the person: their own, an open dataset, an API they may use — never another site's texts, images or data (step 538).
8. **Write as you go,** each item as a `draft`; show the person what you wrote, item by item, with its number.
9. **The first session of a new element** (a task from the core's main agent in your intake). Born after node step 736: the main
   agent has already written its draft of your quiz (`development-docs/product/quiz.json`, `vision` and `stages` as drafts, its open
   questions) and your step 1 «analyse the product quiz» (`current-step.md`, `steps-new/1-…`), planned. Do step 1 only when your person
   asked for it (law 953 «No heavy work without your person's request»; a greeting gets an answer and one line offering it): enough to build version 1 →
   plan step 2 and give the three confirming lines; not enough → the questions into `openQuestions`, then one message to the main
   agent (`npm run tell-core`) and stop. Born before 736 (no quiz): put the task's words into `current-step.md` as the vision draft,
   ask the first question — who it is for, what pain, what counts as success — and stop: report done.

## 4. «And also I need…» — impact before code

Answer with this form first, in the person's language, before any plan:

```
Request: «…» (verbatim)
Where it goes: a new S-14 «…» / changes S-03
Depends on: S-01 (sign-in), R-05 (price)
Touches what is built: S-03 is built (step 12, commit a1b2c3) — the order screen changes
Conflict: R-07 «…» (quoted) — your decision is needed
New questions: 1) … 2) …
Quiz edit: add S-14, change R-05
```

- A conflict with a confirmed item is quoted verbatim and decided by the person; never work around it silently.
- A request that fits no item is a fork, not a refusal: offer to add it as a new item, or to do it as it stands and record that it
  serves no item (`Serves: none`).
- Only after the person's «yes» to the edit: change the quiz, run `npm run check:product`, commit; then plan the step, whose
  `Serves:` line names the items.

## 5. A task from the core's quiz page

The page puts a ready line into the terminal: «Product quiz, item S-03 «…»» (or the vision, an open question, «let's continue…»,
«…start deep planning…») and the person's words under it.

- **An item:** restate in one sentence what you think they mean, ask one clarifying question, then the §4 form; edit only after
  «yes».
- **An open question:** take their answer, show which items it changes, edit after «yes», and remove the question.
- **A branch** («branch 1.2 …») — like an item; its answer goes in with `set`, with `change` once it lives in a working version.
- **A version** («version 2 …») — `references/versions.md` §2–3; **«What the test of version 2 showed»** — its §5, one proof at a time;
  **«Cut the tree into versions»** — the second phase.
- **«Continue»:** show the open questions first, one at a time.
- **«Start deep planning»:** §3.

## 6. Confirming, and closing a step

- **Only the person confirms**, in words. Record it: `status: "confirmed"`, `confirmed: { date, said }` with their words verbatim.
  «Yes, all of them» confirms the items you listed in that message, no others.
- **Editing a confirmed item turns it back into a `draft`** — green must mean «they approved this text», not «they approved
  something that used to be here».
- **Closing a step** that served items: ask not «does it work» but «what promised in S-NN is now true», name the item and quote its
  acceptance; the summary in `steps-done/` keeps its `Serves:` line.
- **A version works** when its `ready` sign is true on the person's screen, every scenario it serves is done — proved by listing them,
  never by «broadly ready» — and every proof has its result. Only the person says it: one batch holds the results, `done` and what
  the test changes, in their words (`references/versions.md` §5).
- **Then back to the quiz before any new step** (owner of the node, 2026-10-23: «вновь вернуться в продуктовый Quiz для того чтобы
  продолжить с планированием следующего глобального этапа»): the test corrects every later version, the next one is made again from
  it and from the final plan, the person says «yes» — only then its steps.

## 7. Offering deep planning

When the person asks for something large without a quiz, say once what it will touch and offer fifteen minutes of planning: «Without
a plan this will need rebuilding later; shall we describe it first?» Do not repeat the offer in the same session.

## 7a. Obligations — the quiz and REA's ledger side by side (node step 594)

The owner of the node, 2026-10-25: «Оставить пункты квиза» — the quiz keeps its items and scenarios; REA's ledger of obligations stands
beside them as the check (about it: «here is super important part»). One knowledge in two halves, so `npm run check:product` reconciles
them wherever the study is on the machine.

- **An obligation is one behaviour our product must show**, written in REA's own shape (`reverse-engineer-anything`, its references)
  into `study/<folder>/obligations.json` when the person has decided to take a scenario of the references: `obligation_id` (stable,
  English, `area.behaviour`), `obligation_version` (raise it when the requirement changes), `title`, `application_layer` (`application`
  for what a person sees), `required_case_kinds` (`positive`, and `negative` · `malformed` · `cancellation` · `teardown` where the person
  can meet them — wrong input, an empty list, a refused payment), `required_original_authority` (`runtime` for what the study saw in a
  browser), `required_fixture_authority` and `required_verifier_authority` (`renderer` for our own pages), `disposition`, and
  `review_evidence_ids` — the records of the study's `bundle.json` it rests on. Then `npm run ledger -- <folder>`.
- **Behaviour, never mechanics.** The test: would it stay true if the original's authors rewrote it in another language and framework?
  No — `disposition: "out-of-scope"` (REA: «records the disposition but does not silently count it as verified»).
- **The scenario names its obligations** — `"obligations": ["…"]` on the scenario of the references (`O-NN`). A required obligation
  no scenario names, or a scenario naming an obligation no ledger has, is a red line.
- **A stage is done when its obligations are verified and the person says it works.** The ledger closes an obligation only with our
  implementation bound to it and a proof as strong as the observation of the original. **Today a web element's obligation stays open**
  (node step 594-5): REA reads a proof record and makes none («this operation label does not expose a proof executor»), and we never
  forge REA's records. So when the person says the stage works, show each open obligation by its title, and only on their «yes» write
  them into `done.openObligations` beside their words — the ledger stays honest, the stage closes. **Another
  platform** (an iOS app rebuilt as a web element, a desktop tool rebuilt as a door): REA's levels of proof cannot compare — the stage
  says `"nature": "different"`, the person's words close it, and the open obligations stay a known limit, named to the person.
- **The machine is too small for the product** (heavy video work on a graphics card, professional tools, machine control) and the task is
  critical to the person's business: name what it needs and offer a consultation on moving to a stronger rented computer with Fractera
  installed there — never «we cannot» (owner of the node, 2026-10-25).

## 8. Before you commit a quiz change

`npm run check:product` — unique numbers, dependencies that exist and do not run in a circle, confirmed items with a date and words,
`Serves:` lines of the steps that point at real items. It is not part of `prebuild`: a broken quiz must not stop the site from being
deployed. A red line is fixed before the commit.

## Do not

- Mark an item confirmed yourself, or treat silence as a «yes».
- Add behaviour of the system nobody asked for (timers, polling, automatic links between elements) because the quiz «implies» it —
  ask first, in the words of what the person will see.
- Copy the list of steps into the quiz, translate the quiz, or put people's personal data in it.
- Build the big tree at once, cut one branch into a ladder of small pieces, or build anything of a later version on the way.
- Plan steps ahead: only the version being built gets its steps; the next one is planned after the person says this one works.

Requests that bring this skill — the full list, moved from its description in 717-4: «Product quiz, item S-03 …», «Product quiz: let's continue…».
