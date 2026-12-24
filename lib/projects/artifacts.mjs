// THE ARTIFACTS OF A FILE (node step 912-7; Roma, Telegram 3614: «Нажатие на артефакт покажет результат тех случаях которых он
// существует во всех остальных случаях будет показан просто диалог»; 3569: «артефакты имеющие каждый свой адрес в сети»).
// An artifact is the RESULT of a file (a chat) of the Mini App's Projects — a comparison, a draft, a plan — drawn by an artifact TOOL of
// this element: a tool whose card says `"artifact": true` (the kit's `artifact-markdown`, or a kind this element bore itself). It is
// DATA: a new artifact of a kind the element has needs no build; a new KIND is a tool — code, and a build said to the person first.
// Its address: /<lang>/tg/projects/<group>/<item>/<file>/<artifact>. This file is the only writer of `tg_artifacts` and
// `tg_artifact_media`; the agent's command and the element's server pass it their SQL executor.
// 🔒 A PICTURE of an artifact lives in this element's storage — uploaded with its own key and the storage's default visibility, the only
// one its owner can read back (measured 912-7: `private` is unreadable even by its owner). Its storage id is kept here, and that row is
// what keeps it out of the element's open media route (`app/api/media/[id]/file`): only the Mini App's locked door shows it.
// 968-G1a-1 (Roma, Telegram 1168, 1288, 1295: «публичный артефакт предполагает создание структуры оптимизированной для поискового
// продвижения … сниппет, заголовок описание»): every artifact has a page of its own on the element's SITE — /<lang>/artifacts/<id>. It
// is private until the PERSON presses «Сделать публичным» (`setPublic`, the Mini App's door; the agent's command never calls it). What a
// stranger reads first — the description — its language and the moment it was opened live in `tg_artifact_pages`; no row or no
// `public_at` = private. The pictures follow the page: public — the open media route serves them, private — only the locked door.
// 975 (Roma, Telegram 1536: «чтобы артефакт был устроен также как у нас устроен блог … заканчиваться это все должно … вопрос ответ»): an
// artifact is an article of the site — its questions with their answers and its search words live in `tg_artifact_articles`; no row or an
// empty list = no questions (a letter has none), and the page then shows neither the section nor its markup.
import { DESCRIPTION_MAX, firstWords, plainText } from '../artifacts/text.mjs'
import { bump, getNode, isId, newId, nowUnix } from './threads.mjs'

export { DESCRIPTION_MAX, firstWords, plainText }

/** The longest body and title an artifact keeps (a Markdown report with tables fits many times over). */
export const BODY_MAX = 200_000
export const TITLE_MAX = 160
/** How a picture of the element's storage is written into a body. */
export const MEDIA = 'media:'
const MEDIA_ID = /^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/
/** The picture files an artifact takes, by their extension — never SVG: opened by its address it would run a script on this site. */
export const PICTURE_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }
export const PICTURE_MAX = 10 * 1024 * 1024
/** 916: a step's video — the formats a phone's WebView plays; at most 50 MB (Telegram gives a bot at most 20 MB). */
export const VIDEO_TYPES = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' }
export const VIDEO_MAX = 50 * 1024 * 1024
/** 916: the type of a step's media file by its extension, or null — neither a photo nor a video. */
export const stepMediaType = (path) => {
  const ext = String(path).split('.').pop()?.toLowerCase() ?? ''
  return PICTURE_TYPES[ext] ?? VIDEO_TYPES[ext] ?? null
}

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** The storage id of a `media:` address, or null. */
export const mediaIdOf = (src) => (typeof src === 'string' && src.startsWith(MEDIA) && MEDIA_ID.test(src.slice(MEDIA.length)) ? src.slice(MEDIA.length) : null)

