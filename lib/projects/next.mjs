// THE NEXT CONTACT'S TWO BUTTONS (node step 917-8; the matter card Roma approved, Telegram 4004, its look asked again in 4056):
// «Другое время» moves a matter's next contact to the minute the person picked; «Не напоминать» makes the matter quiet — the same as their
// «не напоминай про …» (`npm run projects -- quiet`, 914). One rule for the Mini App's door and the agent's command. The calendar first,
// the tables second, the calendar rolled back when the tables refuse (clock.mjs). The person's press is written into the matter as a
// decided step, so the story says it and a reminder left unanswered is answered by it (an unanswered reminder is what makes a file late).
// 918: the next contact BY PLACE (Roma, Telegram 4068: «когда будешь рядом с Лувром» in place of a date) — `placeNext` makes a file's
// armed plan (`near.mjs`) its one next contact: the unfired time entry leaves the calendar; «Другое время» ends the plan again, and
// «Не напоминать» switches every reminder of the file off, by time and by place.
import { catalogOf, entryOf, passed, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { MODES, planCheck, planNext, switchOff } from './clock.mjs'
import { distanceM } from './geo.mjs'
import { listMyPlaces } from './my-places.mjs'
import { addReminder, DEFAULT_RADIUS, offReminders } from './near.mjs'
import { addEvent, getNode, setNext, setState } from './threads.mjs'
import { placeOfEntry } from './where.mjs'

const CLOSED = new Set(['done', 'cancelled'])
const DAY = 86_400_000

// ✗ 2026-12-22 (core step 993-11, seen on kub97 at 390 px): «Не напоминать» with no words kept «quiet: no reminders until a time is set
// again» as the matter's decided step, and the Russian row of Projects showed it in English. The words are the person's language now;
// the Mini App shows the old English line of a matter quieted before in the same words (`OLD_QUIET` — level.client.tsx).
const QUIET_WORDS = { ru: 'Без напоминаний — пока не назначено новое время', en: 'No reminders until a time is set again' }
/** The decided step a quiet matter keeps when the person gave no words, in their language (another language gets English). Pure. */
export const quietWords = (lang) => QUIET_WORDS[String(lang ?? '').split('-')[0]] ?? QUIET_WORDS.en
/** The English words an older template kept for a quiet matter with no words of the person. */
export const OLD_QUIET = 'quiet: no reminders until a time is set again'
// The same class: `projects state <id> <state>` with no words kept «state: <state>» (threads.mjs setState's fallback) — the words of a
// state in the person's language, the same as the Mini App's own (ui.i18n.ts `tree.states`); the row maps an old «state: …» line too.
const STATE_WORDS = {
  ru: { open: 'в работе', waiting: 'ждёт ответа', done: 'готово', cancelled: 'отменён' },
  en: { open: 'in work', waiting: 'waiting', done: 'done', cancelled: 'cancelled' },
}
/** The decided step a new state keeps when the person gave no words, in their language; an unknown state — ''. Pure. */
export const stateWords = (lang, state) => (STATE_WORDS[String(lang ?? '').split('-')[0]] ?? STATE_WORDS.en)[state] ?? ''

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
  if (!file || file.kind !== 'file') throw new NextRefused('no-file', `no matter «${String(id ?? '').slice(0, 40)}»`)
  if (CLOSED.has(file.state)) throw new NextRefused('closed', `the matter is ${file.state} — a closed matter is silent already`)
  return file
}

/** «Не напоминать»: every entry of the file that can still fire goes off, and every reminder of it by place (918); the file waits with no
 *  next entry (quiet) until a time is set again or it is opened. `why` — the words written as its decided step. Returns { file, off,
 *  places } — the entries and the place reminders switched off. `now` — the moment of the press (an entry already passed stays as it
 *  is); a test gives its own, so it never depends on the day it runs (✗ 2026-12-07: a fixed «2026-12-07 10:00» passed in Kiritimati).
 *  `lang` — the person's language for the step kept when `why` is empty (`quietWords`). */
export async function quietFile(sql, dir, id, why, now = new Date(), lang = 'en') {
  const file = await openFileOf(sql, id)
  const plan = readSchedule(dir)
  const off = switchOff(plan, { thread: file.id, now })
  if (off.length) saveSchedule(dir, plan)
  let places = []
  try {
    await setState(sql, file.id, 'waiting', why || quietWords(lang))
    await setNext(sql, file.id, { step: null, entry: null })
    places = await offReminders(sql, { thread: file.id, why: 'quiet' })
  } catch (e) {
    if (off.length) { for (const s of plan.schedules) if (off.includes(s.id)) s.enabled = true; saveSchedule(dir, plan) }
    throw e
  }
  return { file, off, places }
}

/** «Закрыть» from the secretary's morning question (core step 990-2; Roma, Telegram 3104: «внутри чата есть две кнопки закрыть или
 *  отложить»): the matter is done — every entry of it that can still fire goes off, its reminders by place too, and its state becomes
 *  done with `why` as the story's line (the same close a «Выполнено» on its check gives, 989-11). The calendar first, rolled back when the
 *  tables refuse. Returns { file, off, places }. */
