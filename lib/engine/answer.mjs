// THE PERSON ANSWERS A QUESTION OF THE ENGINE (core step 1011-6): one press in the window `tg/ask/<question>?v=<the button>`, or their words wherever they say them. The button is named by its number, what it
// means stands with the question: a window that is older than its question presses nothing of another one.
import { hoursFor, valueAt } from './choices.mjs'
import { eventRow, questionRow } from './hand.mjs'
import { pressed, said } from './loop.mjs'

export const isQuestion = (v) => /^[a-z0-9]{8,40}$/.test(String(v ?? ''))
/** @param {import('./hand.mjs').Sql} sql @param {string} id */
export const questionOf = async (sql, id) => (isQuestion(id) ? questionRow((await sql('SELECT q.*, n.title AS matter_title FROM tg_questions q LEFT JOIN tg_nodes n ON n.id = q.matter WHERE q.id = ?', [id]))[0]) : null)

/**
 * The button number `v` of this question. → { ok, label, thinks? } | { ok: false, why: 'gone' | 'answered' | 'no-button' | 'past' | 'no-hour' }
 * @param {{ sql: import('./hand.mjs').Sql, dir: string, env?: Record<string, string | undefined>, lang?: string, zone?: string, person?: { who: string | null, alone: boolean }, now?: Date, day?: any }} at @param {{ question: string, v: number }} press
 */
export async function answer(at, { question, v }) {
  const { sql, dir, lang = 'ru', now = new Date() } = at, q = await questionOf(sql, question)
  if (!q) return { ok: false, why: 'gone' }
  const [value, label] = q.buttons[v] ?? []
  if (!value || value === 'words' || value === 'box') return { ok: false, why: 'no-button' } // «Назвать ящик» is a screen of its own, the letter goes on when the box is there
  if (q.state !== 'open') return { ok: false, why: 'answered' }
  // an option of the planner's own words is their answer in words: it is thought over
  if (value === 'say') { const r = await said(sql, dir, { id: `say-${q.id}`, matter: q.matter, text: label, now, lang, live: true }); return { ok: true, label, thinks: true, ...(r.again ? { again: true } : {}) } }
  let take = value
  if (q.kind === 'when' && value === 'any') {
    const ev = eventRow((await sql('SELECT * FROM tg_events WHERE id = ?', [String(q.about?.event ?? '')]))[0]), [first] = ev ? await hoursFor(at, ev) : []
    if (!first) return { ok: false, why: 'no-hour' }
    take = valueAt(first)
  }
  try {
    const r = await pressed(sql, dir, { question, value: take, now, lang })
    return r.ok ? { ok: true, label, took: take, held: r.held } : { ok: false, why: r.why }
  } catch (e) { if (e?.message === 'past') return { ok: false, why: 'past' }; throw e }
}

/** Do these words, said to one matter, go to the engine: they answer what it asked, plan, or name an event. A text, a search and a build have their own hands. Pure.
 *  @param {{ kind: string, unit?: string | null, open: boolean }} q */
export const forEngine = ({ kind, unit = null, open }) => (['talk', 'hint', 'plan'].includes(kind) && (open || unit === 'event')) || kind === 'plan'
/** Does the engine wait for an answer in this matter. */
export const asksNow = async (sql, matter) => Boolean((await sql("SELECT id FROM tg_questions WHERE matter = ? AND state = 'open' LIMIT 1", [matter]))[0])
