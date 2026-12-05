# widget-static-hello-agentic — the first screen of a new element

Core step 915-7 (Roma, Telegram 3862, 2026-12-05): every element born from the custom template starts with this face — «hello, agentic
world» in rounded letters in the centre, a line on how one talks to the agent, a checklist and the way in: «Sign in to Claude Code to
begin» → this element's own page `/<lang>/admin/agent/subscription` (behind its sign-in). It stands until the element's own home is
designed; the page keeps `awaitingDesign` (noindex, out of the sitemap).

- **Words** — `(publicLayer)/_data/<lang>.json` → `hello` (`wordmark`, `accent`, `lead`, `points`, `cta` with the three states); `words.ts` reads them.
- **The action** — `hello-cta.client.tsx` (Roma 3875): the static page prints «Sign in to Claude Code»; the island asks this element's agent doors once (`/api/agent-kit/agent-api/claude-auth`, then `channel`; they answer only its admin and the architect) — signed in → «Go to Telegram» (`t.me/<its bot>`), no bot yet → «Connect your Telegram bot» (`/admin/agent/telegram`). A guest keeps the first. The answer's body is always read: an unread 401/503 kept the request open and the page never went network-idle.
- **The genie** — `genie.tsx` + `genie.webp` (Roma, Telegram 3907: the brand is the author's own face): his picture made with Grok, mirrored, 720 px webp (76 KB), at the bottom left of the stage from 1400 px. At rest only its lamp shows (`clip-path`); hover or keyboard focus on the action raises the genie out of it; a screen with no hover shows it whole.
- **Look** — the top-design skill's moves: one dramatic typeface (Nunito, rounded, from `@fontsource-variable/nunito`, served by this
  element itself), a 10:1 type contrast, one accent (the `primary` token), motion once on load with a custom ease-out, three rings of
  dots turning slowly — the «dozens of directors, a thousand people each» around the person. Colours are tokens only: a new design
  repaints it. `prefers-reduced-motion` stops every movement.
- **Page** — the home's body names this widget as its only item; `meta.json` keeps `bare: true` and `awaitingDesign: true`.
- **Markdown copy** — `markdown.ts`. Listed in `(publicLayer)/_widgets/index.tsx` and `_widgets/markdown.ts`.
- **Replaced by** the element's own home: its agent removes the widget from the home's body when it builds the real page.
