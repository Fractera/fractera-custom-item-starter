// THE COVER'S DRAWING → ITS PICTURE, AND THE RUN THAT DRAWS IT (node step 971-4; Roma, 2026-12-15, Telegram 1322: «Генерировать картинку,
// схематическую использовать для обложки и снипета, чтобы создавать узнаваемую карточку. Пусть это происходит в момент создания дела.»).
// The matter's own agent draws the cover as SVG code by `rule.md` with its three examples, in a run of its own the core starts (`why:
// 'cover'` — never the matter's conversation, never the face). This file checks that the code is only a drawing, renders it to the PNG the
// storage keeps (480×630 — the snippet's right 40 %) and writes that run's task.
// 🔒 A drawing only: no script, no outside or local file, no embedded picture, no text. The SVG is rendered here by sharp and never kept
// or served as SVG — opened by its address it would run on this site.
import sharp from 'sharp'
import { PICTURE_WIDTH, SNIPPET_HEIGHT } from '../snippet/render.mjs'

export const SVG_MAX = 60_000
const FORBIDDEN = [
  [/<script/i, 'a script'],
  [/<foreignObject/i, 'a foreignObject'],
  [/<image\b/i, 'an embedded picture'],
  [/<(text|tspan|textPath)\b/i, 'text — a cover has no words'],
  [/<!(ENTITY|DOCTYPE)/i, 'a DTD or an entity'],
  [/\son[a-z]+\s*=/i, 'an event handler'],
  [/(?:xlink:)?href\s*=\s*["'](?!#)/i, 'a link to a file or an address'],
  [/url\(\s*["']?(?!#)/i, 'a url() that is not a part of this drawing'],
  [/@import/i, 'an @import'],
]

/** null — the code is one drawing; else the reason in words. Pure. */
export function svgRefusal(svg) {
  const s = String(svg ?? '')
  if (!s.trim()) return 'the file is empty'
  if (s.length > SVG_MAX) return `the drawing is ${s.length} characters — at most ${SVG_MAX}`
  if (!/^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]/i.test(s) || !/<\/svg>\s*$/i.test(s)) return 'it is not one <svg>…</svg>'
  for (const [re, what] of FORBIDDEN) if (re.test(s)) return `it holds ${what}`
  return null
}

/** The drawing → PNG 480×630, the part of the snippet a picture takes; throws when sharp cannot read it. */
export const coverPng = (svg) => sharp(Buffer.from(String(svg))).resize(PICTURE_WIDTH, SNIPPET_HEIGHT, { fit: 'cover' }).png().toBuffer()

/**
 * The cover run's task — what it reads, where it writes, the one command that keeps it, the one look and the one redraw.
 * @param {{ id: string, title: string, svg: string }} m  svg — the file the drawing goes to (the element's own data folder)
 */
export function coverTask({ id, title, svg }) {
  return [
    `Draw the cover of the matter «${title}» (${id}). Roma, the owner of Fractera, 2026-12-15 (Telegram 1322): «Генерировать картинку,`,
    'схематическую использовать для обложки и снипета, чтобы создавать узнаваемую карточку. Пусть это происходит в момент создания дела.»',
    'This run only draws: it says nothing to the person and writes nothing into the matter — no reply, no event, no artifact, no message.',
    `1. npm run projects -- brief ${id} — what the matter is about.`,
    '2. Read lib/covers/rule.md and the three examples it names (lib/covers/examples/).',
    `3. Write your drawing — the SVG code only — into ${svg}.`,
    `4. npm run projects -- cover ${id} --svg ${svg} — it keeps the cover, the matter's card in Telegram shows it, and it prints the card's picture.`,
    '5. Open that picture and look at it as a stranger who sees it once, small, in a feed. The topic is not clear at a glance, a shape is',
    '   stray or a word crept in — draw it again ONCE (steps 3 and 4). Then stop.',
  ].join('\n')
}
