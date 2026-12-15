// A MATTER'S START IS THE PERSON'S CHOICE (node step 972; Roma, 2026-12-15, Telegram 1437: «при заведении дела нужно проанализировать и
// проконсультироваться с пользователем … Кнопки: в работу, в план, диалог»; 1446: «вывести Telegram приложение в котором нет ничего кроме
// этого одного единственного сообщения»; 1456: «для каждого из ответов … кнопку … уточнить подробности?»). At a matter's birth the agent's
// answer carries one web_app button per new matter, «<section emoji> <title> — уточнить»; it opens the Mini App's one-message window
// (`tg/choice/<id>`) with the matter retold — what the agent does without the person · what it needs from them — and three choices,
// «В работу / Позже / Обсудить», the recommended one marked. One row per file in `tg_node_choices`: the retold words, the agent's
// recommendation, when it was asked, and — once the person pressed — what they chose and when. This file is the table's only writer.
// 🔒 The choice is the person's press only (the window's door, 972-3); an agent's command never writes `chosen`.
import { getNode, isId, nowUnix } from './threads.mjs'
import { SECTION_EMOJI } from './feed-card.mjs'

/** The three choices, in the order the window shows them. */
export const CHOICES = ['work', 'later', 'talk']
export const RETOLD_MAX = 600
const LABEL_MAX = 60   // telegram.mjs clips a label at 60 — the suffix must survive it

const WORDS = {
  ru: { clarify: 'уточнить', start: 'Начать работу по делу', chose: { work: 'Выбрано: в работу', later: 'Выбрано: позже — {when}', talk: 'Выбрано: обсудить' } },
  en: { clarify: 'clarify', start: 'Start the work on the matter', chose: { work: 'Chosen: start now', later: 'Chosen: later — {when}', talk: 'Chosen: discuss' } },
}

/** The words of a press for the matter's history and of its «later» step, in this language. Pure. */
export function choiceWords(lang, chosen, when = '') {
  const w = WORDS[lang] ?? WORDS.en
  return { said: w.chose[chosen].replace('{when}', when), step: w.start }
}

const clean = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** Why this choice cannot be kept, in words — or null. Pure. */
export function choiceRefusal({ retold, recommend }) {
  if (!String(retold ?? '').trim()) return 'no retold words: what you do without them · what you need from them'
  if (!CHOICES.includes(recommend)) return `--recommend is one of ${CHOICES.join(' | ')}`
  return null
}

/** The choice row of a node, or null. */
export async function matterChoice(sql, node) {
  const [r] = await sql('SELECT node, retold, recommend, asked_at, chosen, chosen_at FROM tg_node_choices WHERE node = ?', [node])
  return r ?? null
}

/** The window's view of a matter: the file and its choice row together, or null — no such file, or no choice asked for it. */
export async function choiceOf(sql, id) {
  if (!isId(id)) return null
  const node = await getNode(sql, id)
  if (!node || node.kind !== 'file') return null
  const c = await matterChoice(sql, id)
  if (!c) return null
  return { id: node.id, project: node.project, title: node.title, state: node.state, retold: c.retold, recommend: c.recommend, chosen: c.chosen ?? null }
}

/** Is the choice still the person's to make? A row asked and not chosen. Pure. */
export const choiceOpen = (row) => Boolean(row && !row.chosen)

/**
 * The agent's retelling kept at the matter's birth. Asked again before the person chose — the words and the recommendation are replaced;
 * after they chose — refused: their press stands. → { kept: true } | { kept: false, reason }
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ node: string, retold: string, recommend: string }} c
 */
export async function keepChoice(sql, { node, retold, recommend }, now = nowUnix()) {
  const why = choiceRefusal({ retold, recommend })
  if (why) return { kept: false, reason: why }
  const old = await matterChoice(sql, node)
  if (old?.chosen) return { kept: false, reason: `the person already chose «${old.chosen}» — their press stands` }
  await sql(`INSERT INTO tg_node_choices (node, retold, recommend, asked_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(node) DO UPDATE SET retold = excluded.retold, recommend = excluded.recommend, asked_at = excluded.asked_at WHERE tg_node_choices.chosen IS NULL`,
  [node, clean(retold, RETOLD_MAX), recommend, now])
  return { kept: true }
}

/**
 * The person's press kept — only while the choice is still theirs, so two presses never both win. → { ok: true } | { ok: false, code }:
 * `no-choice` — no row; `chosen` — a press stands already (its word in `chosen`).
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ node: string, chosen: string }} c
 */
export async function chooseStart(sql, { node, chosen }, now = nowUnix()) {
  if (!CHOICES.includes(chosen)) return { ok: false, code: 'bad-choice' }
  const row = await matterChoice(sql, node)
  if (!row) return { ok: false, code: 'no-choice' }
  if (row.chosen) return { ok: false, code: 'chosen', chosen: row.chosen }
  await sql('UPDATE tg_node_choices SET chosen = ?, chosen_at = ? WHERE node = ? AND chosen IS NULL', [chosen, now, node])
  const after = await matterChoice(sql, node)
  return after?.chosen === chosen ? { ok: true } : { ok: false, code: 'chosen', chosen: after?.chosen ?? null }
}

/**
 * The button into the choice window: «<section emoji> <title> — уточнить»; the title is cut so the suffix survives Telegram's 60. Pure.
 * @param {{ lang?: string, section?: string | null, title: string, id: string }} m
 */
export function choiceButtonOf({ lang = 'en', section = null, title, id }) {
  const w = WORDS[lang] ?? WORDS.en
  const emoji = SECTION_EMOJI[section ?? ''] ?? '📁'
  const tail = ` — ${w.clarify}`
  const room = LABEL_MAX - emoji.length - 1 - tail.length   // UTF-16 units, as telegram.mjs clips
  return { label: `${emoji} ${clean(title, room)}${tail}`, href: `/${lang}/tg/choice/${id}` }
}
