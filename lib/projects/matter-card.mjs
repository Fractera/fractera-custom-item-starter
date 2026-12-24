// THE MATTER'S CARD, MADE AND SENT (971-2; core step 1011-6 — one road for the agent's `projects reply` and for the planner, who has no agent at hand): its place in words — section › group › item ›
// folders —, its numbers, the gist and the picture; sent, kept in the matter's talk, the earlier cards of it gone (one matter — one card, 972-7), its cover asked for when it has none.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { coverStep } from '../covers/step.mjs'
import { renderSnippet } from '../snippet/render.mjs'
import { readItems, treeDir } from '../../app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs'
import { listArtifacts } from './artifacts.mjs'
import { labelOf } from './build-card.mjs'
import { fileHref } from './clock.mjs'
import { matterCover } from './covers.mjs'
import { cardRowsOf, feedCardOf } from './feed-card.mjs'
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
  const node = await getNode(sql, id), { section, levels } = await levelsOf(sql, node, { root, lang })
  const { caption, buttons } = feedCardOf({ lang, section, levels, created: Number(node.created_at), steps: (await listEvents(sql, id)).length, model: run.model ?? null, effort: run.effort ?? null, gist, answer: text, chatHref: fileHref(node, lang), artifacts: await listArtifacts(sql, id) })
  const photo = await renderSnippet({ title: node.title, description: '', picture: picture === undefined ? await coverPicture(sql, env, id) : picture, root, label: labelOf('matter', lang) })
  return { photo, caption, buttons }
}
/** 971-4: the matter's drawn cover from the storage, or null — no cover yet, no storage, or it did not answer (the card keeps its words). */
export async function coverPicture(sql, env, id) {
  const media = (await matterCover(sql, id).catch(() => null))?.media, storage = media ? storageFor(env) : null
  return storage ? storage.get(media).catch(() => null) : null
}

/** The card into this chat, kept, the only one of its matter. → { ok, detail } @param {{ env: Record<string, string | undefined>, root: string, lang: string, fetchImpl?: typeof fetch }} at @param {{ id: string, chat: string, text: string, gist: string }} c */
export async function sendMatterCard(sql, { env, root, lang, fetchImpl = fetch }, { id, chat, text, gist }) {
  const card = await matterCardOf(sql, { env, root, lang }, id, { text, gist }), c = await sendCard(env, { chat, ...card }, fetchImpl)
  if (!c.ok) return { ok: false, detail: String(c.detail) }
  const k = await keepReply(sql, { files: [id], chat, messageId: c.messageId, text, gist, card: true, rows: cardRowsOf(card.buttons) })
  if (!k.error) await leaveOneCard(sql, env, { file: id, chat, keep: c.messageId, lang }, fetchImpl).catch(() => null)
  await coverStep(sql, { id, title: (await getNode(sql, id)).title }, { env, root, fetchImpl }).catch(() => null)
  return { ok: true, detail: String(c.detail) }
}
