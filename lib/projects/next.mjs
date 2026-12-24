// THE NEXT CONTACT'S TWO BUTTONS (node step 917-8; the matter card Roma approved, Telegram 4004, its look asked again in 4056):
// «Другое время» moves a matter's next contact to the minute the person picked; «Не напоминать» makes the matter quiet — the same as their
// «не напоминай про …» (`npm run projects -- quiet`, 914). One rule for the Mini App's door and the agent's command, each one
// fact of the engine (1011-2): kept whole before anything moves, finished after any stop. The person's press is written into the matter as a
// decided step, so the story says it and a reminder left unanswered is answered by it (an unanswered reminder is what makes a file late).
// 918: the next contact BY PLACE (Roma, Telegram 4068: «когда будешь рядом с Лувром» in place of a date) — `placeNext` makes a file's
// armed plan (`near.mjs`) its one next contact: the unfired time entry leaves the calendar; «Другое время» ends the plan again, and
// «Не напоминать» switches every reminder of the file off, by time and by place.
import { catalogOf, entryOf, passed } from '../cron/pen.mjs'
import { closeEvents, inMatter, lead, leadOf } from '../engine/events.mjs'
import { isCheck, MODES, planCheck, planNext, switchOff } from './clock.mjs'
import { distanceM } from './geo.mjs'
import { listMyPlaces } from './my-places.mjs'
import { DEFAULT_RADIUS, planReminder, reminderIds } from './near.mjs'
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

/** One press or word about an open matter, told to the engine; a matter that is gone or closed refuses it. */
const inOpen = (sql, dir, kind, id, now, decide) => inMatter(sql, dir, { kind, matter: id, now }, (h, file) => {
  if (!file) throw new NextRefused('no-file', `no matter «${String(id ?? '').slice(0, 40)}»`)
  if (CLOSED.has(file.state)) throw new NextRefused('closed', `the matter is ${file.state} — a closed matter is silent already`)
  return decide(h, file)
})
/** The matter's reminders by place go off with this fact (918). → their ids */
export async function offPlaces(h, file, { kinds, why, keepAt = null }) {
  const ids = await reminderIds(h.sql, { thread: file.id, kinds, keepAt })
  for (const id of ids) h.alsoIs('near', id, { state: 'off', off_why: why, updated_at: h.at })
  return ids
}
/** The matter's new state, said by a line of its history (done and cancelled are lines of their own kind). */
export async function stateIs(h, file, state, why) {
  await h.record(file, { kind: CLOSED.has(state) ? state : 'decided', text: String(why ?? '').trim() || `state: ${state}` })
  h.matterIs(file, { state })
  if (CLOSED.has(state)) await closeEvents(h, file, state)
}
const ahead = (unix, now) => {
  if (!Number.isFinite(unix) || unix * 1000 < now.getTime() + 60_000) throw new NextRefused('past', 'the minute must be ahead — at least a minute from now')
  if (unix * 1000 > now.getTime() + 731 * DAY) throw new NextRefused('far', 'the minute must be within two years')
}

/** «Не напоминать»: every entry of the file that can still fire goes off, and every reminder of it by place (918); the file waits with no
 *  next entry (quiet) until a time is set again or it is opened. `why` — the words written as its decided step. Returns { file, off,
 *  places } — the entries and the place reminders switched off. `now` — the moment of the press (an entry already passed stays as it
 *  is); a test gives its own, so it never depends on the day it runs (✗ 2026-12-07: a fixed «2026-12-07 10:00» passed in Kiritimati).
 *  `lang` — the person's language for the step kept when `why` is empty (`quietWords`). */
export const quietFile = (sql, dir, id, why, now = new Date(), lang = 'en') => inOpen(sql, dir, 'quiet', id, now, async (h, file) => {
  const off = switchOff(h.plan, { thread: file.id, now })
  await stateIs(h, file, 'waiting', why || quietWords(lang))
  await lead(h, file, { step: null, entry: null })
  return { file, off, places: await offPlaces(h, file, { why: 'quiet' }) }
})

/** «Закрыть» from the secretary's morning question (core step 990-2; Roma, Telegram 3104: «внутри чата есть две кнопки закрыть или
 *  отложить»): the matter is done — every entry of it that can still fire goes off, its reminders by place too, and its state becomes
 *  done with `why` as the story's line (the same close a «Выполнено» on its check gives, 989-11). Returns { file, off, places }. */
export const closeFile = (sql, dir, id, why, now = new Date()) => inOpen(sql, dir, 'close', id, now, async (h, file) => {
  const off = switchOff(h.plan, { thread: file.id, now })
  await stateIs(h, file, 'done', why || 'closed by the person')
  return { file, off, places: await offPlaces(h, file, { why: 'done' }) }
})

