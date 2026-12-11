# `/<lang>/prototypes` — design prototypes (node step 711-4)

The owner 2026-11-09: «тестовой страницы сохраняются в проекте с ссылкой но где-то не в публичном пространстве а защищенном пространстве
и архитектора может быть там нужно создать прямо в шаблоне изначально раздел прототипы дизайна». A branch of the protected layer, open to
the admin category — the architect and this element's own admin (`layout.tsx`, `proxy.ts`, since core step 950-2), never indexed.
**Opened from the design studio** (`/<lang>/design/site`, core step 950): the studio shows a set's prototypes one by one with their two
pictures, «Открыть страницу целиком» lands here, «Утвердить» there pins one. Only the SITE's prototypes live here — a project file's
prototype is data, an artifact of that file (`design/README.md`). The root lists the prototypes (`widget-dynamic-prototypes-list`); one child route
`[slug]/page.tsx` draws every prototype with its own copy of the tokens (`lib/prototypes.ts`, `lib/design-css.ts` `prototypeScope`).
New prototypes are data folders in `_pages/` (see its README) — no route file is ever added; a prototype's own sections are code and
show after the element's next build. Build cost: two route files; caching:
`revalidate = 60` (a regenerated prototype shows within a minute).
