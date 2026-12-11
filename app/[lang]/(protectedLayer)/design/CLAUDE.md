# The design studio — the rules of this folder

- Read `README.md` here first: what is code (the site's prototypes and its pin) and what is data (the sets, a project's designs), and
  where each result goes. Never store a set, a star or a winner in a file — they live in this element's space of the node's database,
  through `api/studio` (the core holds them and keeps the limit of five).
- Two targets, one tool: `site` — this element's own look (a prototype in `../prototypes/_pages/<id>/`, the winner pinned with
  `npm run design:pin`); `file:<id>` — a project file of the Mini App's Projects (its design is an artifact of that file, never code).
- A design request in the chat is answered ON ITS CANVAS: find the target (the line `⟦came from the section …⟧`, or
  `npm run projects -- find "<their words>"`), put the result here or into the project file, and send one line with the button that
  opens it (`reply … --open`). Plain text about design is not an answer.
- At most five skills in one set; another set may follow at any time. Never raise the limit — the core refuses a sixth anyway.
- Screens are widgets of `_widgets/` built from `components/ui` and the Mini App's shared rows (skills `telegram-mini-app`,
  `use-shadcn`); a new page is a data folder in `_pages/`, never a `page.tsx`.
