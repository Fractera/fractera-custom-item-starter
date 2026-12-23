// THE DAY KEPT TRUE BY ITSELF (core step 1009, line 5): once the calendar changed — a matter set, moved, closed, by anybody — the node's engine counts today
// again, one question for the whole day, and code does two things with its answer: every matter with a road ahead learns its minute to set off (`leave.mjs`), and
// a matter the person no longer makes is said once — the same question with its hours as when an hour is set (`say.mjs`), never a second time about that hour.
// 🔒 No timer of its own: it rides the element's own minute (lib/cron/runner.ts), and only when there is something new to count. A silent engine changes nothing.
import { hm, ymd } from '../cron/occurs.mjs'
import { entryOf, readSchedule, saveSchedule, scheduleFileOf } from '../cron/pen.mjs'
import { statSync } from 'node:fs'
import { countDay } from '../maps/engine.mjs'
import { roadKept } from '../maps/road.mjs'
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { personZone } from '../projects/telegram.mjs'
import { dayAsks } from './asks.mjs'
import { dayOf } from './day.mjs'
import { dayAround } from './fit.mjs'
import { leaveOn } from './leave.mjs'
import { waysOf, zoneOf } from './ways.mjs'

/** What was counted last: the calendar as it was then and its day. On `globalThis`: Next may load this module twice in one server. */
const SEEN = Symbol.for('fractera.day.kept')
const seen = () => (globalThis[SEEN] ??= { mark: null, stale: false })
/** The person's places, road or map changed: the day is counted again at the next minute, though its calendar is the same. */
export const dayTouched = () => { seen().stale = true }
const markOf = (dir, now) => { try { return `${ymd(now)} ${statSync(scheduleFileOf(dir)).mtimeMs}` } catch { return null } }

/** Is there anything new to count since the last time. @param {string} dir @param {Date} now */
export const dayMoved = (dir, now) => { const m = markOf(dir, now); return m !== null && (seen().stale || m !== seen().mark) }

/**
 * Today counted again. @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ now?: Date, env?: Record<string, string | undefined>, person?: { who: string | null, alone: boolean } }} [q] @param {{ day?: typeof countDay }} [io]
 * @returns {Promise<{ left: number, late: string[] } | null>} `left` — entries whose minute to set off changed; `late` — entries the person does not make
 *   that nobody told them about; null — the engine is silent: asked again at the next change
 */
export async function keepDay(sql, dir, { now = new Date(), env = process.env, person = ALONE } = {}, io = {}) {
  const s = seen()
  s.mark = markOf(dir, now)
  s.stale = false
  const at = Math.floor(now.getTime() / 1000), span = dayAround(at), day = ymd(now)
  const plan = readSchedule(dir)
  const [{ matters }, places, road] = await Promise.all([dayOf(sql, plan, { ...span, now: at, person }), listMyPlaces(sql, person), roadKept(sql, person)])
  const home = places.find((p) => p.mine && p.kind === 'home') ?? null
  const ahead = matters.filter((m) => m.from > at && m.entry && m.place?.lat !== undefined && !m.itself && !m.done && !m.movedTo)
  if (!ahead.length) return { left: 0, late: [] }
  const ways = await waysOf(matters, { from: span.from, now: at, zone: zoneOf(personZone(env)), home, road }, { ...io, roads: async () => ({ ok: false }) })
  if (!ways.ok) return null
  const into = new Map(ways.trips.filter((t) => t.to).map((t) => [t.to, t]))
  // the calendar is read again: the engine took a moment, and somebody may have written in it meanwhile
  const fresh = readSchedule(dir)
  let left = 0
  for (const m of ahead) {
    const e = entryOf(fresh, m.entry), t = into.get(m.id)
    if (!e || e.event !== 'node-notice' || e.timeless) continue
    // told already, or its minute is over: another one would be a second reminder
    if (leaveOn(e, day) !== null && e.leave.time <= hm(now)) continue
    const next = t && t.leave !== null && t.leave > at && t.minutes > 0 ? { day, for: e.time, time: hm(new Date(t.leave * 1000)), minutes: t.minutes, by: road.by } : null
    if (JSON.stringify(e.leave ?? null) === JSON.stringify(next)) continue
    if (next) e.leave = next
    else delete e.leave
    left += 1
  }
  if (left) { saveSchedule(dir, fresh); s.mark = markOf(dir, now) }
  const told = new Set((await dayAsks(sql, { kind: 'time', states: ['new', 'asked', 'taken', 'left', 'gone'] })).filter((a) => a.data.alarm).map((a) => `${a.data.entry}@${a.data.at}`))
  return { left, late: ahead.filter((m) => into.get(m.id)?.state === 'late' && !told.has(`${m.entry}@${m.from}`)).map((m) => m.entry) }
}
