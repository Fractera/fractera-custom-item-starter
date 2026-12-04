// The contract of an ARTIFACT tool and the Markdown kind's pure rules (node step 912-7; Roma, Telegram 3614: «Макеты для артефакта тоже
// должны создаваться как инструменты … в комплекте ты сделаешь Марк Даун артефакт с возможностью установки изображения»).
// An artifact is DATA of an element (a row: its file, the tool that draws it, a title and a body); the tool only draws it and never
// knows where the row came from. Every artifact tool of every element takes the same props — the element's screen picks the tool by
// the row's `tool` and hands it these, so a kind born later in an element plugs in without a line of the screen changed.

/** One artifact as the screen hands it to its tool. `body` is the tool's own format — Markdown for this one. */
export type ArtifactView = { id: string; tool: string; version: string; title: string; body: string; updatedAt: number }

/** The props of every artifact tool. `mediaUrl` — the element's own (locked) door for a picture of its storage; without it a picture
 *  shows only its words. */
export type ArtifactProps = { artifact: ArtifactView; lang: string; mediaUrl?: (id: string) => string; className?: string }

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
