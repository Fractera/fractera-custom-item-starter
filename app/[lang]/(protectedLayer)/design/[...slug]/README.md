# `/<lang>/design/<slug>` — the child route of the design branch

One file draws every page of `../_pages/` and the screens with no folder — a set and one prototype (`VIRTUAL` in `../_widgets/index.tsx`):
`childRoute` from `lib/branch-page.tsx`. Nothing is drawn at build time; each page is drawn on its first visit and kept 30 seconds. An
unknown `<slug>` is a 404.

**Do not add a file here.** A new page is a new folder in `../_pages/` — see `../README.md`.