/** The body with its code (fenced listings and inline spans) blanked out, index for index — a picture written inside code is its text. */
function outsideCode(body) {
  const blank = (m) => m.replace(/[^\n]/g, ' ')
  return body.replace(/^(```|~~~)[^\n]*\n[\s\S]*?(?:^\1[^\n]*$|(?![\s\S]))/gm, blank).replace(/`[^`\n]*`/g, blank)
}
const PICTURE = /!\[([^\]\n]*)\]\(\s*(<[^>\n]*>|[^\s)]+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g

/** Every picture of a Markdown body, in order: its address as written (`<…>` unwrapped) and where the address stands in the body. */
export function picturesOf(body) {
  const text = String(body ?? '')
  const scan = outsideCode(text)
  const out = []
  for (const m of scan.matchAll(PICTURE)) {
    const raw = text.slice(m.index, m.index + m[0].length).match(/\]\(\s*(<[^>\n]*>|[^\s)]+)/)
    if (!raw) continue
    const at = m.index + text.slice(m.index).indexOf(raw[1])
    const src = raw[1].startsWith('<') ? raw[1].slice(1, -1) : raw[1]
    out.push({ src, start: at, end: at + raw[1].length })
  }
  return out
}

/** The body with some picture addresses replaced (`map`: written address → the new one), everything else as it was. */
export function rewritePictures(body, map) {
  let out = ''
  let from = 0
  for (const p of picturesOf(body)) {
    if (!map.has(p.src)) continue
    out += body.slice(from, p.start) + map.get(p.src)
    from = p.end
  }
  return out + body.slice(from)
}

/** What a picture address of a body asks for: a picture of this element's storage, another site's (refused), or a path to read. */
export function pictureKind(src) {
  if (mediaIdOf(src)) return 'media'
  if (/^(https?:)?\/\//i.test(src) || /^data:/i.test(src)) return 'remote'
  return 'path'
}

/** The first picture of the body that lives in the element's storage — the artifact's face in a messenger's card — or null. */
export const coverOf = (body) => picturesOf(body).map((p) => mediaIdOf(p.src)).find(Boolean) ?? null

/** A row of tg_artifacts → the artifact. */
export function artifactOf(row) {
  if (!row) return null
  return { id: row.id, thread: row.thread, tool: row.tool, version: row.version, title: row.title, body: row.body ?? '', created_at: row.created_at, updated_at: row.updated_at,
    description: row.description ?? '', lang: row.lang ?? '', public_at: row.public_at ?? null, faq: pairsOf(row.faq), keywords: row.keywords ?? '' }
}
/** The kept questions → `[{ q, a }]`; a broken record is no questions. */
function pairsOf(raw) {
  try {
    const list = JSON.parse(raw ?? '[]')
    return Array.isArray(list) ? list.filter((x) => x && typeof x.q === 'string' && typeof x.a === 'string' && x.q && x.a).map(({ q, a }) => ({ q, a })) : []
  } catch { return [] }
}
const WITH_PAGE = 'tg_artifacts a LEFT JOIN tg_artifact_pages p ON p.artifact = a.id'
const WITH_ARTICLE = `${WITH_PAGE} LEFT JOIN tg_artifact_articles r ON r.artifact = a.id`

/** A file's artifacts without their bodies, the freshest first — what «Артефакты» lists. */
export async function listArtifacts(sql, thread) {
  if (!isId(thread)) return []
  return (await sql(`SELECT a.id, a.thread, a.tool, a.version, a.title, a.created_at, a.updated_at, p.description, p.lang, p.public_at FROM ${WITH_PAGE} WHERE a.thread = ? ORDER BY a.updated_at DESC, a.id DESC`, [thread]))
    .map((r) => ({ ...artifactOf(r), body: undefined }))
}

/** One artifact with its body, or null. */
export async function getArtifact(sql, id) {
  if (!isId(id)) return null
  return artifactOf((await sql(`SELECT a.*, p.description, p.lang, p.public_at, r.faq, r.keywords FROM ${WITH_ARTICLE} WHERE a.id = ?`, [id]))[0])
}

/** The artifact for its page on the site: with its body only when it is PUBLIC; private → `{ id, public_at: null }` and not one word of
 *  it (a caller cannot leak what it never got); null — no such artifact. */
export async function artifactForPage(sql, id) {
  const a = await getArtifact(sql, id)
  if (!a) return null
  return a.public_at ? { ...a, description: a.description || firstWords(a.body) } : { id: a.id, public_at: null }
}

/** The matter an artifact belongs to, as its page's head names it (Roma, 2026-12-17, Telegram 2077: «явно написано дело было создано …
 *  количество шагов»): when the matter was made (unix seconds) and how many steps it holds; null — no matter for it. */
export async function artifactMatter(sql, id) {
  const [r] = await sql('SELECT n.created_at AS created_at, (SELECT COUNT(*) FROM tg_thread_events e WHERE e.thread = n.id) AS steps FROM tg_artifacts a JOIN tg_nodes n ON n.id = a.thread WHERE a.id = ?', [id])
  return r ? { createdAt: Number(r.created_at) || 0, steps: Number(r.steps) || 0 } : null
}

/** The public artifacts for the site's maps and its list, the freshest first; `bodies` — with their text and questions (the full machine
 *  copy), else without. */
export async function listPublic(sql, { limit = 5000, bodies = false } = {}) {
  return (await sql(`SELECT a.id, a.tool, a.title, a.updated_at, ${bodies ? 'a.body, r.faq' : "'' AS body"}, p.description, p.lang, p.public_at, c.drawn_at AS cover_at FROM ${bodies ? WITH_ARTICLE : WITH_PAGE} LEFT JOIN tg_node_covers c ON c.node = a.thread AND c.media IS NOT NULL WHERE p.public_at IS NOT NULL ORDER BY a.updated_at DESC, a.id DESC LIMIT ?`, [limit]))
    .map((r) => ({ id: r.id, tool: r.tool, title: r.title, body: r.body ?? '', updated_at: r.updated_at, description: r.description ?? '', lang: r.lang ?? '', public_at: r.public_at, cover_at: Number(r.cover_at) || 0, faq: pairsOf(r.faq) }))
}

/** Open the artifact's page to everybody, or close it again — only on the PERSON's press (the Mini App's door), never by a command of the
 *  agent. `lang` — the language of the page they pressed on, kept when the artifact has none yet. Gives the artifact as it is now. */
export async function setPublic(sql, id, { on, lang = '' }) {
  const a = await getArtifact(sql, id)
  if (!a) throw new Error(`no artifact «${String(id ?? '').slice(0, 40)}»`)
  const at = nowUnix()
  await sql(`INSERT INTO tg_artifact_pages (artifact, description, lang, public_at, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (artifact) DO UPDATE SET description = excluded.description, lang = excluded.lang, public_at = excluded.public_at, updated_at = excluded.updated_at`,
  [a.id, a.description || firstWords(a.body), a.lang || langOf(lang), on ? a.public_at ?? at : null, at])
  return getArtifact(sql, a.id)
}
const langOf = (v) => (/^[a-z]{2}$/.test(String(v ?? '')) ? String(v) : '')

/** The storage ids of an artifact's pictures. */
export async function mediaOf(sql, id) {
  return (await sql('SELECT media FROM tg_artifact_media WHERE artifact = ?', [id])).map((r) => r.media)
}

/** The artifact a picture of the storage belongs to, or null — the open media route refuses it, the Mini App's door shows it. */
export async function artifactOfMedia(sql, media) {
  if (typeof media !== 'string' || !MEDIA_ID.test(media)) return null
  return (await sql('SELECT artifact FROM tg_artifact_media WHERE media = ?', [media]))[0]?.artifact ?? null
}

/** Who may see a picture of the storage: null — no artifact holds it; `public` — its artifact's page is open; else `private`. */
export async function mediaAccess(sql, media) {
  if (typeof media !== 'string' || !MEDIA_ID.test(media)) return null
  const row = (await sql('SELECT m.artifact, p.public_at FROM tg_artifact_media m LEFT JOIN tg_artifact_pages p ON p.artifact = m.artifact WHERE m.media = ?', [media]))[0]
  return row ? (row.public_at ? 'public' : 'private') : null
}

/** A new artifact of a file, or a new body of one (`id`): its kind never changes — another kind is another artifact. `description`
 *  (968-G1a-1) — what a stranger reads under the title; left out of a rewrite, the old one stays. `faq` ([{ q, a }], an empty list — none)
 *  and `keywords` (975) the same: left out (undefined), the kept ones stay. `media` — the
 *  storage ids its body holds now; the ones it held before and holds no more come back as `dropped`, for the caller to delete. */
export async function writeArtifact(sql, input) {
  const file = await getNode(sql, input.thread)
  if (!file || file.kind !== 'file') throw new Error(`no matter «${String(input.thread ?? '').slice(0, 40)}» — an artifact belongs to a matter of the tree`)
  const title = clean(input.title, TITLE_MAX)
  if (!title) throw new Error('an artifact needs its title')
  const body = String(input.body ?? '').replace(/\r\n/g, '\n')
  if (!body.trim()) throw new Error('an artifact needs its body')
  if (body.length > BODY_MAX) throw new Error(`the body is ${body.length} characters — at most ${BODY_MAX}`)
  const tool = clean(input.tool, 80)
  const version = clean(input.version, 20)
  if (!tool || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('an artifact names its tool and the tool\'s version')
  const media = [...new Set((input.media ?? []).filter((m) => MEDIA_ID.test(m)))]
  const at = nowUnix()
  let id = input.id ?? null
  let before = []
  let old = null
  if (id) {
    old = await getArtifact(sql, id)
    if (!old || old.thread !== file.id) throw new Error(`no artifact «${String(id).slice(0, 40)}» of this matter`)
    if (old.tool !== tool) throw new Error(`«${old.title}» is drawn by ${old.tool}; another kind is another artifact`)
    before = await mediaOf(sql, id)
  }
  // checked before anything is written: a picture of another artifact is never taken over (dropping that one would erase it here)
  const fresh = media.filter((m) => !before.includes(m))
  for (const m of fresh) {
    const owner = await artifactOfMedia(sql, m)
    if (owner) throw new Error(`the picture media:${m} belongs to another artifact — give its file again`)
  }
  if (old) {
    await sql('UPDATE tg_artifacts SET title = ?, body = ?, version = ?, updated_at = ? WHERE id = ?', [title, body, version, Math.max(at, old.updated_at + 1), id])
  } else {
    id = newId()
    await sql('INSERT INTO tg_artifacts (id, thread, tool, version, title, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [id, file.id, tool, version, title, body, at, at])
  }
  const description = clean(input.description, DESCRIPTION_MAX) || old?.description || ''
  await sql(`INSERT INTO tg_artifact_pages (artifact, description, lang, public_at, updated_at) VALUES (?, ?, ?, NULL, ?)
    ON CONFLICT (artifact) DO UPDATE SET description = excluded.description, lang = excluded.lang, updated_at = excluded.updated_at`, [id, description, langOf(input.lang) || old?.lang || '', at])
  if (input.faq !== undefined || input.keywords !== undefined || !old) {
    await sql(`INSERT INTO tg_artifact_articles (artifact, faq, keywords, updated_at) VALUES (?, ?, ?, ?)
      ON CONFLICT (artifact) DO UPDATE SET faq = excluded.faq, keywords = excluded.keywords, updated_at = excluded.updated_at`,
    [id, JSON.stringify(input.faq ?? old?.faq ?? []), input.keywords ?? old?.keywords ?? '', at])
  }
  for (const m of fresh) await sql('INSERT INTO tg_artifact_media (media, artifact) VALUES (?, ?)', [m, id])
  const dropped = before.filter((m) => !media.includes(m))
  for (const m of dropped) await sql('DELETE FROM tg_artifact_media WHERE media = ?', [m])
  // the file rises in «Новые» with its result; its card is the same, so the mirror owes nothing
  await sql('UPDATE tg_nodes SET last_event = MAX(last_event, ?) WHERE id = ?', [at, file.id])
  await bump(sql, file.parent, at)
  return { id, thread: file.id, project: file.project, dropped, isPublic: Boolean(old?.public_at) }
}

/** An artifact removed with its pictures' rows; their storage ids come back for the caller to delete from the storage. */
export async function dropArtifact(sql, id) {
  const old = await getArtifact(sql, id)
  if (!old) throw new Error(`no artifact «${String(id ?? '').slice(0, 40)}»`)
  const media = await mediaOf(sql, id)
  await sql('DELETE FROM tg_artifact_media WHERE artifact = ?', [id])
  await sql('DELETE FROM tg_artifact_pages WHERE artifact = ?', [id])
  await sql('DELETE FROM tg_artifact_articles WHERE artifact = ?', [id])
  await sql('DELETE FROM tg_artifacts WHERE id = ?', [id])
  return { id, thread: old.thread, title: old.title, media, wasPublic: Boolean(old.public_at) }
}
