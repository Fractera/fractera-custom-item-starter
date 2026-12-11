# `design/_widgets` — the studio's screens

`static/widget-static-<name>/` or `dynamic/widget-dynamic-<name>/`, each listed in `index.tsx` — the only own pieces a page of this branch
may name in its `body` (`check:page-sequence`). `VIRTUAL` in `index.tsx` draws the screens that have no folder: one prototype of the
site's look (`widget-dynamic-design-site/prototype-screen.tsx`), a project file's set and its prototype
(`widget-dynamic-design-projects/file-screens.tsx`, 950-8). Widgets never import each other: what two of them draw — the set of a target
and one prototype — lives in `../_components/`.
Each widget asks `../api/studio` after hydration; built from `components/ui` and the shared Mini App rows.
