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
| `[id]/snippet.png/route.ts` | the picture of a link in a messenger: the words on the left, the artifact's first picture on the right |
| `[id]/index.md/route.ts` | the same artifact as Markdown, for a machine |
| `_components/` | the page's parts: the public body with «Copy», the private page for its owner |
| `_libs/` | the page's words (en, ru) and its day |
| `_widgets/` | empty: live parts inside an artifact will come here (968-G1a) |
| `lib/artifacts/public.ts` | the one reader of all of them — it never receives a private artifact's words |
| `lib/artifacts/picture.mjs` | a public picture goes out without what a camera wrote into it (the place above all) |

Proofs: `npm run test:artifacts`; the page by eye — `npm run eyes -- /<lang>/artifacts/<id>`.
