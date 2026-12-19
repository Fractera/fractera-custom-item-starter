// THE BIRTH OF A FILE (node step 914; Roma, Telegram 3744: «что нам гарантирует … завтра ей никто не напомнит»; 3748: «лучше …
// перестраховаться и поставить на будущее дату»). A file is born with its first check on the clock — tomorrow at 10:00, a nudge with its
// button, no model: a file with no time is a matter nobody will remember. One road for both births: the agent's `projects add` (the
// person ordered the matter) and the press of a proposal in the start window (972, `choice-press.mjs`). The calendar first, the file's
// `next_entry` second, the calendar rolled back when the file refuses; a check that could not be set leaves the file born and says why —
// the element's minute arms it within the hour (`keepTimes`).
import { catalogOf, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { armChecks, defaultAt } from './clock.mjs'
import { addThread, getNode, setNext } from './threads.mjs'

/**
 * → { id, project, parent, event, check: <calendar entry> | null, checkError?: string }
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {string} dir — the element's folder (its `data/cron.json` and the catalog of events)
 * @param {{ project: string, parent?: string | null, title: string, text?: string, parties?: string[], summary?: string | null, source?: unknown }} input
 */
export async function bornFile(sql, dir, input, now = new Date()) {
  const r = await addThread(sql, input)
  try {
    return { ...r, check: await armCheck(sql, dir, await getNode(sql, r.id), now) }
  } catch (e) {
    return { ...r, check: null, checkError: String(e?.message ?? e) }
  }
}

/** The file's check on the clock now — tomorrow at 10:00 (989-14: or the minute `at` the morning review chose); its unfired next entry
 *  gives way. → the entry. */
export async function armCheck(sql, dir, file, now = new Date(), step = file.next_step, at = defaultAt(now)) {
  const plan = readSchedule(dir)
  const [a] = armChecks(plan, [{ file, at, check: 0 }], { events: catalogOf(dir), now })
  saveSchedule(dir, plan)
  try {
    await setNext(sql, file.id, { step, entry: a.entry.id })
  } catch (e) {
    plan.schedules = plan.schedules.filter((s) => s !== a.entry)
    if (a.dropped) plan.schedules.push(a.dropped)
    saveSchedule(dir, plan)
    throw e
  }
  return a.entry
}
