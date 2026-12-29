// WHAT THE DOOR OF THE CLOCK SAYS (core step 1036-4; Roma, 2026-12-29, Telegram 5894, 5896: «начинаться он должен с того что показывает текущее серверное время … а у вас?») — the moment, the zone this
// process counts by and whose it is; the clocks of the world; the press. Pure of Next: who looks is told by the route (`tg/api/clock`), and the locks stand there.
// 🔒 A page counts no zone. It gets the moment (`at`, ms) and how far a wall stands from Greenwich (`off`, minutes), adds what has run since the answer came, and draws the sum.
import { moveSeen } from './clock-ask.mjs'
import { askedAt, clockChosen } from './clock-asked.mjs'
import { setClock } from './clock.mjs'
import { changeOf } from './clock-change.mjs'
import { keptZone, meant } from './clock-confirm.mjs'
import { livedYesterday, placeOf, theirClock } from './clock-moved.mjs'
import { wallAt } from './cron/moment.cjs'
import { byOf, cityOf, nameOf, offOf, rowsAt } from './zones.mjs'
import { turnsOf } from './clock-page.mjs'

/** @typedef {{ who: string, ticket: string | null, architect: boolean, people: string[] }} Viewer — who presses (kept with the zone); the Telegram id this Mini App was opened with; the node's architect who came in without one; whom this element's bot admitted */
/** @typedef {{ tz: string, city: string, off: number }} Wall */

/** Who may say whose hour it is: a person of this element's bot; its own admin who came in by the site; the architect of the node only while the bot knows nobody — another person's clock is not theirs to say.
 *  @param {Viewer} v @returns {boolean} */
export const mayTurn = ({ ticket, architect, people }) => (ticket ? people.includes(ticket) : !architect || people.length === 0)

/** @param {number} ms @param {string} tz @param {string} lang @returns {Wall} */
const wallOf = (ms, tz, lang) => ({ tz, city: cityOf(tz, lang), off: offOf(ms, tz) })

/** The clock as it stands. `may` — whose clock it is may be said by this viewer; `ask` — they are asked whether the hour is theirs; `today` — they confirmed it this very day: a thin line says so.
 *  `moved` — they were seen where another clock goes and have not said yet which of the two is theirs (core step 1036-6): that clock, and `was`, the one that goes on; `yesterday` — they lived by it yesterday already.
 *  `turns` — when this wall changes: the page's own clock is kept true by it (`clock-page.mjs`, 1036-5).
 *  @param {Viewer} view @param {{ dir: string, lang: string, now?: number }} io */
export function clockSeen(view, { dir, lang, now = Date.now() }) {
  const { tz, from } = setClock(), confirmed = from === 'person', may = mayTurn(view), kept = confirmed ? keptZone(dir) : null
  const q = may && theirClock(view, kept) ? askedAt(dir, now) : null, moved = q?.kind === 'moved' ? { ...wallOf(now, q.tz, lang), was: { ...wallOf(now, tz, lang), by: byOf(tz, lang) }, yesterday: livedYesterday(kept, now) } : null
  const today = may && !moved && kept?.source === 'widget' && wallAt(Date.parse(kept.at), tz).start === wallAt(now, tz).start
  return { at: now, turns: turnsOf(tz, now), ...wallOf(now, tz, lang), confirmed, may, ask: may && !confirmed, moved, today }
}

/** Their phone says at an opening where it stands (core step 1036-6): is it an arrival. `before` — the place it was taken for at its last opening here; null — it is here for the first time. `place` — the place it is taken for
 *  now: the device keeps it for the next opening, for an hour set by hand names none.
 *  @param {Record<string, unknown>} body @param {Viewer} view @param {{ env?: Record<string, string | undefined>, dir: string, lang: string, now?: number }} io
 *  @returns {(ReturnType<typeof moveSeen> | { road: 'none', asked: null }) & { place: string | null }} `none` — another person's phone, or it told nothing */
export function clockHere(body, view, { env = process.env, dir, lang, now = Date.now() }) {
  const kept = keptZone(dir), before = typeof body.before === 'string' ? body.before.slice(0, 64) : null
  const place = mayTurn(view) && theirClock(view, kept) ? placeOf(phoneOf(body.phone), lang, now, [kept?.tz, before]) : null
  return place ? { ...moveSeen({ env, to: place, by: 'phone', before, now: new Date(now) }), place } : { road: 'none', asked: null, place: null }
}

/** What living by another clock means for what is planned (core step 1036-5): the card of «Настройки» says it before the press and after it. `by`, `was` — both clocks as they stand in «по …»; `repeats`, `left` — how many
 *  repeat, how many dated ones keep the former clock. null — no such zone, or the same one. @param {Parameters<typeof changeOf>[0]} plan @param {{ was: string, tz: unknown, lang: string, now?: number }} q */
export function changeSeen(plan, { was, tz, lang, now = Date.now() }) {
  const to = nameOf(tz)
  if (!to || to === was) return null
  const { repeats, left } = changeOf(plan, { was, tz: to, now })
  return { by: byOf(to, lang), was: byOf(was, lang), repeats, left: left.length }
}

/** Every clock of the planet, west to east, and apart from them the one this phone lives by. Nobody stands apart when the phone shows another hour than its zone has (old tables, an hour set by hand):
 *  the hour they see is found in the list. @param {{ phone?: string | null, off?: number | null, lang: string, now?: number }} q */
export function clocksOf({ phone = null, off = null, lang, now = Date.now() }) {
  const own = nameOf(phone), theirs = own && (off === null || offOf(now, own) === off)
  return { here: theirs ? wallOf(now, own, lang) : null, rows: rowsAt(now, lang, setClock().tz) }
}

const phoneOf = (p) => (p && typeof p === 'object' ? { tz: typeof p.tz === 'string' ? p.tz.slice(0, 64) : null, off: Number.isInteger(p.off) && Math.abs(p.off) <= 15 * 60 ? p.off : null } : null)

/** «Да, совпадает» → the clock is kept and this process lives by it · or the second question: the phone shows another hour · null: no such zone.
 *  @param {Record<string, unknown>} press @param {{ dir: string, who: string, lang: string, now?: number }} io @returns {{ kept: Wall, asked: import('./clock-asked.mjs').Asked | null, stays: boolean } | { ask: { phone: Wall, shown: Wall } } | null} `asked` — the question that stood; `stays` — they live on by the former clock */
export function clockPressed(press, { dir, who, lang, now = Date.now() }) {
  const m = meant({ shown: String(press.tz ?? '').slice(0, 64), chosen: press.chosen === true, sure: press.sure === true, phone: phoneOf(press.phone), lang }, now)
  if (!m) return null
  if ('ask' in m) return { ask: { phone: wallOf(now, m.ask.phone, lang), shown: wallOf(now, m.ask.shown, lang) } }
  const { zone, asked, stays } = clockChosen(dir, { tz: m.keep, who, against: m.against }, new Date(now))
  return { kept: wallOf(now, zone.tz, lang), asked, stays }
}
