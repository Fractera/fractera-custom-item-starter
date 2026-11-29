# The second phase — the product grows by versions

Read it when the tree is filled (or the person says «enough», «хватит»), and again after every version is tried. Not in the interview.

Roma, 2026-11-29: «приступать к разработке большого дерева нам нельзя … Задача запустить Quiz на минимальных жизнеспособных стадиях …
и на основе теста внести корректировки во все следующие деревья»; «искать более широкие решения … на первом варианте вообще платить
не надо … в другом срезе это просто может работать для создания статических страниц в поисковом трафике».

## 1. The idea

- **One tree, many versions.** The tree is the final plan and is never built whole. A **version** (an entry of `stages`) is a slice of
  the tree with a use of its own. Its tree is computed, never copied: a branch corrected once is right in every later version.
- **Every branch has its number and its version.** `v` — it appears there, whole; nothing — it comes with its parent. Both move as the
  tree grows. `needs` are the branches it cannot work without (the node keeps them by a key, so a shifted number breaks nothing):
  a branch planned before what it needs is refused.
- **Every version proves something** — about the idea, about a branch or about a way of building it. Each proof ends as `confirmed` or
  `refuted`, in the person's words. A refuted one is a good result: it cost the smallest version, not the whole product.
- **What works is history.** The tree of a version called working never changes; its test changes the versions after it.

## 2. The first version — offer two or three slices of different kinds

Read the titles once (`npm run quiz:tree -- all`); one branch with its answer is `npm run quiz:tree -- show <n>`. Never a ladder of
small pieces of one branch («payment, part one»): a slice leaves whole modules out — no payment at all, everything is free. Kinds that
often fit, each answering another doubt:

- **pages people find** — static, no sign-in, nothing to buy: will anyone come? (The first one when being found is the risk.)
- **one thing to the very end, for free** — a person gets the result, no money in the product: does it work, is it useful?
- **by hand behind a simple face** — the person (or you, in their chat) does what the code will do later: do people want it at all?

Each in one line: whom it serves by itself · what it proves · what it does without (modules by number) · how many branches of how many.
Numbered text, your pick with one line why. The person chooses; the others become later versions or go to `notNow`.

Then three questions, one at a time, your assumption first:
1. What is the smallest thing that must work for you to see that the idea is right? (`works`)
2. Who tries it first, and by what sign will we know? (`ready`)
3. What are we least sure of? (the riskiest doubt first — the proofs)

**A proof is something a person can answer within days:** «people find a page in search without ads», never «the product is good». What
takes months is split: its first sign now (the page is in the index), the rest is a proof of a later version.

## 3. The ladder to the whole tree

Draft all versions at once, roughly, as many as the product needs; the last one holds the whole tree. Each is a slice the person can
try by itself. Money, publication, secrets and other people's data enter a version only by the person's word: which one. Sign-in, the
database and card payments are in the node: a version connects them, never builds them. The example for the rest of this file:

```text
✓ 1 Classes
  ✓ 1.1 Class page
  ◇ 1.2 Timetable
  ◇ 1.3 Reviews
✓ 2 Booking
  ◇ 2.1 Booking form
  ◇ 2.2 Reminder
  ✓ 2.3 Cancellation
✓ 3 Payment
  ✓ 3.1 By card
  ✓ 3.2 Refund
✓ 4 Teachers
  ◇ 4.1 Teacher page
  ◇ 4.2 Own cabinet
```

```json
[
  { "op": "version", "n": 1, "name": "Pages people find", "works": "A visitor finds a class and writes to its teacher.", "ready": "The class pages are open and search engines show them." },
  { "op": "version", "n": 2, "name": "Book for free", "works": "A visitor takes a place and pays on the spot.", "ready": "Five people booked without a call." },
  { "op": "version", "n": 3, "name": "Pay online", "works": "A visitor pays by card and can cancel.", "ready": "The first class is paid and one place is given back." },
  { "op": "version", "n": 4, "name": "Teachers run it", "works": "A teacher runs the classes alone.", "ready": "One teacher went a week without help." },
  { "op": "set", "n": ["1", "4"], "v": 1 },
  { "op": "set", "n": ["1.2", "2"], "v": 2 },
  { "op": "set", "n": ["2.3", "3"], "v": 3 },
  { "op": "set", "n": ["1.3", "4.2"], "v": 4 },
  { "op": "need", "n": "2", "on": ["1.2"] },
  { "op": "need", "n": "2.3", "on": ["3.2"] },
  { "op": "proof", "v": 1, "text": "People find a class in search without ads", "about": ["1.1"] },
  { "op": "proof", "v": 1, "text": "A visitor understands a class in five seconds", "about": ["1.1"] },
  { "op": "proof", "v": 1, "text": "People choose a class by its teacher", "about": ["4.1"] },
  { "op": "proof", "v": 2, "text": "People book without a call", "about": ["2.1"] },
  { "op": "proof", "v": 3, "text": "People pay before the class", "about": ["3.1"] },
  { "op": "proof", "v": 4, "text": "A teacher changes the timetable alone", "about": ["4.2"] }
]
```

