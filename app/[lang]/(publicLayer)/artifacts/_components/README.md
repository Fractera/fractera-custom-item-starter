# `/<lang>/artifacts` — `_components/`

The parts of an artifact's page (the branch's README says what an artifact is): `artifact-public.client.tsx` — «Copy» and the artifact in its
frame, drawn into the HTML by the server; `artifact-private.client.tsx` — the page of a private one, empty in the HTML, filled by its owner's
browser from the Mini App's locked door. The frame itself is shared with the Mini App: `components/artifacts/artifact-card.client.tsx`.
