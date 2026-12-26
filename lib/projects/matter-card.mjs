// THE MATTER'S CARD, MADE AND SENT (971-2; core step 1011-6 — one road for the agent's `projects reply` and for the planner, who has no agent at hand): its place in words — section › group › item ›
// folders —, its numbers, the gist and the picture; sent, kept in the matter's talk, the earlier cards of it gone (one matter — one card, 972-7), its cover asked for when it has none.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { coverStep } from '../covers/step.mjs'
import { renderSnippet } from '../snippet/render.mjs'
import { readItems, treeDir } from '../../app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs'
import { listArtifacts } from './artifacts.mjs'
import { labelOf } from './build-card.mjs'
import { fileHref } from './clock.mjs'
import { matterCover } from './covers.mjs'
import { cardRowsOf, feedCardOf, SECTION_EMOJI } from './feed-card.mjs'
import { leaveOneCard } from './one-card.mjs'
import { storageFor } from './store.mjs'
import { keepReply, sendCard } from './telegram.mjs'
import { getNode, listEvents, pathOf } from './threads.mjs'

/** The sections of the Mini App's Projects, read from the element's folder. @param {string} root */
export function sectionsOf(root) { try { return JSON.parse(readFileSync(join(root, 'app', '[lang]', '(protectedLayer)', 'tg', '_data', 'projects.json'), 'utf8')).sections ?? [] } catch { return [] } }
/** Every item a new matter may live in, `<group>/<item>`; a hand of its own (`elements`) is designed, never planned. @param {string} root */
export const treeOf = (root) => sectionsOf(root).filter((s) => s.slug !== 'elements').flatMap((s) => (s.groups ?? []).flatMap((g) => readItems(treeDir(root), s.slug, g.slug).map((i) => `${g.slug}/${i.slug}`)))
const titleIn = (t, lang) => (typeof t === 'string' ? t : t?.[lang] ?? t?.en ?? Object.values(t ?? {}).find(Boolean) ?? '')

/** Where a matter stands, in words, from its section down. → { section, levels } */
export async function levelsOf(sql, node, { root, lang }) {
  const [g, i] = String(node.project).split('/'), section = sectionsOf(root).find((s) => (s.groups ?? []).some((x) => x.slug === g)) ?? null
  const group = section?.groups.find((x) => x.slug === g) ?? null, item = section ? readItems(treeDir(root), section.slug, g).find((x) => x.slug === i) : null
  return { section: section?.slug ?? '', levels: [titleIn(section?.title, lang), titleIn(group?.title, lang), item ? titleIn(item.title, lang) : i, ...(await pathOf(sql, node.id)).slice(0, -1).map((p) => p.title)].filter(Boolean) }
}

