// THE PERSON'S YES MOVES THE DAY (core step 1009): one press sets the hour of one matter or of everything a proposal names — all of it or nothing. A
// step of a matter keeps its entry, its words, its place and its minutes; only the hour changes («Другое время», lib/projects/next.mjs, does the same
// for a matter's next contact). One fact of the engine (1011-2): the hours and the matters' stories together.
import { entryOf, moveEntry, passed } from '../cron/pen.mjs'
import { eventOfEntry, takeIn } from '../engine/events.mjs'
import { tell } from '../engine/hand.mjs'
import { isCheck } from '../projects/clock.mjs'
import { getDayAsk } from './asks.mjs'
import { minuteOf, NextRefused, offPlaces } from '../projects/next.mjs'

/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ entry: string, at: number, day?: boolean, said?: string }[]} moves `at` — unix seconds; `day` — back to its day with no hour, `at` the minute its reminder
 *   had; `said` — what the matter's story keeps of it
 * @param {{ id: string, state: string, still: (ask: import('./asks.mjs').DayAsk) => boolean, more?: (was: { entry: string, was: number | null, at: number }[]) => Record<string, any> } | null} [ask] the question this press answers: it
 *   turns with the hours, in one fact — a second press that came meanwhile finds it turned: null, nothing moves
 * @returns {Promise<{ entry: string, was: number | null, at: number, title: string }[] | null>} `was` — the hour it stood at, null — it had none; `at` — the minute the calendar held either way
 */
export const moveAll = (sql, dir, moves, now = new Date(), ask = null) => tell(sql, dir, { kind: 'day-move', data: { entries: moves.map((m) => m.entry) }, now }, async (h) => {
  const done = []
  const live = ask ? await getDayAsk(sql, ask.id) : null
  if (ask && !(live && ask.still(live))) return null
  for (const m of moves) {
    const s = entryOf(h.plan, m.entry)
    if (!s?.thread || isCheck(s) || s.repeat !== 'once') throw new NextRefused('no-entry', `no matter of this element stands behind «${String(m.entry).slice(0, 60)}»`)
    if (s.enabled === false || (passed(s, now) && !s.timeless && !m.day)) throw new NextRefused('past', 'its minute is behind already')
    if (!Number.isFinite(m.at) || (!m.day && m.at * 1000 < now.getTime())) throw new NextRefused('past', 'the hour must be ahead')
    const file = await h.file(s.thread)
    if (!file || file.state === 'done' || file.state === 'cancelled') throw new NextRefused('closed', 'the matter is closed')
    if (!s.step && file.next_entry !== s.id) throw new NextRefused('moved', 'the matter has another next step now')
    done.push({ s, file, m, was: { start: s.start, time: s.time, timeless: s.timeless } })
  }
  await takeIn(h, [...new Set(done.map((d) => d.file))])
  for (const { s, file, m } of done) {
    const { at, start, time } = minuteOf(m.at)
    moveEntry(s, m.day ? { start, time, ours: true } : { start, time, at }, now) // a day with no hour rings at the code's own minute
    if (m.day) s.timeless = true
    else delete s.timeless
    const ev = eventOfEntry(await h.events(file.id), s.id)
    if (ev?.state === 'now') h.eventIs(ev, { state: 'open' })
    // 🔒 the entry is named in the source alone: an event that carries it is «Выполнено» of that entry (day.mjs `closed`). ✗ 2026-12-24, the bench: a matter moved
    // by a press stood in its day as done, off the map and asked about by nobody
    if (m.said) await h.record(file, { kind: 'decided', text: m.said, source: { channel: 'day', entry: s.id } })
    if (!s.step) await offPlaces(h, file, { kinds: ['plan'], why: 'time', keepAt: s.place?.lat === undefined ? null : s.place })
  }
  const at = (w) => { const [y, mo, d] = w.start.split('-').map(Number), [hour, mi] = w.time.split(':').map(Number); return Math.floor(new Date(y, mo - 1, d, hour, mi).getTime() / 1000) }
  const out = done.map(({ s, file, was }) => ({ entry: s.id, was: was.timeless ? null : at(was), at: at(was), title: s.name ?? file.title }))
  if (ask) h.alsoIs('asks', ask.id, { state: ask.state, data: JSON.stringify({ ...live.data, ...ask.more?.(out) }), done_at: h.at })
  return out
})
