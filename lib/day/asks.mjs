// WHAT THE DAY ASKS THE PERSON (core step 1009). Two kinds, one life: `time` — a matter was set to a minute where it does not fit, here are the hours
// that do; `plan` — the node's engine proposes the day another way (fewer trips, things that go together). A question is written by code when it is
// counted (`new`), becomes `asked` when its words reached the person, and ends once: `taken` or `left`. A new question about the same thing takes the
// place of the one before it (`gone`). 🔒 What was left is never offered again (`key` — what a proposal moves, with whom and beside what: the same for the same proposal, `offer.mjs`).
import { randomBytes } from 'node:crypto'

const now = () => Math.floor(Date.now() / 1000)
const newId = () => `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
export const isDayAsk = (v) => /^[a-z0-9]{8,40}$/.test(String(v ?? ''))
/** @typedef {{ id: string, kind: string, key: string, day: number, state: string, at: number, data: Record<string, any> }} DayAsk */
/** @param {Record<string, any> | undefined} r @returns {DayAsk | null} */
const of = (r) => { if (!r) return null; let data = {}; try { data = JSON.parse(r.data) } catch { /* a broken row says nothing */ } return { id: r.id, kind: r.kind, key: r.key, day: Number(r.day), state: r.state, at: Number(r.at), data } }

/** @typedef {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} Sql */
/** A new question. `day` — the first second of the day it is about; `state` — `asked` when it stands on a screen and is sent to nobody.
 *  @param {Sql} sql @param {{ kind: 'time' | 'plan', key: string, day: number, data: Record<string, any>, state?: 'new' | 'asked' }} q */
export async function newDayAsk(sql, { kind, key, day, data, state = 'new' }) {
  const id = newId()
  await sql("UPDATE tg_day_asks SET state = 'gone', done_at = ? WHERE kind = ? AND key = ? AND state IN ('new', 'asked')", [now(), kind, key])
  await sql('INSERT INTO tg_day_asks (id, kind, key, day, data, state, at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, kind, key, day, JSON.stringify(data), state, now()])
  return id
}
export const getDayAsk = async (sql, id) => (isDayAsk(id) ? of((await sql('SELECT * FROM tg_day_asks WHERE id = ?', [id]))[0]) : null)
/** The questions of these states, the newest first. @param {Sql} sql @param {{ kind: string, day?: number, states?: string[], since?: number }} q */
export async function dayAsks(sql, { kind, day, states = ['new', 'asked'], since = 0 }) {
  const rows = await sql(`SELECT * FROM tg_day_asks WHERE kind = ? AND at >= ?${day === undefined ? '' : ' AND day = ?'} AND state IN (${states.map(() => '?').join(', ')}) ORDER BY at DESC, id DESC`, [kind, since, ...(day === undefined ? [] : [day]), ...states])
  return rows.map(of)
}
/** The question goes on: `asked`, `taken`, `left`, `gone`; `more` joins its data; `from` — the states it may leave. → did it (one that ended stays so). */
export async function turnDayAsk(sql, id, state, more = null, from = ['new', 'asked']) {
  const was = await getDayAsk(sql, id)
  if (!was || !from.includes(was.state)) return false
  await sql('UPDATE tg_day_asks SET state = ?, data = ?, done_at = ? WHERE id = ?', [state, JSON.stringify({ ...was.data, ...more }), state === 'asked' ? null : now(), id])
  return true
}