```text
14 branches · v1 4 · v2 +4 · v3 +4 · v4 +2 = 14
```

**A simpler start is rare.** Leave whole branches out first; `grows` is only for a branch the version cannot work without. The last
entry has no `a`: from there on the branch is its own answer.

```json
[ { "op": "set", "n": "2.2", "grows": [{ "v": 2, "a": "The teacher writes to each guest." }, { "v": 3 }] } ]
```

`npm run quiz:tree -- plan` names what is wrong, what is missing and what deserves another look. Before the first step nothing is
missing: `npm run check:product` refuses a step while a tree of ten or more branches has none of its versions. Show the person
`npm run quiz:tree -- v 1`, then the other versions in one line each. Their «yes» to a version, verbatim:

```json
[ { "op": "confirm", "v": 1, "said": "«да, начинаем с неё»" } ]
```

When they approve the whole plan («утверди квиз») — `npm run quiz:version -- approve`.

## 4. Build one version

`npm run quiz:tree -- slice <N>` is all you read for it: its new and grown branches with their answers, what they stand on, what it goes
without, its items and what the earlier tests showed. Its steps carry `Stage: N` (skill `use-development-docs`). Nothing of a later
version is built on the way, however close it is.

## 5. After every version — the loop

1. **The person tries it:** the link, the two or three things to do, the sign from `ready`. A bug, or something promised and absent, means
   it was not tried yet: correct it, let them try again. No result is recorded.
2. **One question a proof,** in order: «P-01: people find a class in search — did it happen?» Their words, verbatim, are the result.
3. **What it changes in EVERY later tree, the final one too** — by numbers, before any edit: what becomes different and from which
   version, what leaves, what comes earlier or later, what is new, whether a version is missing between two. «Nothing changes» is an
   answer too, with the reason.
4. **Their «yes» → one batch:** the results, `done`, then the changes. `done` closes the tree it names, so what follows changes only
   the later ones. A refused batch changes nothing: read what it says.

```json
[
  { "op": "result", "id": "P-01", "result": "confirmed", "said": "«трое пришли из поиска»" },
  { "op": "result", "id": "P-02", "result": "refuted", "said": "«думали, это видеокурс»", "effect": "the class page opens with the place and the date; reviews come in version 2" },
  { "op": "result", "id": "P-03", "result": "refuted", "said": "«страницы учителей не открывали»", "effect": "the teacher page leaves from version 2" },
  { "op": "done", "v": 1, "said": "«работает, идём дальше»" },
  { "op": "change", "n": "1.1", "from": 2, "a": "Opens with the place, the date and the teacher.", "why": "P-02" },
  { "op": "set", "n": "1.3", "v": 2, "why": "P-02" },
  { "op": "drop", "n": "4.1", "from": 2, "why": "P-03" }
]
```

```text
14 branches · v1 4 · v2 +5 ↑1 −1 · v3 +4 ↑1 · v4 +1 = 13
```

5. **Approve the revision** when the person says so: `npm run quiz:version -- approve`. Going back past a tested version is refused:
   it would erase what its test showed.
6. **Make the next tree again** — from what was proven and from the final plan, not from the old draft: `npm run quiz:tree -- v <N+1>`,
   «now that we know this, what goes into it and what waits?», and another slice when the result opened a better one. Their «yes» →
   `confirm` → its steps, and §4 again. The last version holds the whole tree: when it works, the plan is reached.

## 6. A product that is already being built joins

Its stages that work are its first versions: in ONE batch each built branch gets the version that brought it (`set` … `v`) — from then on
they are history. The rest of the tree is cut as above. A quiz that counts its stages from 0 goes on from 0.

Every operation with its fields — `references/operations.md`.
