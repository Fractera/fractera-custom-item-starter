// THE MATTER AT THIS MINUTE, IN THE RUN'S TASK (core step 993-10, item 8; the owner of the node, 2026-12-21, Telegram 3486: «инструкция в
// Хайко … минимально … а действия реализовывать в основном за счёт функции скриптов»). Every run of a matter's executor began with one
// tool turn of its own — `projects -- brief` and `chat -- load` — before a word: a model's turn spent on what code reads in milliseconds.
// Code now reads both at the minute the run is asked and puts them into its task, right after the run's own words; the executor's pack
// says: the matter is there — start from it; none (an older element) — read them as before. A reader only, no model.
import { wallOf } from '../clock.mjs'
import { loadChat } from '../chat/store.mjs'
import { briefOf, getNode, listEvents, pathOf } from '../projects/threads.mjs'

export const NOW_HEAD = '⟦matter now⟧'
export const TALK_LIMIT = 12
/** The core refuses a run's text over 20 000 characters (`matter-run.cjs` MAX_TEXT): the insert never pushes a task over this. */
export const TEXT_MAX = 19_000
const LINE_MAX = 400

const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const when = (ms) => (Number.isFinite(Number(ms)) && Number(ms) > 0 ? wallOf(new Date(Number(ms))) : '')

/** One message of the talk as one line: who, when (on the person's clock), its words, each file with the command that opens it (its part's index). Pure. */
export function talkLine(m) {
  const who = m?.role === 'user' ? 'person' : String(m?.metadata?.author ?? m?.role ?? 'agent')
  const words = []
  const files = []
  for (const [i, p] of (Array.isArray(m?.parts) ? m.parts : []).entries()) {
    if (p?.type === 'text' && p.text) words.push(p.text)
    else if (p?.type === 'file') files.push(`[${clip(p.filename ?? 'file', 60)} ${p.mediaType ?? ''} — npm run chat -- file --message ${m.id} --idx ${i}]`)
  }
  const at = when(m?.metadata?.at)
  return `- ${who}${at ? ` ${at}` : ''}: ${clip(words.join(' '), LINE_MAX) || '(no words)'}${files.length ? ` ${files.join(' ')}` : ''}`
}

/**
 * The insert for one matter's run: its brief (912-3 — card, gist, next, open and last steps) and the last lines of its talk, oldest
 * first; '' when the id is no file of this element. Throws only what the database throws.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {string} chat the matter's id (its file and its chat)
 * @param {{ limit?: number }} [opts]
 */
export async function matterNow(sql, chat, { limit = TALK_LIMIT } = {}) {
  const node = await getNode(sql, chat)
  if (!node || node.kind !== 'file') return ''
  const events = await listEvents(sql, node.id)
  const above = (await pathOf(sql, node.id)).slice(0, -1).map((p) => p.title)
  const brief = briefOf({ node, events, place: [node.project, ...above].join(' › '), focus: null })
  let talk = []
  try { talk = (await loadChat(sql, node.id, { limit })).messages } catch { /* no talk kept yet */ }
  return [
    `${NOW_HEAD} read by code at the minute of this run — start from it, never read the matter or the talk again for it:`,
    `The matter: ${brief}`,
    talk.length ? `Its talk, the last ${talk.length} message(s), oldest first:\n${talk.map(talkLine).join('\n')}` : 'Its talk: no message yet.',
  ].join('\n')
}

/** The run's task with the insert after its own words — or as it was: a cover, no such file, the database silent, the text too long. */
export async function withNow(sql, chat, text) {
  try {
    const now = await matterNow(sql, chat)
    return now && text.length + now.length + 2 <= TEXT_MAX ? `${text}\n\n${now}` : text
  } catch { return text }
}
