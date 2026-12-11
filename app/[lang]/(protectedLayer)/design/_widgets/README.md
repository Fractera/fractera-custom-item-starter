# `design/_widgets` — the studio's screens

`static/widget-static-<name>/` or `dynamic/widget-dynamic-<name>/`, each listed in `index.tsx` — the only own pieces a page of this branch
may name in its `body` (`check:page-sequence`). `VIRTUAL` in `index.tsx` draws the screens that have no folder: a set and one prototype.
Each widget asks `../api/studio` after hydration; built from `components/ui` and the shared Mini App rows.
