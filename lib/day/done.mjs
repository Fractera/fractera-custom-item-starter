// «ВЫПОЛНЕНО» ON A DAY'S SCREEN (core step 1006-4): the thing under the needle is closed for this day, by its kind, with no model —
//   a planned step              → done, its entries off (as `npm run projects -- step <id> done`);
//   a next step, its minute came → as the reminder's own button (`reminder-done.mjs`): one rule for both;
//   a next step still ahead      → the same words in the matter, its entry switched off and KEPT, so the day shows it closed; the matter holds
//                                 its check again (914: a file that is not closed always holds a time);
//   a repeating one              → this day only: the words name the entry, the repetition goes on.
// A check of the code is no thing of the day: its matter is closed in its own talk. One press — one fact of the engine (1011-2).
import { catalogOf, entryOf, passed, readSchedule } from '../cron/pen.mjs'
import { inMatter, lead } from '../engine/events.mjs'
import { stepIs } from '../engine/moves.mjs'
import { defaultAt, isCheck, planCheck } from '../projects/clock.mjs'
import { offPlaces } from '../projects/next.mjs'
import { doneByButton, DoneRefused } from '../projects/reminder-done.mjs'

const WORDS = { ru: 'Выполнено', en: 'Done' }

/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ entry: string, from: number, lang?: string, now?: Date }} q `from` — the first second of the day it is closed for
 * @returns {Promise<{ ok: true, did: 'step' | 'file' | 'next' | 'today' | null, why?: string, title: string | null }>}
 */
export async function dayDone(sql, dir, { entry, from, lang = 'en', now = new Date() }) {
  const thing = (plan) => {
    const s = entryOf(plan, entry)
    if (!s?.thread) throw new DoneRefused('no-entry', 'no matter of this element stands behind this entry')
    if (isCheck(s)) throw new DoneRefused('check', 'a check is no thing of the day')
    return s
  }
  return inMatter(sql, dir, { kind: 'day-done', matter: thing(readSchedule(dir)).thread, data: { entry }, now }, async (h, file) => {
    const s = thing(h.plan)
    if (!file) throw new DoneRefused('no-file', 'the matter is gone')
    const { title } = file
    if (file.state === 'done' || file.state === 'cancelled') return { ok: true, did: null, why: file.state, title }
    if (s.step) { await stepIs(h, file, s.step, 'done'); return { ok: true, did: 'step', title } }
    const say = () => h.record(file, { kind: 'decided', status: 'done', text: `${WORDS[lang] ?? WORDS.en}: ${s.name}`, entry: s.id, source: { channel: 'day', entry: s.id } })
    if (s.repeat !== 'once') {
      const had = await sql("SELECT id FROM tg_thread_events WHERE thread = ? AND entry = ? AND kind != 'reminder' AND at >= ? LIMIT 1", [file.id, s.id, from])
      if (had.length) return { ok: true, did: null, why: 'done', title }
      await say()
      return { ok: true, did: 'today', title }
    }
    if (passed(s, now)) {
      const [y, mo, d] = s.start.split('-').map(Number)
      const [hour, mi] = s.time.split(':').map(Number)
      return doneByButton(h, file, { entry: s.id, since: Math.floor(new Date(y, mo - 1, d, hour, mi).getTime() / 1000), lang })
    }
    if (file.next_entry !== s.id || s.enabled === false) return { ok: true, did: null, why: s.enabled === false ? 'done' : 'moved', title }
    s.enabled = false
    await say()
    await lead(h, file, { step: null, entry: planCheck(h.plan, file, { at: defaultAt(now), drop: false }, { events: catalogOf(dir), now }).entry, end: 'done' })
    await offPlaces(h, file, { kinds: ['plan'], why: 'done' })
    return { ok: true, did: 'next', title }
  })
}
