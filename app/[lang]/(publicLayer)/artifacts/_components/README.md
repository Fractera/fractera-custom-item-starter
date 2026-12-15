# `/<lang>/artifacts` — `_components/`

The parts of an artifact's page (the branch's README says what an artifact is): `artifact-copy.client.tsx` — «Copy» in the line of the day;
`artifact-private.client.tsx` — the page of a private one, empty in the HTML, filled by its owner's browser from the Mini App's locked door with
the same article. What is shared with the Mini App and the list lives in `components/artifacts/`: the artifact in its frame or as the text of
a page (`artifact-card.client.tsx`), its cover (`artifact-cover.tsx`), the whole article for the owner (`artifact-article.client.tsx`).
