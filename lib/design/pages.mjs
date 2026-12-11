// A project file's design at its own addresses (core step 950-8; Roma, Telegram 530: «готовые дизайны будут храниться в двух маршрутах
// … дизайны собственной страницы и дизайны проектов»). The studio names a file and the pages of its artifacts from THIS element's own
// projects tree, never from a word of the request: an artifact gets a page only as an artifact of that very file — another file's, an
// unknown or a malformed id gets none. Pure, so `scripts/design-studio.test.mjs` runs it; the door feeds it its tree
// (`design/_libs/file-pages.ts`). The address itself is the Mini App's one rule, `fileHref` of `lib/projects/clock.mjs`.
import { fileHref } from '../projects/clock.mjs'

/** A file's id in this element's projects store (`lib/projects/threads.mjs`: lower-case latin and digits). */
const FILE_ID = /^[a-z0-9]{12,40}$/
const FILE_TARGET = /^file:([a-z0-9]{12,40})$/

/** The file of a studio target `file:<id>`, or null — the site's look and anything else are not a file. */
export const fileIdOf = (target) => FILE_TARGET.exec(String(target ?? ''))?.[1] ?? null

/** The file's page in the Mini App — a FILE of the tree with its project; a folder or nothing has none. */
export function filePageOf(node, lang) {
  return node && node.kind === 'file' && FILE_ID.test(String(node.id)) && typeof node.project === 'string' && node.project ? fileHref(node, lang) : null
}

/** `(artifact id) → its page | null` for one file: only the ids among that file's own artifacts. */
export function artifactPages(node, artifacts, lang) {
  const file = filePageOf(node, lang)
  const own = new Set((Array.isArray(artifacts) ? artifacts : []).filter((a) => a && a.thread === node?.id && FILE_ID.test(String(a.id))).map((a) => String(a.id)))
  return (id) => (file && typeof id === 'string' && own.has(id) ? `${file}/${id}` : null)
}

/** 950-6 (Roma 530: «если пользователи задают вопросы связанные с дизайном его отрисовать в соответствующую вкладку»): the agent's
 *  answer about design carries a button onto its canvas — `npm run projects -- reply … --open design | design:site | design:<file id>`.
 *  `design` — the studio, `design:site` — the site's look, `design:<file id>` — that file's designs (`fileNode` from the tree, a FILE).
 *  `{ label, href }` or null — not a studio screen. */
export function studioOpenOf(open, lang, fileNode = null) {
  const o = String(open ?? '')
  const ru = lang === 'ru'
  if (o === 'design') return { label: `🎨 ${ru ? 'Дизайн' : 'Design'}`, href: `/${lang}/design` }
  if (o === 'design:site') return { label: `🎨 ${ru ? 'Облик сайта' : 'The look of the site'}`, href: `/${lang}/design/site` }
  const id = /^design:([a-z0-9]{12,40})$/.exec(o)?.[1]
  if (!id || !fileNode || fileNode.kind !== 'file' || fileNode.id !== id) return null
  return { label: `🎨 ${String(fileNode.title ?? '').slice(0, 48) || (ru ? 'Дизайн файла' : "The file's design")}`, href: `/${lang}/design/projects/${id}` }
}
