# design — the design studio of this element (core step 950)

Roma, the owner of the node, 2026-12-11 (Telegram 530, 531): designs live in two routes — «дизайны собственной страницы и дизайны
проектов»; five skills is the limit of one set, not of the future; the studio is its own tab, not a copy inside the Telegram Mini App.

**One tool, two targets.** A set («заход») compares at most five design skills for one target:

| Route | Target | What the winner becomes | Its nature |
|---|---|---|---|
| `/<lang>/design/site` | `site` — this element's own site or app | pinned into the element: tokens → `DESIGN-CONFIG/`, its sections → `components/sections/` (`npm run design:pin`) | **code** — a commit and a build |
| `/<lang>/design/projects/<file id>` | `file:<id>` — a file of this element's Projects (a textbook, a page to order, a cover) | an artifact of that file: the HTML prototype and the package for outside tools (tokens, DESIGN.md, pictures); «Утвердить» names the set's winner | **data** — no build, the element's look untouched |

The line between them is the node's own test: «will git change?» Sets are unlimited; each keeps who took part, who won and why. The last
winner of a target takes the first of the five places of the next set (champion and challengers) — a new set never ends worse.

## Where everything lives — read this before you put anything anywhere

| What | Where | Who writes it |
|---|---|---|
| the sets, their members (the stars), winners and reasons | NOT in this folder: this element's own space of the node's database, held by the core (`/api/node/my-design`) | the studio's door `api/studio`, on the person's press |
| a prototype of the site's look — a real page with its own tokens and sections | `../prototypes/_pages/<id>/`, shown at `/<lang>/prototypes/<id>` | you, in the design pass: `npm run prototype -- new <id> --skill <mark>` … `done` |
| the winner of the site's look | `DESIGN-CONFIG/`, `components/sections/`, the passport's `design` | you: `npm run design:pin -- <id>` |
| the brief (audience, character, references, what to avoid) | the passport's `design`, edited at `/<lang>/admin/design` | the person; the studio's row «Бриф и референсы» opens that page |
| fonts, colours of both themes, type, shape | `/<lang>/admin/design` and its sections — the editors of `DESIGN-CONFIG` | the person; the studio's row «Цвета и шрифты» opens it |
| a project's design | an artifact of its project file (`tg_artifacts`, the Mini App's Projects), the kit's `artifact-design`; its work folder — the element's data `SERVICE_DATA_DIR/design/<id>/` (`lib/design/work-dir.mjs`), outside git | you: `npm run prototype -- new <id> --skill <mark> --file <file id>` … `done <id>` — `done` stores the artifact and tells the core «made» itself |
| which file prototype became which artifact | the core, beside the file's set (core step 950-8); the studio's door turns the artifact's id into its page from THIS element's tree (`_libs/file-pages.ts`, `lib/design/pages.mjs`) | nobody by hand |
| the library of design skills | the core (its own collection, the node's base, the checked catalog) — `?library=1` of the door, ten at a time | nobody here: it is read, never copied |

## Files

| Path | Role |
|---|---|
| `layout.tsx` | the sign: the admin category (the architect and this element's own admin); `data-tg-app` — Mini App surfaces, no site chrome |
| `page.tsx` | `/<lang>/design` — the two routes (`rootPage`, words in `_data/`) |
| `[...slug]/page.tsx` | every folder of `_pages/` and the screens with no folder (`VIRTUAL` in `_widgets/index.tsx`): `site/<id>` — a prototype of the look; `projects/<file id>` — a file's set, `projects/<file id>/<id>` — a file's prototype (950-8) |
| `_pages/site` · `_pages/projects` · `_pages/skills` | the look of the site · the designs of projects (each file leads into its own set) · the library (`?target=file:<id>` — a file's stars) |
| `api/studio/route.ts` | the door: the role is checked here (the lock), the core is asked with this element's own key |
| `_components/` · `_libs/` · `_widgets/` | the branch's own components, logic and widgets (each with a README) |

## The lock

The admin category (`lib/roles.ts` → `PROTECTED_GROUP_ROLES.admin`) in three places that must agree: the edge (`proxy.ts`,
`ELEMENT_ADMIN_BRANCHES`), the sign (`layout.tsx`) and the door (`api/studio`). `../prototypes/` stands behind the same lock since 950-2:
its pages are opened from here. A visitor never sees either; search engines never index them (the layer's `noindex`).

## Inside Telegram

The Mini App's «Строительство» has the row «Дизайн» (core step 950-4) that opens `/<lang>/design/site` inside Telegram; its «Назад» is
held by `app/[lang]/_components/tg-back-anywhere.client.tsx`. The Mini App draws no design screen of its own (its law 848: a remote,
never a copy of an app's function).

Build cost: three route files, data folders read at run time (`revalidate = 30`); the studio's islands ask the door after hydration.
