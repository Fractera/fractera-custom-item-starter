# `_pages` of the design branch — its children, as data

Every folder here is one page at `/<lang>/design/<folder name>`: `site` (the look of this element's own site), `projects` (the designs of
its projects), `skills` (the library). A set and a prototype have no folder — `[...slug]` draws them from the data of the sets.

## Example — a page folder

```
app/[lang]/(protectedLayer)/design/_pages/<slug>/meta.json
{ "order": 40, "bare": true }

app/[lang]/(protectedLayer)/design/_pages/<slug>/en.json
{ "title": "Fonts", "description": "The fonts this element may use.", "keywords": "",
  "body": [ { "kind": "widget-dynamic-design-fonts", "bid": "q7w2e" } ] }

app/[lang]/(protectedLayer)/design/_pages/<slug>/ru.json
{ "title": "Шрифты", "description": "Шрифты, которые элемент может использовать.",
  "body": [ { "kind": "widget-dynamic-design-fonts", "bid": "q7w2e" } ] }
```

The page answers at `/<lang>/design/<slug>` behind the branch's lock (the admin category). Kinds — `section-*`, `text-*`, this branch's
`widget-*` (`_widgets/index.tsx`); one sequence in every language.
