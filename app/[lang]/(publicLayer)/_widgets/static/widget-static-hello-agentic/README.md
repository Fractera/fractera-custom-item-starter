# widget-static-hello-agentic — the first screen of a new element

Core step 915-7 (Roma, Telegram 3862, 2026-12-05): every element born from the custom template starts with this face — «hello, agentic
world» in rounded letters in the centre, a line on how one talks to the agent, a checklist and the way in: «Sign in to Claude Code to
begin» → this element's own page `/<lang>/admin/agent/subscription` (behind its sign-in). It stands until the element's own home is
designed; the page keeps `awaitingDesign` (noindex, out of the sitemap).

- **Words** — `(publicLayer)/_data/<lang>.json` → `hello` (`wordmark`, `accent`, `lead`, `points`, `cta` with the three states); `words.ts` reads them.
- **The action** — `hello-cta.client.tsx` (Roma 3875): the static page prints «Sign in to Claude Code»; the island asks this element's agent doors once (`/api/agent-kit/agent-api/claude-auth`, then `channel`; they answer only its admin and the architect) — signed in → «Go to Telegram» (`t.me/<its bot>`), no bot yet → «Connect your Telegram bot» (`/admin/agent/telegram`). A guest keeps the first. The answer's body is always read: an unread 401/503 kept the request open and the page never went network-idle.
- **The lead** — `hello-typewriter.client.tsx` (core step 915-8; Roma, Telegram 4112, 4123, 4124): printed by an agent in a code face (JetBrains Mono from `@fontsource-variable/jetbrains-mono`, served by this element). Where motion is allowed each page of a phrase lies in place first as a pale ghost — laid out once by the browser at the real width, so no line jumps — and the typing develops each letter where it already stood; the caret is a blinking underscore 20 % larger than a letter, on the next letter's cell. Three lines on a wide screen (Roma 4254; 30 % larger than the first version), four on a phone; a longer phrase goes on as the next page. Each phrase is held 5 s, a page of a long one 3.4 s (Roma 4271). Under the text a quiet pause — «Пауза» ↔ «Продолжить» (shadcn `Button`, `aria-pressed`); a press on the text does the same; every wait stands still while it holds. The caret never stands on a space: at a soft wrap that space lies at the start of the next row, so it waits after the row's last letter (915-9, measured: 26 of 26 wraps wrong before, 0 after). The words — `hello.typewriter` (`intro` with its pauses, `phrases`, `pause`, `play`); the static `lead` stays for search engines, screen readers and reduced motion.
- **The genie** — `genie.tsx` + `genie.webp` (Roma, Telegram 3907, 3916–3921: the brand is the author's own face): his original picture made with Grok, mirrored, 1000 px webp at quality 90 (166 KB), pixels untouched, still, beside the column, its bottom 120 px above the hint under the button (Roma 4254), 26vw wide (22–34rem), free to leave the screen on the left, from 1280 px (3926). The stage has its own night `#020834` and the dark tokens in both themes (3918).
- **Look** — the top-design skill's moves: one dramatic typeface (Nunito, rounded, from `@fontsource-variable/nunito`, served by this
  element itself), a 10:1 type contrast, one accent (the `primary` token), motion once on load with a custom ease-out, three rings of
  dots turning slowly — the «dozens of directors, a thousand people each» around the person. Colours are tokens only: a new design
  repaints it. `prefers-reduced-motion` stops every movement.
- **Page** — the home's body names this widget as its only item; `meta.json` keeps `bare: true` and `awaitingDesign: true`.
- **Markdown copy** — `markdown.ts`. Listed in `(publicLayer)/_widgets/index.tsx` and `_widgets/markdown.ts`.
- **Replaced by** the element's own home: its agent removes the widget from the home's body when it builds the real page.

## The iPhone (915-11)

`phone.client.tsx` draws an iPhone on the right of a wide stage (from 1280 px): its centre and the genie's on the middle of the first
screen (Roma 4343), turned with its right edge nearer, a shadow on the floor, leaning towards the visitor on hover with a glare across the
glass — CSS only. Under it a choice of two screens, one at a time, «Core app» by default (Roma 4348):
- `phone-screen-core.webp` — the core's Pult (`/api/node/tg-app?lang=en`), its real markup with SAMPLE data (no person's account), dark;
- `phone-screen-project.webp` — this template's own Mini App (`/en/tg/projects`, dark): the menu open over «Projects», «Projects»
  unfolded, the red, orange and green counts of sample matters added on the stand and removed after.
Both 390×844 at 3×, resized to 780 px wide. Telegram's bar, the status bar and the choice's labels are `hello.phone` of the page data —
English in every language (Roma 4320). When a Mini App changes, take its picture again the same way — never from someone's data.
