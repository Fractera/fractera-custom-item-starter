# `/<lang>/tg` — `_widgets/`: the branch's widgets

Required folder of every route branch (owner 2026-10-07). The underscore keeps it out of routing.

## What lives here

The **tg** branch's own pieces of its pages, the ones a section cannot be: a list of orders, a role's dashboard, a
form with its own logic. A page is one sequence of `section-*`, `text-*` and `widget-*` (`.claude/modes/build.md`, «Page»); a widget stands in it by its name
from this branch's `_widgets/index.tsx`. Built from shadcn primitives and typography; a tool when it needs that capability;
a section only whole, unchanged.

- **Layout:** `_widgets/static/<name>/` — rendered on the server, part of the prerendered page;
  `_widgets/dynamic/<name>/` — a browser island over a static twin, for what must change without a reload.
- **Every container has an address** `data-block="<letter + 4 base36>"` — the highlight in the node's Preview and «click to
  update» see only `[data-block]`. `npm run widgets:ids` stamps every container of every widget under `_widgets/static|dynamic/`.
- **Words through i18n:** a widget's strings live in its `*.i18n.ts` (`en` and `ru` at least), never inline.
- **Not here:** a piece another branch also needs — make it a section of this element (`components/sections/`); a piece that is not whole —
  `../_components/`.

## Naming

Every widget is named by what it is (owner 2026-10-07): its folder and its entry file start with `widget-static-` or
`widget-dynamic-`, matching the folder it lives in.

- `_widgets/static/widget-static-<name>/` — e.g. `widget-static-price-list/`
- `_widgets/dynamic/widget-dynamic-<name>/` — e.g. `widget-dynamic-users-table/`

The same name is the widget's name in the branch's widget list and in `meta.json` → `"widget"`. Why: a search, an import or a
highlighted place tells what the thing is — and that it belongs to this route — without opening the file. The same family across
the project: tools `tool-<name>`, sections `section-<name>`.

How to make one, its door and its skeleton — skill `build-widget`.

## Rule of thumb

A widget is a whole piece a person can point at on the page and say «change this one».

## A screen's code comes with its screen (core step 995; Roma, Telegram 3467)

One route `[...slug]` draws every screen of the Mini App, and Turbopack puts the client code of everything its server files import into
the entry of EVERY screen — `next/dynamic` in a server file splits nothing (measured: the entry stayed 1442 KB raw). A widget whose
screen has a client part of weight imports it through its own `lazy.client.tsx` (`"use client"` + `dynamic(() => import("./x.client"))`):
the server still renders the screen, the browser fetches that code with that screen only. Done for the matter, the artifact, Geo,
keys, GitHub, deploy and domain: the entry fell to 1154 KB raw (337 KB gzip). Light rows and the home stay as they are.