/** 918: the file's next contact by place — «когда будешь рядом с …»: the file's own next entry that has not fired
 *  leaves the calendar (a file has one next contact), the plan is armed (`planReminder` — an armed plan of the file gives way) and the
 *  file's next step stands in its words with no entry. `input` — name, lat, lon, radius, words, event,
 *  lang. Core step 1006-1: a step on the clock that IS inside this circle stays — its minute and its place live side by side (`both`).
 *  Returns { file, reminder, replaced, dropped, step, both }. */
export const placeNext = (sql, dir, id, input, now = new Date()) => inOpen(sql, dir, 'place', id, now, async (h, file) => {
  const own = entryOf(h.plan, file.next_entry)
  const mine = own && own.thread === file.id && !own.step && !passed(own, now) ? own : null
  const there = mine ? placeOfEntry(mine, await listMyPlaces(sql)) : null
  const both = there?.lat !== undefined && distanceM(there, input) <= Number(input.radius ?? DEFAULT_RADIUS)
  const dropped = both ? null : mine
  const r = await planReminder(h, file, { ...input, kind: 'plan' })
  if (!both) {
    h.plan.schedules = h.plan.schedules.filter((s) => s !== dropped)
    await lead(h, file, { step: r.reminder.words, entry: null })
    // it waits for a place now: the hour it had is no hour of it
    if (dropped) { const ev = leadOf(await h.events(file.id)); if (ev?.entry === dropped.id) h.eventIs(ev, { entry: null }) }
  }
  return { file, reminder: r.reminder, replaced: r.replaced, dropped: dropped?.id ?? null, step: r.step, both }
})

/** «Другое время»: the next contact at `unix` (seconds, at least a minute ahead and within two years). The file's own entry keeps its words
 *  and its mode when it has not fired yet — only its minute moves; a fired, paused or missing one gives way to a new entry of the file's
 *  next step (a check when it names none). `said` — the words written as its decided step. Returns { file, entry, moved }. */
/** 972-3: «Позже» of a new matter's start window — the matter's next contact at that minute in WORK mode: the executor wakes then and
 *  starts the work (`words` — its task), never a mere reminder. The unfired next entry (the birth's check) is replaced; the press is kept
 *  as a decided step. Returns { file, entry }. */
export const startLater = (sql, dir, id, unix, { step, words, said }, now = new Date()) => inOpen(sql, dir, 'later', id, now, async (h, file) => {
  ahead(unix, now)
  const { entry } = planNext(h.plan, file, { step, at: minuteOf(unix), mode: 'work', say: words, repeat: 'once' }, { events: catalogOf(dir), now })
  await lead(h, file, { step, entry })
  await offPlaces(h, file, { kinds: ['plan'], why: 'time' })
  if (said) await h.record(file, { kind: 'decided', text: String(said) })
  return { file, entry }
})

export const moveNext = (sql, dir, id, unix, said, now = new Date()) => inOpen(sql, dir, 'move', id, now, async (h, file) => {
  ahead(unix, now)
  const at = minuteOf(unix), own = entryOf(h.plan, file.next_entry)
  const moved = Boolean(own && own.thread === file.id && own.repeat === 'once' && own.enabled !== false && !passed(own, now))
  let entry = own
  if (moved) {
    Object.assign(own, at, { saidAt: now.toISOString() })
    delete own.timeless // 1006-1: it has its minute now; where it is and how long it takes stay with it
  } else {
    const had = isCheck(own) ? leadOf(await h.events(file.id)) : null // the event waits with all it knew of itself, its old minute is history
    const was = had ? { event: had.mode === 'work' ? MODES.work : MODES.nudge, message: had.words, minutes: had.minutes, place: had.place, what: had.what, wait: had.wait } : own
    const ctx = { events: catalogOf(dir), now }
    entry = (file.next_step
      ? planNext(h.plan, file, { step: file.next_step, at, mode: was?.event === MODES.work ? 'work' : 'nudge', say: was?.message, repeat: 'once', minutes: was?.minutes, place: was?.place, what: was?.what, wait: was?.wait }, ctx)
      : planCheck(h.plan, file, { at, check: 0 }, ctx)).entry
    await lead(h, file, { step: file.next_step, entry })
  }
  // 918: a time given ends the next contact by place — a file has one next contact
  const place = await offPlaces(h, file, { kinds: ['plan'], why: 'time' })
  if (said) await h.record(file, { kind: 'decided', text: String(said) })
  return { file, entry, moved, place }
})
