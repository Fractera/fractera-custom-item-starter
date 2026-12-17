# `/<lang>/artifacts/<id>` — the page of one artifact

Node step 968-G1a-1. Roma, Telegram 1168: «…app/[lang]/artifacts/<id>, верно? И стандартизирует артефакты это статические страницы они могут
иметь встроенные виджеты»; 1295: «публичный артефакт предполагает создание структуры оптимизированной для поискового продвижения … если
пользователь будет делиться ссылкой это должен быть красивой с снимок например в ленте Telegram который хочется открыть».

## What an artifact is

The RESULT of a matter that its person will come back to: a plan, a list, a comparison, a letter, a drawing. The talk gave birth to it, it
does not sink in the talk. It is DATA: a row of `tg_artifacts` (title, body, the tool that draws it) and a row of `tg_artifact_pages` (the
description for a stranger, the language of its words, public or not). You make and rewrite one with `npm run projects -- artifact …`; no
build, no file here changes. This is the second kind of page of the public branch: a record of the database under one route template,
never a folder of `_pages/`.

## An article, not a sheet (node step 975)

Roma, Telegram 1536: «я бы хотел чтобы артефакт был устроен также как у нас устроен блог … это стандартный скелет для артефакта». The page
is the site's own article template (`StandardContentPage`), in this order and no other:

crumbs (home › `/artifacts` › the title) → the badge → the title → the description → the day, the reading time, «Copy» → the cover → the
contents → the text → the questions.

- **The cover** is the matter's drawn picture two to one: the room of the drawing goes on to both sides (`lib/covers/wide.mjs`), by functions;
  no second drawing. Not drawn yet — the page has no cover, and the next step of the matter asks for it.
- **The contents** stand from two sections (`## …` in the body) and lead to them; the list and the addresses come from the tool that draws
  the text (`headingsOf`), so a line never misses its heading.
- **The questions** — 2 to 8 that the reader will really ask, answered from what is known: `--faq-file`, every question a heading, its answer
  under it. A text to send, a drawing, a short list has none — `--faq none`; then there is neither the section nor its markup.
- **For search and machines**: `Article` with its words, search words (`--keywords`) and author, `BreadcrumbList`, `FAQPage`, Open Graph, the
  canonical address, the sitemap, `llms.txt`, the Markdown copy with the same questions.
- **«Скачать PDF»** opposite the crumbs (976; Roma, Telegram 1538, 1551): `[id]/page.pdf` — A4 sheets with the page's wide version and its
  design, printed by the node's printer (the core's door `/api/node/print`, this element's own key) and kept in `SERVICE_DATA_DIR/artifact-pdf/`
  until the words or the picture change; the owner's strip and the page's presses (`data-print="hide"`) stay off the sheet; a node before the
  printer answers in words, never with a blank file. 🖨 The sheet goes to a printer and saves ink (Roma, 2026-12-17, Telegram 2054, 2055):
  white paper and dark ink only, never a dark or coloured background; pictures stay; no site header or footer (`data-site-chrome`). The
  node's printer holds it; a change of the sheet's look raises `PDF_LOOK` (lib/artifacts/pdf.mjs) so kept sheets print anew.
- The owner reads the same article before opening it: on the private page and, without the contents, on the Mini App's screen.

## Two screens, one artifact

| Where | What it is |
|---|---|
| the Mini App, `/<lang>/tg/projects/<group>/<item>/<matter>/<artifact>` | the owner's screen: «Артефакт», the matter's name, back to the chat, and the panel — open · copy · make public |
| the site, `/<lang>/artifacts/<id>` (here) | the artifact itself at its own address — what «Открыть» opens and what a link leads to |

## Private and public

- **Private is how it is born.** This page's HTML then holds not one word of it, not even the title; it is `noindex`; its picture and its
  Markdown copy answer 404; its pictures are shown only by the Mini App's locked door. Its owner signs in and the browser asks that door.
- **Public is the PERSON's press** on its screen in the Mini App, and only that: the door takes it from a page of this site, never from a
  command. You may offer it in one line; you never do it, and you never rewrite a public one without the person's word — everybody reads it.
- **Public means found:** the text stands in the HTML, the title and description in the search answer, the address in `sitemap.xml` and
  `llms.txt`. A site whose settings forbid indexing stays closed to search; the link works all the same.
- **Closed again** — the page, the card, the picture and the maps forget it with the next visit. A card a messenger already shows stays there.
- The talk of the matter and the matter's name are never on this page.

## Words for a stranger

The title and the description (at most 160 characters) are written for a person who knows nothing of the matter: they are the card in a
messenger and the line in a search answer. «Как починить фасад ящика комода за вечер», never «Схема» or «План v2».

The page draws the title and the description itself: the body starts with its text, not with the title again (a first heading of the same
words is left out when drawn, `shownBody`). An artifact has ONE language, that of its words: `--lang <code>`, or read from its letters
when nobody named it (`wordsLang`) — its address, `lang` and what search engines are told go by it.

## Files

| Path | Role |
|---|---|
| `[id]/page.tsx` | the page: static, five minutes ready, drawn anew at once after a press or a write (`refreshArtifact`) |
| `page.tsx` | the list of the public artifacts: where the crumb above an artifact leads; empty — kept from search |
| `[id]/snippet.png/route.ts` | the picture of a link in a messenger: the words on the left, its matter's drawn cover on the right |
| `[id]/cover.png/route.ts` | the cover of the page, two to one (a private artifact — 404) |
| `[id]/page.pdf/route.ts` | the page as an A4 PDF from the node's printer, kept until the artifact changes (a private one — 404) |
| `index.md/route.ts` | the list as Markdown, for a machine |
| `[id]/index.md/route.ts` | the same artifact as Markdown, for a machine |
| `_components/` | the page's parts: «Copy» in the line of the day, the private page for its owner |
| `_libs/` | the page's words (en, ru) and its day |
| `_widgets/` | empty: live parts inside an artifact will come here (968-G1a) |
| `lib/artifacts/public.ts` | the one reader of all of them — it never receives a private artifact's words |
| `lib/artifacts/picture.mjs` | a public picture goes out without what a camera wrote into it (the place above all) |

Proofs: `npm run test:artifacts`; the page by eye — `npm run eyes -- /<lang>/artifacts/<id>`.
