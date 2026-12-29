// THE ENTRIES OF BEFORE THE ZONES, ONCE (core step 1036-3). Until then an entry named no zone and the file held two kinds of hours without saying which is which: those of a matter had been
// turned into the machine's by the node's router, those of the plain calendar stood as the person had said them. So a matter's hour keeps the very moment it was to ring at (a repeating one is
// written on the person's wall), a plain one is read as theirs, and the code's own 10:00 follows them. It is done at the first minute when the person has confirmed their clock, before it
// nothing changes. Where the machine's clock and theirs differ within a year, the file as it was stays beside it (`cron.before-zones.json`) and `zoned.ahead` says how many hours ahead they should look at once.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { zoneHere } from '../clock.mjs'
import { editCalendar } from '../engine/hand.mjs'
import { CHECK_TIME, isCheck } from '../projects/clock.mjs'
import { clash, momentAt, nextOf, wallAt } from './moment.cjs'
import { onToday, passed, scheduleFileOf } from './pen.mjs'

export const BEFORE = 'cron.before-zones.json'
/** An hour nobody named: the code's check at 10:00, a day with no minute. */
const codes = (s) => (isCheck(s) || s.timeless === true) && s.time === CHECK_TIME
/** One entry with its zone. `was` — the machine's zone, by which it was written; `zone` — the person's; `differ` — are they two clocks. */
function withZone(s, { was, zone, differ, now }) {
  if (s?.tz || s?.at || !s?.start || !s.time || codes(s)) return s
  const theirs = !(s.thread && differ)
  if (s.repeat === 'once' || theirs) return onToday({ ...s, tz: theirs ? zone : was }, zone)
  const first = momentAt(s.start, s.time, was)
  return { ...s, start: wallAt(first, zone).start, time: wallAt(nextOf(s, was, now.getTime()) ?? first, zone).time, tz: zone }
}

/** @param {string} dir — the element's folder @returns {Promise<{ at: string, was: string, ahead: number } | null>} null — done before, or their clock is not known yet */
export async function zonesOnce(dir, { now = new Date(), env = process.env } = {}) {
  const { tz: zone, from } = zoneHere(env), file = scheduleFileOf(dir)
  if (from !== 'person') return null
  let text
  try { text = readFileSync(file, 'utf8'); if (JSON.parse(text).zoned) return null } catch { return null }
  const was = env.TZ_GIVEN || zone, differ = clash(was, zone, now.getTime()), copy = join(dir, 'data', BEFORE)
  if (differ && !existsSync(copy)) writeFileSync(copy, text)
  return editCalendar(dir, (plan) => {
    if (plan.zoned) return null
    let ahead = 0
    plan.schedules = plan.schedules.map((s) => {
      const next = withZone(s, { was, zone, differ, now })
      if (differ && next !== s && s.enabled !== false && !isCheck(s) && !passed(next, now)) ahead += 1
      return next
    })
    plan.zoned = { at: now.toISOString(), was, ahead }
    return plan.zoned
  })
}
