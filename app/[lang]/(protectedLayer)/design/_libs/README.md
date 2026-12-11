# `design/_libs` — the studio's own logic

No markup here: the studio's words (`words.i18n.ts`, two languages as the Mini App's).

The calls of `../api/studio` and the shapes of its answers (a set, its members, a page of the library) live in `lib/design/studio.ts`,
and a skill's readable name in `lib/design/marks.ts` (core step 950-4): the Mini App's row «Дизайн» in «Строительство» reads the same
door, so both branches import one client. The data are never kept in code — they live in this element's space of the node's database,
through the core.