/** @param {{ env: Record<string, string | undefined>, root: string, lang: string }} at @param {{ text: string, gist?: string | null, run?: { model?: string, effort?: string }, picture?: Buffer | null }} c `picture` — given, or read from the storage */
export async function matterCardOf(sql, { env, root, lang }, id, { text, gist = null, run = {}, picture }) {
  const node = await getNode(sql, id), { caption, buttons } = await matterWords(sql, { root, lang }, node, { text, gist, run })
  return { photo: await matterPhoto(sql, { env, root, lang }, node, picture), caption, buttons }
}
/** The words and the keys of the card: `caption` for Telegram, `head` for a screen of the Mini App. 🔒 One maker for both (Roma, 2026-12-24, Telegram 4362: the matter's card is one, in Projects and in the plan). */
export async function matterWords(sql, { root, lang }, node, { text = '', gist = null, run = {}, plan = null } = {}) {
  const [n] = await sql("SELECT COUNT(*) AS n FROM tg_events WHERE matter = ? AND state NOT IN ('cancelled', 'replaced')", [node.id]).catch(() => []), events = Number(n?.n ?? 0)
  const { section, levels } = await levelsOf(sql, node, { root, lang })
  return feedCardOf({ lang, section, levels, created: Number(node.created_at), steps: events ? 0 : (await listEvents(sql, node.id)).length, ...(events ? { events } : {}), ...(plan ? { plan } : {}), model: run?.model ?? null, effort: run?.effort ?? null, gist, answer: text, chatHref: fileHref(node, lang), artifacts: await listArtifacts(sql, node.id) })
}
/** Its photo: the title, beside it the drawn cover. */
export const matterPhoto = async (sql, { env, root, lang }, node, picture = undefined) => renderSnippet({ title: node.title, description: '', picture: picture === undefined ? await coverPicture(sql, env, node.id) : picture, root, label: labelOf('matter', lang) })
/** Where the Mini App takes that photo; another title or another cover is another address, so a phone keeps each for good. */
export async function photoHref(sql, node, href) {
  const media = (await matterCover(sql, node.id).catch(() => null))?.media ?? 'none'
  return `/${href}/tg/api/artifact?card=${node.id}&v=${createHash('sha256').update(`${media} ${node.title}`).digest('hex').slice(0, 12)}`
}
/** core step 1016: how matters show themselves on a small card — the title, the drawn cover by its address in the Mini App, without one the sign of the section. Read at once for all of them. → by their ids
 * @param {{ id: string, title: string, project: string }[]} nodes @param {{ root: string, href: string }} at `href` — the language of the Mini App's addresses @returns {Promise<Record<string, { title: string, picture: string | null, sign: string }>>} */
export async function facesOf(sql, nodes, { root, href }) {
  if (!nodes.length) return {}
  const covers = new Map((await sql(`SELECT node, media FROM tg_node_covers WHERE media IS NOT NULL AND node IN (${nodes.map(() => '?').join(', ')})`, nodes.map((n) => n.id)).catch(() => [])).map((c) => [c.node, String(c.media)])), sections = sectionsOf(root)
  const signOf = (project) => { const g = String(project).split('/')[0]; return SECTION_EMOJI[sections.find((s) => (s.groups ?? []).some((x) => x.slug === g))?.slug] ?? '📁' }
  return Object.fromEntries(nodes.map((n) => [n.id, { title: n.title, picture: covers.has(n.id) ? `/${href}/tg/api/artifact?media=${encodeURIComponent(covers.get(n.id))}` : null, sign: signOf(n.project) }]))
}
/** 971-4: the matter's drawn cover from the storage, or null — no cover yet, no storage, or it did not answer (the card keeps its words). */
export async function coverPicture(sql, env, id) {
  const media = (await matterCover(sql, id).catch(() => null))?.media, storage = media ? storageFor(env) : null
  return storage ? storage.get(media).catch(() => null) : null
}

/** The card into this chat, kept, the only one of its matter. → { ok, detail } @param {{ env: Record<string, string | undefined>, root: string, lang: string, fetchImpl?: typeof fetch }} at @param {{ id: string, chat: string, text: string, gist: string, run?: { model?: string, effort?: string } | null }} c */
export async function sendMatterCard(sql, { env, root, lang, fetchImpl = fetch }, { id, chat, text, gist, run = null }) {
  const card = await matterCardOf(sql, { env, root, lang }, id, { text, gist, run: run ?? {} }), c = await sendCard(env, { chat, ...card }, fetchImpl)
  if (!c.ok) return { ok: false, detail: String(c.detail) }
  const k = await keepReply(sql, { files: [id], chat, messageId: c.messageId, text, gist, card: true, rows: cardRowsOf(card.buttons) })
  if (!k.error) await leaveOneCard(sql, env, { file: id, chat, keep: c.messageId, lang, root }, fetchImpl).catch(() => null)
  await coverStep(sql, { id, title: (await getNode(sql, id)).title }, { env, root, fetchImpl }).catch(() => null)
  return { ok: true, detail: String(c.detail) }
}
