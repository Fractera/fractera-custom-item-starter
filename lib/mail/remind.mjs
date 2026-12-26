// «НАПОМНИТЬ ВЕЧЕРОМ» (core step 1015, part 2; the agreed screen 21, its third mark: «Напомнит один раз»). The reminder is an entry of this element's own calendar — time's one truth — that names a letter of the node's mail
// (`letter`), written by the engine's hand as every other. At its minute `lib/cron/events/mail-reminder.ts` asks the mail whether the letter still waits: one that was dealt with is not reminded of.
import { catalogOf, entryOf, newEntry, passed, readSchedule } from '../cron/pen.mjs'
import { editCalendar } from '../engine/hand.mjs'
import { minuteOf } from '../projects/next.mjs'
import { eveningOf } from './word.mjs'

export const MAIL_REMINDER = 'mail-reminder'
/** One letter has one reminder: a second press finds the first. */
export const letterEntry = (id) => `mail-${String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`.slice(0, 64)
const momentOf = (s) => new Date(`${s.start}T${s.time}:00`).getTime()
const waits = (s, now) => Boolean(s) && s.enabled !== false && !passed(s, now)

/** When a letter is reminded of, or null (ms). */
export const reminderOf = (dir, id, now = new Date()) => { const s = entryOf(readSchedule(dir), letterEntry(id)); return waits(s, now) ? momentOf(s) : null }
/** The press, or their words with an hour of their own (`when`, ms: it takes the place of the one that stood). → when it rings (ms) and whether it stood already @param {string} dir @param {{ id: string, title: string, zone: string, when?: number | null, now?: Date }} letter @returns {Promise<{ at: number, stood: boolean }>} */
export function remindOfLetter(dir, { id, title, zone, when = null, now = new Date() }) {
  const name = String(title ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || id
  return editCalendar(dir, (plan) => {
    const had = entryOf(plan, letterEntry(id)), own = when && when > now.getTime() ? when : null
    if (!own && waits(had, now)) return { at: momentOf(had), stood: true }
    plan.schedules = plan.schedules.filter((s) => s !== had)
    const at = own ?? eveningOf(now.getTime(), zone).at
    plan.schedules.push(newEntry(plan, { event: MAIL_REMINDER, id: letterEntry(id), name, message: name, repeat: 'once', letter: id, ...minuteOf(at / 1000) }, { events: catalogOf(dir), now }))
    return { at, stood: false }
  })
}
/** «Не напоминать». → was there one */
export const forgetLetter = (dir, id, now = new Date()) => editCalendar(dir, (plan) => {
  const had = entryOf(plan, letterEntry(id))
  plan.schedules = plan.schedules.filter((s) => s !== had)
  return waits(had, now)
})
