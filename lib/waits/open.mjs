// WHAT IS ASKED ABOUT THE MATTERS AND NOT ANSWERED (core step 1015, the agreed screens 1–3): one row a matter, the freshest first. Read, never written: the engine asks (`lib/engine/questions.mjs`), the person answers where
// the question stands. 🔒 Where that is, is counted here: one asked in the planner's talk stands in the chat of its day, with keys of its own; one that rang as a reminder — in the matter.
// Not here: a question nobody was shown yet, one about erasing a matter (a word answers it, and it is over by itself in a quarter of an hour), and whatever a finished or a quiet matter was asked before.
import { asksOf, dayAt } from '../engine/desk.mjs'

const DAY_CHAT = /^day-(\d{4}-\d{2}-\d{2})$/

/**
 * @param {import('../engine/hand.mjs').Sql} sql @param {{ zone: string, now?: Date, most?: number }} at `zone` — the person's own clock
 * @returns {Promise<{ id: string, matter: string, title: string, project: string, text: string, at: number, day: string | null }[]>} `day` — the chat of the day it stands in: one left behind goes over into today's as soon
 *   as that chat is opened (`carryOver`), so today's is named
 */
export async function openQuestions(sql, { zone, now = new Date(), most = 50 }) {
  const today = dayAt(now, zone), rows = await sql(`SELECT q.id, q.matter, q.text, q.shown, q.live, n.title, n.project FROM tg_questions q JOIN tg_nodes n ON n.id = q.matter
    WHERE q.state = 'open' AND q.shown > 0 AND q.kind != 'erase' AND n.state NOT IN ('done', 'cancelled') AND (n.state != 'waiting' OR n.next_entry IS NOT NULL)
    ORDER BY q.shown DESC, q.rowid DESC LIMIT ?`, [most])
  const one = rows.filter((r, i) => rows.findIndex((x) => x.matter === r.matter) === i)
  return Promise.all(one.map(async (r) => {
    const on = r.live ? DAY_CHAT.exec((await asksOf(sql, r.id)).at(-1)?.chat_id ?? '')?.[1] ?? null : null
    return { id: r.id, matter: r.matter, title: r.title, project: r.project, text: r.text, at: r.shown, day: on && on < today ? today : on }
  }))
}
