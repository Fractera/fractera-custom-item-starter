// THE ARTIFACTS OF THIS ELEMENT FOR ITS SITE (node step 968-G1a-1; Roma, Telegram 1168: «…app/[lang]/artifacts/<id>», 1295: «публичный
// артефакт предполагает создание структуры оптимизированной для поискового продвижения … сниппет, заголовок описание»). The one reader
// behind four readers: the page `/<lang>/artifacts/<id>`, its machine copy `index.md`, its picture for messengers `snippet.png` and the
// site's maps (the sitemap, llms.txt). It reads through `artifactForPage`, which gives a PRIVATE artifact no word of itself — so nothing
// here can print one by mistake. A database that does not answer throws: an error is never cached as «no such artifact».
// 975: the same reader gives the page its questions, its search words and whether its cover is drawn, and the list `/<lang>/artifacts`.
import "server-only"
import { revalidatePath } from "next/cache"
import { cache } from "react"
import { getAppConfig } from "@/config/app-config"
import { DEFAULT_LANGUAGE, INDEXED_LANGUAGES, SUPPORTED_LANGUAGES } from "@/config/translations/translations.config"
import type { Surface } from "@/lib/aio/surfaces"
import { getPostBodyUi } from "@/lib/content/post-body-ui"
import { chatSql as sql } from "@/lib/chat/server"
import { dataServiceReady, storeHeaders } from "@/lib/fractera/data-service"
import { dataUrl } from "@/lib/microservices/urls"
import { artifactForPage, artifactMatter, listPublic, plainText } from "@/lib/projects/artifacts.mjs"
import { artifactCover, artifactCoverAt } from "@/lib/projects/covers.mjs"
import { isId } from "@/lib/projects/threads.mjs"
import { shownBody } from "./text.mjs"
import type { ArtifactQuestion, ArtifactView } from "./types"

/** The address of an artifact's page without the language, and of the list of the public ones. */
export const ARTIFACTS_PATH = "/artifacts"
export const artifactPath = (id: string) => `${ARTIFACTS_PATH}/${id}`

/** An artifact as its page draws it. `lang` — the language of its words when the site speaks it, else null; `cardAt` (972-7) — when its card
 *  in a messenger changed last: its words, or its matter's picture drawn after them; `cover` (975) — that picture is drawn. */
export type PublicArtifact = ArtifactView & { description: string; lang: string | null; publicAt: number; createdAt: number; cardAt: number; faq: ArtifactQuestion[]; keywords: string; cover: boolean; matter: { createdAt: number; steps: number } | null }
export type ArtifactPage = { open: true; artifact: PublicArtifact } | { open: false }

const spoken = (lang: unknown) => (typeof lang === "string" && (SUPPORTED_LANGUAGES as readonly string[]).includes(lang) ? lang : null)

/** The page of an artifact: open with everything, closed with nothing, null — no such artifact. One read per render. */
export const artifactPage = cache(async (id: string): Promise<ArtifactPage | null> => {
  if (!isId(id)) return null
  const a = await artifactForPage(sql, id)
  if (!a) return null
  if (!("body" in a) || !a.public_at) return { open: false }
  const coverAt = await artifactCoverAt(sql, a.id)
  const matter = await artifactMatter(sql, a.id)
  return {
    open: true,
    artifact: { id: a.id, tool: a.tool, version: a.version, title: a.title, body: shownBody(a), updatedAt: a.updated_at, createdAt: a.created_at, description: a.description, lang: spoken(a.lang), publicAt: a.public_at, cardAt: Math.max(Number(a.updated_at), coverAt), faq: a.faq, keywords: a.keywords, cover: coverAt > 0, matter },
  }
})

/** 971-5 (Roma 1325: «единый стандарт для сниппета … гораздо интереснее чем вставлять картинки пользователей»): the face of a public
 *  artifact's card in a messenger is its MATTER's drawn cover (`artifactCover`), never a person's photo from its body; null — no cover
 *  yet (the words alone), or the storage does not give it. */
