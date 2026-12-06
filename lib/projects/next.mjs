// THE NEXT CONTACT'S TWO BUTTONS (node step 917-8; the matter card Roma approved, Telegram 4004, its look asked again in 4056):
// «Другое время» moves a matter's next contact to the minute the person picked; «Не напоминать» makes the matter quiet — the same as their
// «не напоминай про …» (`npm run projects -- quiet`, 914). One rule for the Mini App's door and the agent's command. The calendar first,
// the tables second, the calendar rolled back when the tables refuse (clock.mjs). The person's press is written into the matter as a
// decided step, so the story says it and a reminder left unanswered is answered by it (an unanswered reminder is what makes a file late).
import { catalogOf, entryOf, passed, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { MODES, planCheck, planNext, switchOff } from './clock.mjs'
import { addEvent, getNode, setNext, setState } from './threads.mjs'

const CLOSED = new Set(['done', 'cancelled'])
const DAY = 86_400_000

/** A refusal the door turns into its answer: `code` — what went wrong, in a word. */
export class NextRefused extends Error {
  constructor(code, message) { super(message); this.code = code }
}

/** The minute of a moment (unix seconds) on this computer's clock — the calendar keeps local minutes (pen.parseAt). */
export function minuteOf(unix) {
  const d = new Date(unix * 1000)
  const p = (n) => String(n).padStart(2, '0')
  return { start: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, time: `${p(d.getHours())}:${p(d.getMinutes())}` }
}

async function openFileOf(sql, id) {
  const file = await getNode(sql, id)
  if (!file || file.kind !== 'file') throw new NextRefused('no-file', `no file «${String(id ?? '').slice(0, 40)}»`)
  if (CLOSED.has(file.state)) throw new NextRefused('closed', `the file is ${file.state} — a closed file is silent already`)
  return file
}

/** «Не напоминать»: every entry of the file that can still fire goes off; the file waits with no next entry (quiet) until a time is set
 *  again or it is opened. `why` — the words written as its decided step. Returns { file, off } — the entries switched off. */
export async function quietFile(sql, dir, id, why) {
  const file = await openFileOf(sql, id)
  const plan = readSchedule(dir)
  const off = switchOff(plan, { thread: file.id })
  if (off.length) saveSchedule(dir, plan)
  try {
    await setState(sql, file.id, 'waiting', why || 'quiet: no reminders until a time is set again')
    await setNext(sql, file.id, { step: null, entry: null })
  } catch (e) {
    if (off.length) { for (const s of plan.schedules) if (off.includes(s.id)) s.enabled = true; saveSchedule(dir, plan) }
    throw e
  }
  return { file, off }
}

/** «Другое время»: the next contact at `unix` (seconds, at least a minute ahead and within two years). The file's own entry keeps its words
 *  and its mode when it has not fired yet — only its minute moves; a fired, paused or missing one gives way to a new entry of the file's
 *  next step (a check when it names none). `said` — the words written as its decided step. Returns { file, entry, moved }. */
export async function moveNext(sql, dir, id, unix, said, now = new Date()) {
  const file = await openFileOf(sql, id)
  if (!Number.isFinite(unix) || unix * 1000 < now.getTime() + 60_000) throw new NextRefused('past', 'the minute must be ahead — at least a minute from now')
  if (unix * 1000 > now.getTime() + 731 * DAY) throw new NextRefused('far', 'the minute must be within two years')
  const at = minuteOf(unix)
  const plan = readSchedule(dir)
  const own = entryOf(plan, file.next_entry)
  let entry
  let moved = false
  let undo
  if (own && own.thread === file.id && own.repeat === 'once' && own.enabled !== false && !passed(own, now)) {
    const was = { start: own.start, time: own.time, saidAt: own.saidAt }
    Object.assign(own, { start: at.start, time: at.time, saidAt: now.toISOString() })
    saveSchedule(dir, plan)
    entry = own
    moved = true
    undo = () => { Object.assign(own, was); saveSchedule(dir, plan) }
  } else {
    const ctx = { events: catalogOf(dir), now }
    const r = file.next_step
      ? await planNext(sql, plan, file.id, { step: file.next_step, at, mode: own?.event === MODES.work ? 'work' : 'nudge', say: own?.message, repeat: 'once' }, ctx)
      : planCheck(plan, file, { at, check: 0 }, ctx)
    saveSchedule(dir, plan)
    entry = r.entry
    undo = () => { plan.schedules = plan.schedules.filter((s) => s !== r.entry); if (r.dropped) plan.schedules.push(r.dropped); saveSchedule(dir, plan) }
  }
  try {
    if (!moved) await setNext(sql, file.id, { step: file.next_step ?? null, entry: entry.id })
    if (said) await addEvent(sql, { thread: file.id, kind: 'decided', text: String(said) })
  } catch (e) {
    undo()
    throw e
  }
  return { file, entry, moved }
}
