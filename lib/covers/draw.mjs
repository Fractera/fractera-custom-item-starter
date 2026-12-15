// THE COVER'S DRAWING → ITS PICTURE, AND THE RUN THAT DRAWS IT (node step 971-4; Roma, 2026-12-15, Telegram 1322: «Генерировать картинку,
// схематическую использовать для обложки и снипета, чтобы создавать узнаваемую карточку. Пусть это происходит в момент создания дела.»).
// The matter's own agent draws the cover as SVG code by `rule.md` with its three examples, in a run of its own the core starts (`why:
// 'cover'` — never the matter's conversation, never the face). This file checks that the code is only a drawing and renders it to the PNG
// the storage keeps (480×630 — the snippet's right 40 %).
// 🔒 A drawing only: no script, no outside or local file, no embedded picture, no text. The SVG is rendered here by sharp and never kept
// or served as SVG — opened by its address it would run on this site.
import sharp from 'sharp'
import { PICTURE_WIDTH, SNIPPET_HEIGHT } from '../snippet/render.mjs'

// 972-7: the run's task lives beside (`task.mjs`, words only) — a step of the server asks for a cover without loading sharp
export { coverTask } from './task.mjs'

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