export async function coverPicture(artifactId: string): Promise<Buffer | null> {
  if (!dataServiceReady()) return null
  try {
    return await artifactCover(sql, artifactId, async (media: string) => {
      const r = await fetch(`${dataUrl() ?? ""}/media/${encodeURIComponent(media)}/file`, { headers: storeHeaders() })
      return r.ok && /^image\/(png|jpeg|webp|gif)/.test(r.headers.get("content-type") ?? "") ? Buffer.from(await r.arrayBuffer()) : null
    })
  } catch {
    return null
  }
}

/** A public artifact as Markdown for a machine: its title, its description, its text (pictures by their words), its questions (975). */
export const machineText = (a: { tool: string; title: string; description: string; body: string; faq?: ArtifactQuestion[] }, lang: string) =>
  [`# ${a.title}`, "", ...(a.description ? [`> ${a.description}`, ""] : []), a.tool === "artifact-markdown" ? shownBody(a).replace(/!\[([^\]]*)\]\(\s*media:[^)]*\)/g, "$1") : plainText(a.body),
    ...(a.faq?.length ? ["", `## ${getPostBodyUi(lang).faqTitle}`, ...a.faq.flatMap((f) => ["", `### ${f.q}`, "", f.a])] : [])].join("\n")

type Row = { id: string; tool: string; title: string; body: string; description: string; lang: string; updated_at: number; cover_at: number; faq: ArtifactQuestion[] }

/** The public artifacts whose words are in `lang` — a language the site does not speak falls to its default — for the maps. A database
 *  that does not answer leaves the maps without them, said in the log: the rest of the site stays found. */
export async function publicArtifacts(lang: string, opts: { bodies?: boolean; limit?: number } = {}): Promise<Row[]> {
  // a build with no data layer at hand (CI, a first clone) draws the maps without them; the running server fills them in (`revalidate`)
  if (process.env.NEXT_PHASE === "phase-production-build" && !dataServiceReady()) return []
  try {
    return ((await listPublic(sql, opts)) as Row[]).filter((r) => (spoken(r.lang) ?? DEFAULT_LANGUAGE) === lang)
  } catch (err) {
    console.error("[artifacts] the public artifacts are not read for the maps:", err)
    return []
  }
}

/** The same as surfaces of the machine maps: llms.txt names them, llms-full.txt carries the text of the fifty freshest. */
export async function artifactSurfaces(lang: string, full = false): Promise<Surface[]> {
  return (await publicArtifacts(lang, full ? { bodies: true, limit: 50 } : {})).map((r) => ({
    subPath: artifactPath(r.id), title: r.title, description: r.description, section: "articles" as const, body: () => machineText(r, lang),
  }))
}

/** Would search engines find this artifact's page once it is public: the site has its own address, its settings let them in, and the
 *  language of its words is one the owner opened to search. The window that asks the person says it by this answer, never by a hope. */
export function openToSearch(lang: string | null, pageLang: string): boolean {
  const cfg = getAppConfig()
  return Boolean(cfg.url) && cfg.seo.robotsIndex && cfg.seo.indexing === "allow" && INDEXED_LANGUAGES.includes(lang ?? pageLang)
}

/** After a press or a write: the page, its copy and picture in every language and the maps are drawn anew on their next visit. */
export function refreshArtifact(id: string) {
  for (const lang of SUPPORTED_LANGUAGES) {
    for (const tail of ["", "/index.md", "/snippet.png", "/cover.png"]) revalidatePath(`/${lang}${artifactPath(id)}${tail}`)
    revalidatePath(`/${lang}${ARTIFACTS_PATH}`)
    revalidatePath(`/${lang}${ARTIFACTS_PATH}/index.md`)
    revalidatePath(`/${lang}/llms.txt`)
    revalidatePath(`/${lang}/llms-full.txt`)
  }
  for (const map of ["/sitemap.xml", "/llms.txt", "/llms-full.txt"]) revalidatePath(map)
}
