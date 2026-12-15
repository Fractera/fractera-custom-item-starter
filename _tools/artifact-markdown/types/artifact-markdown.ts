// The contract of an ARTIFACT tool and the Markdown kind's pure rules (node step 912-7; Roma, Telegram 3614: «Макеты для артефакта тоже
// должны создаваться как инструменты … в комплекте ты сделаешь Марк Даун артефакт с возможностью установки изображения»).
// An artifact is DATA of an element (a row: its file, the tool that draws it, a title and a body); the tool only draws it and never
// knows where the row came from. Every artifact tool of every element takes the same props — the element's screen picks the tool by
// the row's `tool` and hands it these, so a kind born later in an element plugs in without a line of the screen changed.

/** One artifact as the screen hands it to its tool. `body` is the tool's own format — Markdown for this one. */
export type ArtifactView = { id: string; tool: string; version: string; title: string; body: string; updatedAt: number }

/** The props of every artifact tool. `mediaUrl` — the element's own (locked) door for a picture of its storage; without it a picture
 *  shows only its words. `article` (1.1.0) — the artifact is the text of a page of its own: its sections are the page's h2, their parts h3,
 *  each with the address a table of contents leads to (`headingsOf`); without it — a document inside another screen, as before. */
export type ArtifactProps = { artifact: ArtifactView; lang: string; mediaUrl?: (id: string) => string; className?: string; article?: boolean }

/** A picture of the element's own storage is written into the body as `media:<the storage's id>`. */
export const MEDIA = "media:"
const ID = /^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/

/** The storage id of a `media:` reference, or null. */
export function mediaIdOf(src: unknown): string | null {
  if (typeof src !== "string" || !src.startsWith(MEDIA)) return null
  const id = src.slice(MEDIA.length)
  return ID.test(id) ? id : null
}

const SAFE = /^(https?|mailto|tel):/i

/** The address a link or a picture may keep: `media:` refs of the element's storage, this site's own paths, anchors, and http(s),
 *  mail and phone links. Everything else — `javascript:`, `data:`, `file:` — becomes empty, so it opens nothing. */
export function keepUrl(url: string): string {
  const u = String(url ?? "").trim()
  if (mediaIdOf(u)) return u
  if (u.startsWith("#") || (u.startsWith("/") && !u.startsWith("//"))) return u
  return SAFE.test(u) ? u : ""
}

/** Where a picture of the body is loaded from: its storage door (`media:`), this site's own path, or nowhere — a picture of another
 *  site is never loaded into the person's screen (it would tell that site who looks), its words stay. */
export function pictureSrc(src: unknown, mediaUrl?: (id: string) => string): string | null {
  const id = mediaIdOf(src)
  if (id) return mediaUrl ? mediaUrl(id) : null
  return typeof src === "string" && src.startsWith("/") && !src.startsWith("//") ? src : null
}

/** A heading of the body as a page's contents name it: 2 — a section, 3 — its part; its words without Markdown, its address on the page
 *  and the line of the (trimmed) body it stands on. */
export type Heading = { level: 2 | 3; text: string; id: string; line: number }

const headingWords = (s: string) =>
  s.replace(/[ \t]+#+[ \t]*$/, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim()
const headingSlug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "")

/** The headings of a body in their order — one list for the contents and for the headings themselves, so an address never misses its
 *  heading. A body that has `#` sections counts from it (`#` is a section, `##` its part), any other — from `##`. A line inside a code
 *  listing is never a heading; two headings of the same words get different addresses. Pure. */
export function headingsOf(body: string): Heading[] {
  const found: { hashes: number; text: string; line: number }[] = []
  let fence = ""
  String(body ?? "").trim().split(/\r?\n/).forEach((raw, i) => {
    const mark = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw)
    if (mark) {
      if (!fence) fence = mark[1]
      else if (mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim()) fence = ""
      return
    }
    const m = fence ? null : /^ {0,3}(#{1,3})[ \t]+(\S.*)$/.exec(raw)
    const text = m ? headingWords(m[2]) : ""
    if (m && text) found.push({ hashes: m[1].length, text, line: i + 1 })
  })
  const top = found.some((h) => h.hashes === 1) ? 1 : 2
  const seen = new Map<string, number>()
  return found.filter((h) => h.hashes - top <= 1).map((h) => {
    const base = headingSlug(h.text) || "section"
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return { level: h.hashes === top ? 2 : 3, text: h.text, id: n > 1 ? `${base}-${n}` : base, line: h.line }
  })
}
