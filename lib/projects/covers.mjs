// A MATTER'S DRAWN COVER (node step 971-4; Roma, 2026-12-15, Telegram 1322: «…чтобы создавать узнаваемую карточку. Пусть это происходит в
// момент создания дела»). One row per file of the tree in `tg_node_covers`: the storage id of its picture (the PNG of the drawn SVG,
// `lib/covers/draw.mjs`), the model that drew it, when it was asked and when drawn. This file is the table's only writer; the drawing
// rule and its examples — `lib/covers/`; the cover run itself — the core's matter executor, `why: 'cover'`.
// 🔒 The cover is the person's data like the matter itself: the open media route refuses it (`isCoverMedia`); the card, the snippet and
// the Mini App's locked doors show it.
// 🔒 972-7 (Roma, Telegram 1512: «на любом следующем шаге проверить существуют или нет картинки а потом отрисовать»): every next step of a
// matter asks — drawn → nothing, its run works or waits right now (the core says) → nothing, else → draw it. A run the Claude limit
// refused or a restart cut is made up at the very next step; the old «once an hour» is gone. Where the steps are — `lib/covers/step.mjs`.
import { nowUnix } from './threads.mjs'

/** The core did not say whether the run works (an older core, no answer): an ask this fresh still counts as drawing — a cover takes
 *  about half a minute and may wait behind another run. */
export const ASK_FRESH_S = 5 * 60

/** The cover row of a node, or null. */
export async function matterCover(sql, node) {
  const [r] = await sql('SELECT node, media, model, asked_at, drawn_at FROM tg_node_covers WHERE node = ?', [node])
  return r ?? null
}

/** Pure: does this matter need a cover run now? Drawn — never. Not drawn — yes, unless its run works or waits (`busy`; null — nobody
 *  said: then an ask younger than `ASK_FRESH_S` counts as one). */
export function needsCover(row, { busy = null, now = nowUnix() } = {}) {
  if (!row) return true
  if (row.media) return false
  if (busy !== null) return !busy
  return !row.asked_at || now - Number(row.asked_at) >= ASK_FRESH_S
}

/**
 * The trigger of a matter's step: no cover and no run at work → the ask is marked, then `submit()` hands the run to the core; a refused
 * submit takes the ask back. → { asked: false, drawing? } | { asked: true, ok, queued?, reason? }
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {string} node
 * @param {() => Promise<{ ok: boolean, queued?: number, reason?: string }>} submit
 * @param {{ busy?: () => Promise<boolean | null>, now?: number }} [io]  busy — is a cover run of this matter working or waiting; asked
 *   only when one was asked before and no picture came
 */
export async function askCover(sql, node, submit, { busy = async () => null, now = nowUnix() } = {}) {
  const row = await matterCover(sql, node)
  if (row?.media) return { asked: false }
  if (!needsCover(row, { busy: row?.asked_at ? await busy() : null, now })) return { asked: false, drawing: true }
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

/** 972-7: when the picture of an artifact's card was drawn (its matter's cover), or 0 — the address of a link's picture carries the newer
 *  of the two stamps, so a messenger that saw the link before the picture was drawn asks for it anew. */
export async function artifactCoverAt(sql, artifact) {
  const [r] = await sql('SELECT c.drawn_at AS at FROM tg_artifacts a JOIN tg_node_covers c ON c.node = a.thread WHERE a.id = ? AND c.media IS NOT NULL', [artifact])
  return Number(r?.at) || 0
}

/** Is this storage id a matter's cover? The open media route refuses it. */
export async function isCoverMedia(sql, media) {
  if (typeof media !== 'string' || !media) return false
  const [r] = await sql('SELECT node FROM tg_node_covers WHERE media = ?', [media])
  return Boolean(r)
}