export async function closeFile(sql, dir, id, why, now = new Date()) {
  const file = await openFileOf(sql, id)
  const plan = readSchedule(dir)
  const off = switchOff(plan, { thread: file.id, now })
  if (off.length) saveSchedule(dir, plan)
  let places = []
  try {
    await setState(sql, file.id, 'done', why || 'closed by the person')
    places = await offReminders(sql, { thread: file.id, why: 'done' })
  } catch (e) {
    if (off.length) { for (const s of plan.schedules) if (off.includes(s.id)) s.enabled = true; saveSchedule(dir, plan) }
    throw e
  }
  return { file, off, places }
}

/** 918: the file's next contact by place — «когда будешь рядом с …». The calendar first: the file's own next entry that has not fired
 *  leaves it (a file has one next contact); then the plan (`addReminder`, kind plan — an armed plan of the file gives way) and the file's
 *  next step in its words with no entry. The calendar comes back when the tables refuse. `input` — name, lat, lon, radius, words, event,
 *  lang. Core step 1006-1: a step on the clock that IS inside this circle stays — its minute and its place live side by side (`both`).
 *  Returns { file, reminder, replaced, dropped, step, both }. */
export async function placeNext(sql, dir, id, input, now = new Date()) {
  const file = await openFileOf(sql, id)
  const plan = readSchedule(dir)
  const own = entryOf(plan, file.next_entry)
  const ahead = own && own.thread === file.id && !own.step && !passed(own, now) ? own : null
  const there = ahead ? placeOfEntry(ahead, await listMyPlaces(sql)) : null
  const both = there?.lat !== undefined && distanceM(there, input) <= Number(input.radius ?? DEFAULT_RADIUS)
  const dropped = both ? null : ahead
  if (dropped) { plan.schedules = plan.schedules.filter((s) => s !== dropped); saveSchedule(dir, plan) }
  try {
    const r = await addReminder(sql, { ...input, thread: file.id, kind: 'plan' })
    if (!both) await setNext(sql, file.id, { step: r.reminder.words, entry: null })
    return { file, reminder: r.reminder, replaced: r.replaced, dropped: dropped?.id ?? null, step: r.step, both }
  } catch (e) {
    if (dropped) { plan.schedules.push(dropped); saveSchedule(dir, plan) }
    throw e
  }
}

/** «Другое время»: the next contact at `unix` (seconds, at least a minute ahead and within two years). The file's own entry keeps its words
 *  and its mode when it has not fired yet — only its minute moves; a fired, paused or missing one gives way to a new entry of the file's
 *  next step (a check when it names none). `said` — the words written as its decided step. Returns { file, entry, moved }. */
/** 972-3: «Позже» of a new matter's start window — the matter's next contact at that minute in WORK mode: the executor wakes then and
 *  starts the work (`words` — its task), never a mere reminder. The unfired next entry (the birth's check) is replaced; the press is kept
 *  as a decided step. Returns { file, entry }. */
export async function startLater(sql, dir, id, unix, { step, words, said }, now = new Date()) {
  const file = await openFileOf(sql, id)
  if (!Number.isFinite(unix) || unix * 1000 < now.getTime() + 60_000) throw new NextRefused('past', 'the minute must be ahead — at least a minute from now')
  if (unix * 1000 > now.getTime() + 731 * DAY) throw new NextRefused('far', 'the minute must be within two years')
  const plan = readSchedule(dir)
  const r = await planNext(sql, plan, file.id, { step, at: minuteOf(unix), mode: 'work', say: words, repeat: 'once' }, { events: catalogOf(dir), now })
  saveSchedule(dir, plan)
  try {
    await setNext(sql, file.id, { step, entry: r.entry.id })
    await offReminders(sql, { thread: file.id, kinds: ['plan'], why: 'time' })
    if (said) await addEvent(sql, { thread: file.id, kind: 'decided', text: String(said) })
  } catch (e) {
    plan.schedules = plan.schedules.filter((x) => x !== r.entry)
    if (r.dropped) plan.schedules.push(r.dropped)
    saveSchedule(dir, plan)
    throw e
  }
  return { file, entry: r.entry }
}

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
    const was = { start: own.start, time: own.time, saidAt: own.saidAt, ...(own.timeless ? { timeless: true } : {}) }
    Object.assign(own, { start: at.start, time: at.time, saidAt: now.toISOString() })
    delete own.timeless // 1006-1: it has its minute now; where it is and how long it takes stay with it
    saveSchedule(dir, plan)
    entry = own
    moved = true
    undo = () => { Object.assign(own, was); saveSchedule(dir, plan) }
  } else {
    const ctx = { events: catalogOf(dir), now }
    const r = file.next_step
      ? await planNext(sql, plan, file.id, { step: file.next_step, at, mode: own?.event === MODES.work ? 'work' : 'nudge', say: own?.message, repeat: 'once', minutes: own?.minutes, place: own?.place }, ctx)
      : planCheck(plan, file, { at, check: 0 }, ctx)
    saveSchedule(dir, plan)
    entry = r.entry
    undo = () => { plan.schedules = plan.schedules.filter((s) => s !== r.entry); if (r.dropped) plan.schedules.push(r.dropped); saveSchedule(dir, plan) }
  }
  let place = []
  try {
    if (!moved) await setNext(sql, file.id, { step: file.next_step ?? null, entry: entry.id })
    // 918: a time given ends the next contact by place — a file has one next contact
    place = await offReminders(sql, { thread: file.id, kinds: ['plan'], why: 'time' })
    if (said) await addEvent(sql, { thread: file.id, kind: 'decided', text: String(said) })
  } catch (e) {
    undo()
    throw e
  }
  return { file, entry, moved, place }
}
