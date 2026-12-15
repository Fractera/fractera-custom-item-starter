// A MATTER'S DRAWN COVER (node step 971-4; Roma, 2026-12-15, Telegram 1322: «…чтобы создавать узнаваемую карточку. Пусть это происходит в
// момент создания дела»). One row per file of the tree in `tg_node_covers`: the storage id of its picture (the PNG of the drawn SVG,
// `lib/covers/draw.mjs`), the model that drew it, when it was asked and when drawn. This file is the table's only writer; the drawing
// rule and its examples — `lib/covers/`; the cover run itself — the core's matter executor, `why: 'cover'`.
// 🔒 The cover is the person's data like the matter itself: the open media route refuses it (`isCoverMedia`); the card, the snippet and
// the Mini App's locked doors show it.
// 🔒 One run per matter: the ask is marked before the run is submitted; a cover asked and not drawn is asked again only after an hour (a
// run cut by a restart or refused is not lost for good) and never twice in a row.
import { nowUnix } from './threads.mjs'

/** A cover asked and not drawn is asked again only after this long. */
export const ASK_AGAIN_S = 60 * 60

/** The cover row of a node, or null. */
export async function matterCover(sql, node) {
  const [r] = await sql('SELECT node, media, model, asked_at, drawn_at FROM tg_node_covers WHERE node = ?', [node])
  return r ?? null
}

/** Pure: does this matter need a cover run now? No row — yes; drawn — never; asked and not drawn — only an hour later. */
export function needsCover(row, now = nowUnix()) {
  if (!row) return true
  if (row.media) return false
  return !row.asked_at || now - Number(row.asked_at) >= ASK_AGAIN_S
}

/**
 * The trigger of a matter's answer: no cover and no fresh ask → the ask is marked, then `submit()` hands the run to the core; a refused
 * submit takes the ask back, so the next answer asks again. → { asked: false } | { asked: true, ok, queued?, reason? }
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} node
 * @param {() => Promise<{ ok: boolean, queued?: number, reason?: string }>} submit
 */
export async function askCover(sql, node, submit, now = nowUnix()) {
  if (!needsCover(await matterCover(sql, node), now)) return { asked: false }
  await sql('INSERT INTO tg_node_covers (node, asked_at) VALUES (?, ?) ON CONFLICT(node) DO UPDATE SET asked_at = excluded.asked_at WHERE tg_node_covers.media IS NULL', [node, now])
  let r
  try { r = await submit() } catch (e) { r = { ok: false, reason: String(e?.message ?? e) } }
  if (!r?.ok) await sql('DELETE FROM tg_node_covers WHERE node = ? AND media IS NULL', [node])
  return { asked: true, ok: Boolean(r?.ok), ...(r?.queued ? { queued: r.queued } : {}), ...(r?.ok ? {} : { reason: String(r?.reason ?? 'refused') }) }
}

/**
 * The drawn cover kept: the code checked and rendered, the PNG put into the storage, the row written, the picture it replaced dropped.
 * → { media, png, dropped } — or throws with the reason in words (nothing is written then).
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ put: (bytes: Buffer, name: string, type: string) => Promise<string>, drop: (id: string) => Promise<boolean> }} storage
 * @param {{ node: string, svg: string, model?: string | null }} cover
 */
export async function keepCover(sql, storage, { node, svg, model = null }, now = nowUnix()) {
  // the drawing's code (sharp, the snippet's fonts) is loaded only here: the open media route imports this file for `isCoverMedia`
  const { coverPng, svgRefusal } = await import('../covers/draw.mjs')
  const why = svgRefusal(svg)
  if (why) throw new Error(`not a cover: ${why} — draw it again by lib/covers/rule.md`)
  let png
  try { png = await coverPng(svg) } catch (e) { throw new Error(`the drawing does not render (${String(e?.message ?? e).slice(0, 160)}) — draw it again`) }
  const media = await storage.put(png, `cover-${node}.png`, 'image/png')
  const old = await matterCover(sql, node)
  await sql(`INSERT INTO tg_node_covers (node, media, model, asked_at, drawn_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(node) DO UPDATE SET media = excluded.media, model = excluded.model, drawn_at = excluded.drawn_at`, [node, media, model, old?.asked_at ?? null, now])
  const dropped = old?.media && old.media !== media ? old.media : null
  if (dropped) await storage.drop(dropped).catch(() => false)
  return { media, png, dropped }
}

/** 971-5 (Roma 1325: «…единый стандарт для сниппета что будет выглядеть гораздо интереснее чем вставлять картинки пользователей и
 *  превращать это в кашу»): the picture of an artifact's card in a messenger is its MATTER's drawn cover — never a picture of its body;
 *  no cover yet → null, the words alone. `get(media)` reads the storage (the element's key). Asked only for an artifact that is public.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 *  @param {string} artifact @param {(media: string) => Promise<Buffer | null>} get */
export async function artifactCover(sql, artifact, get) {
  const [a] = await sql('SELECT thread FROM tg_artifacts WHERE id = ?', [artifact])
  const media = a?.thread ? (await matterCover(sql, String(a.thread)))?.media : null
  return media ? get(String(media)) : null
}

/** Is this storage id a matter's cover? The open media route refuses it. */
export async function isCoverMedia(sql, media) {
  if (typeof media !== 'string' || !media) return false
  const [r] = await sql('SELECT node FROM tg_node_covers WHERE media = ?', [media])
  return Boolean(r)
}
