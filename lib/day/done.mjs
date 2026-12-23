// «ВЫПОЛНЕНО» ON A DAY'S SCREEN (core step 1006-4): the thing under the needle is closed for this day, by its kind, with no model —
//   a planned step              → done, its entries off (as `npm run projects -- step <id> done`);
//   a next step, its minute came → as the reminder's own button (`reminder-done.mjs`): one rule for both;
//   a next step still ahead      → the same words in the matter, its entry switched off and KEPT, so the day shows it closed; the matter holds
//                                 its check again (914: a file that is not closed always holds a time);
//   a repeating one              → this day only: the words name the entry, the repetition goes on.
// A check of the code is no thing of the day: its matter is closed in its own talk. The calendar first, the tables second.
import { entryOf, passed, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { armCheck } from '../projects/birth.mjs'
import { isCheck, switchOff } from '../projects/clock.mjs'
import { offReminders } from '../projects/near.mjs'
import { DoneRefused, reminderDone } from '../projects/reminder-done.mjs'
import { addEvent, getNode, setNext, setStep } from '../projects/threads.mjs'

const WORDS = { ru: 'Выполнено', en: 'Done' }

/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ entry: string, from: number, lang?: string, now?: Date }} q `from` — the first second of the day it is closed for
 * @returns {Promise<{ ok: true, did: 'step' | 'file' | 'next' | 'today' | null, why?: string, title: string | null }>}
 */
export async function dayDone(sql, dir, { entry, from, lang = 'en', now = new Date() }) {
  const plan = readSchedule(dir)
  const s = entryOf(plan, entry)
  if (!s?.thread) throw new DoneRefused('no-entry', 'no matter of this element stands behind this entry')
  if (isCheck(s)) throw new DoneRefused('check', 'a check is no thing of the day')
  const file = await getNode(sql, s.thread)
  if (!file || file.kind !== 'file') throw new DoneRefused('no-file', 'the matter is gone')
  const { title } = file
  if (file.state === 'done' || file.state === 'cancelled') return { ok: true, did: null, why: file.state, title }
  if (s.step) {
    await setStep(sql, s.step, 'done')
    if (switchOff(plan, { thread: file.id, step: s.step, now }).length) saveSchedule(dir, plan)
    return { ok: true, did: 'step', title }
  }
  const say = () => addEvent(sql, { thread: file.id, kind: 'decided', status: 'done', text: `${WORDS[lang] ?? WORDS.en}: ${s.name}`, entry: s.id, source: { channel: 'day', entry: s.id } })
  if (s.repeat !== 'once') {
    const had = await sql("SELECT id FROM tg_thread_events WHERE thread = ? AND entry = ? AND kind != 'reminder' AND at >= ? LIMIT 1", [file.id, s.id, from])
    if (had.length) return { ok: true, did: null, why: 'done', title }
    await say()
    return { ok: true, did: 'today', title }
  }
  if (passed(s, now)) {
    const [y, mo, d] = s.start.split('-').map(Number)
    const [h, mi] = s.time.split(':').map(Number)
    return reminderDone(sql, dir, { entry: s.id, since: Math.floor(new Date(y, mo - 1, d, h, mi).getTime() / 1000), lang, now })
  }
  if (file.next_entry !== s.id || s.enabled === false) return { ok: true, did: null, why: s.enabled === false ? 'done' : 'moved', title }
  s.enabled = false
  saveSchedule(dir, plan)
  try {
    await say()
    await setNext(sql, file.id, { step: null, entry: null })
  } catch (e) { s.enabled = true; saveSchedule(dir, plan); throw e }
  await armCheck(sql, dir, await getNode(sql, file.id), now, null)
  await offReminders(sql, { thread: file.id, kinds: ['plan'], why: 'done' })
  return { ok: true, did: 'next', title }
}
