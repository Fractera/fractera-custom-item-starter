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
import { bump, getNode, isId, newId, nowUnix } from './threads.mjs'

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

/** A row of tg_artifacts → the artifact. */
export function artifactOf(row) {
  if (!row) return null
  return { id: row.id, thread: row.thread, tool: row.tool, version: row.version, title: row.title, body: row.body ?? '', created_at: row.created_at, updated_at: row.updated_at }
}

/** A file's artifacts without their bodies, the freshest first — what «Артефакты» lists. */
export async function listArtifacts(sql, thread) {
  if (!isId(thread)) return []
  return (await sql('SELECT id, thread, tool, version, title, created_at, updated_at FROM tg_artifacts WHERE thread = ? ORDER BY updated_at DESC, id DESC', [thread]))
    .map((r) => ({ ...artifactOf(r), body: undefined }))
}

/** One artifact with its body, or null. */
export async function getArtifact(sql, id) {
  if (!isId(id)) return null
  return artifactOf((await sql('SELECT * FROM tg_artifacts WHERE id = ?', [id]))[0])
}

/** The storage ids of an artifact's pictures. */
export async function mediaOf(sql, id) {
  return (await sql('SELECT media FROM tg_artifact_media WHERE artifact = ?', [id])).map((r) => r.media)
}

/** The artifact a picture of the storage belongs to, or null — the open media route refuses it, the Mini App's door shows it. */
export async function artifactOfMedia(sql, media) {
  if (typeof media !== 'string' || !MEDIA_ID.test(media)) return null
  return (await sql('SELECT artifact FROM tg_artifact_media WHERE media = ?', [media]))[0]?.artifact ?? null
}

/** A new artifact of a file, or a new body of one (`id`): its kind never changes — another kind is another artifact. `media` — the
 *  storage ids its body holds now; the ones it held before and holds no more come back as `dropped`, for the caller to delete. */
export async function writeArtifact(sql, input) {
  const file = await getNode(sql, input.thread)
  if (!file || file.kind !== 'file') throw new Error(`no file «${String(input.thread ?? '').slice(0, 40)}» — an artifact belongs to a file of the tree`)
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
    if (!old || old.thread !== file.id) throw new Error(`no artifact «${String(id).slice(0, 40)}» of this file`)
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
  for (const m of fresh) await sql('INSERT INTO tg_artifact_media (media, artifact) VALUES (?, ?)', [m, id])
  const dropped = before.filter((m) => !media.includes(m))
  for (const m of dropped) await sql('DELETE FROM tg_artifact_media WHERE media = ?', [m])
  // the file rises in «Новые» with its result; its card is the same, so the mirror owes nothing
  await sql('UPDATE tg_nodes SET last_event = MAX(last_event, ?) WHERE id = ?', [at, file.id])
  await bump(sql, file.parent, at)
  return { id, thread: file.id, project: file.project, dropped }
}

/** An artifact removed with its pictures' rows; their storage ids come back for the caller to delete from the storage. */
export async function dropArtifact(sql, id) {
  const old = await getArtifact(sql, id)
  if (!old) throw new Error(`no artifact «${String(id ?? '').slice(0, 40)}»`)
  const media = await mediaOf(sql, id)
  await sql('DELETE FROM tg_artifact_media WHERE artifact = ?', [id])
  await sql('DELETE FROM tg_artifacts WHERE id = ?', [id])
  return { id, thread: old.thread, title: old.title, media }
}
