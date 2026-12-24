// THE PERSON'S YES MOVES THE DAY (core step 1009): one press sets the hour of one matter or of everything a proposal names — all of it or nothing. A
// step of a matter keeps its entry, its words, its place and its minutes; only the hour changes («Другое время», lib/projects/next.mjs, does the same
// for a matter's next contact). The calendar first, the matter's story second; a story that was not written puts the calendar back.
import { entryOf, passed, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { isCheck } from '../projects/clock.mjs'
import { minuteOf, NextRefused } from '../projects/next.mjs'
import { offReminders } from '../projects/near.mjs'
import { addEvent, getNode } from '../projects/threads.mjs'

/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ entry: string, at: number, day?: boolean, said?: string }[]} moves `at` — unix seconds; `day` — back to its day with no hour, `at` the minute its reminder
 *   had; `said` — what the matter's story keeps of it
 * @returns {Promise<{ entry: string, was: number | null, at: number, title: string }[]>} `was` — the hour it stood at, null — it had none; `at` — the minute the calendar held either way
 */
export async function moveAll(sql, dir, moves, now = new Date()) {
  const plan = readSchedule(dir)
  const done = []
  for (const m of moves) {
    const s = entryOf(plan, m.entry)
    if (!s?.thread || isCheck(s) || s.repeat !== 'once') throw new NextRefused('no-entry', `no matter of this element stands behind «${String(m.entry).slice(0, 60)}»`)
    if (s.enabled === false || (passed(s, now) && !s.timeless && !m.day)) throw new NextRefused('past', 'its minute is behind already')
    if (!Number.isFinite(m.at) || (!m.day && m.at * 1000 < now.getTime())) throw new NextRefused('past', 'the hour must be ahead')
    const file = await getNode(sql, s.thread)
    if (!file || file.state === 'done' || file.state === 'cancelled') throw new NextRefused('closed', 'the matter is closed')
    if (!s.step && file.next_entry !== s.id) throw new NextRefused('moved', 'the matter has another next step now')
    done.push({ s, file, m, was: { start: s.start, time: s.time, saidAt: s.saidAt, timeless: s.timeless } })
  }
  for (const { s, m } of done) {
    Object.assign(s, minuteOf(m.at), { saidAt: now.toISOString() })
    if (m.day) s.timeless = true
    else delete s.timeless
  }
  if (done.length) saveSchedule(dir, plan)
  try {
    for (const { s, file, m } of done) {
      // 🔒 the entry is named in the source alone: an event that carries it is «Выполнено» of that entry (day.mjs `closed`). ✗ 2026-12-24, the bench: a matter moved
      // by a press stood in its day as done, off the map and asked about by nobody
      if (m.said) await addEvent(sql, { thread: file.id, kind: 'decided', text: m.said, source: { channel: 'day', entry: s.id } })
      if (!s.step) await offReminders(sql, { thread: file.id, kinds: ['plan'], why: 'time', keepAt: s.place?.lat === undefined ? null : s.place })
    }
  } catch (e) {
    for (const { s, was } of done) { Object.assign(s, was); if (was.timeless === undefined) delete s.timeless }
    saveSchedule(dir, plan)
    throw e
  }
  const at = (w) => { const [y, mo, d] = w.start.split('-').map(Number), [h, mi] = w.time.split(':').map(Number); return Math.floor(new Date(y, mo - 1, d, h, mi).getTime() / 1000) }
  return done.map(({ s, file, was }) => ({ entry: s.id, was: was.timeless ? null : at(was), at: at(was), title: s.name ?? file.title }))
}
