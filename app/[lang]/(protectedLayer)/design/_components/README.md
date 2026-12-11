# `design/_components` — the studio's own components

Server components by default, islands `*.client.tsx`. Only what this branch alone draws; a part the Mini App and the studio both draw
(a row, a screen's head, a group) lives in the shared `components/` (core step 950-3). Every container carries `data-block`; a design
element that exists in shadcn comes from shadcn (`components/ui`).

| File | What it draws |
|---|---|
| `design-head.tsx` | a screen's head: the way back, the title, one line |
| `target-sets.client.tsx` | the open set of ONE target — the site's look or a project file — its members, «Собрать следующий», the earlier sets (950-8) |
| `prototype-view.client.tsx` | one prototype of a target: phone and computer, the whole design, «Поправить», «Утвердить этот дизайн» (950-8) |
