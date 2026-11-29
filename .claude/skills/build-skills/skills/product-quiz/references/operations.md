# The operations — how the quiz is written (`npm run quiz:edit`)

`npm run -s quiz:edit <<'E'` … `E`, or `npm run -s quiz:edit -- <file.json>`: one list, all or nothing. A refusal says why and changes
nothing. The numbers are those BEFORE the batch: a removal inside it shifts nothing. A branch added in the batch is called `@name` by its
`as`; `to: "0"` is the top of the tree. A new quiz starts with such a batch — it makes the file:

```json
[
  { "op": "quiz", "language": "ru", "depth": 3, "freedom": 75 },
  { "op": "vision", "text": "Adults find a ceramics class near home and come to it." },
  { "op": "add", "to": "0", "title": "Classes", "q": "What is taught?", "a": "Ceramics for adults.", "mark": "answered", "as": "classes" },
  { "op": "add", "to": "@classes", "title": "Timetable", "q": "How often?" },
  { "op": "put", "part": "openQuestions", "value": { "text": "Who sets the price?", "about": [] } }
]
```

Then a branch is answered by its number, and the question is closed:

```json
[
  { "op": "set", "n": "1.1", "a": "Every evening and on Saturdays.", "mark": "answered" },
  { "op": "put", "part": "decisions", "value": { "said": "«цену ставит мастер»", "gist": "the teacher sets the price" } },
  { "op": "take", "part": "openQuestions", "id": "Q-01" }
]
```

| Operation | Fields (`?` — may be left out) | What it does |
|---|---|---|
| `add` | `to` `title` `q?` `a?` `mark?` `v?` `grows?` `as?` | a new branch; an answer without `mark` is yours (`agent`) |
| `set` | `n` `title?` `q?` `a?` `mark?` `v?` `grows?` `why?` | change it; `n` may be a list for `mark`, `v`, `why`; `v: null` — with its parent |
| `move` | `n` `to` | under another branch |
| `remove` | `n` | gone, as if it never was (it has not lived in a working version) |
| `need` | `n` `on` `at?` | it cannot work without these; `at` — only its simpler form of that version |
| `unneed` | `n` `on` `at?` | it can |
| `change` | `n` `from` `a` `on?` `why?` | from that version on it is something else (`on` — what it needs then) |
| `drop` | `n` `from` `why?` | from that version on it is no more |
| `version` | `n` `name?` `works?` `ready?` `items?` `nature?` | the next version, or an edit of a later one (a confirmed one becomes a draft) |
| `insert` | `before` `name` `works` `ready` | a version between two: the later ones move up by one |
| `cut` | `n` | an empty later version out |
| `proof` | `v` `text` `about?` | what this version must prove; it gets its number `P-NN` |
| `unproof` | `id` | take it back while it has no result |
| `result` | `id` `result` `said` `effect?` | `confirmed` or `refuted`; a refuted one says what it changes (nothing — why) |
| `confirm` | `v` `said` | the person's «yes» to the version |
| `done` | `v` `said` `openObligations?` | the person says it works |
| `put` | `part` `value` | keep an item: `actors`, `openQuestions`, `notNow`, `decisions` (the date is set); of the references: `products`, `areas`, `scenarios`, `unknowns`. With an `id` — change that one |
| `take` | `part` `id` | remove an item (never a decision) |
| `vision` | `text?` `said?` | the vision, or the person's «yes» to it |
| `quiz` | `depth?` `freedom?` `language?` `title?` `modules?` | the dials, and the list of the module files |
