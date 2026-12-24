// AN ENTRY AGAINST ITS DAY, IN WORDS (core step 1009): the one road from «this matter now stands at this minute» to what the person hears of it —
// for the commands (`npm run projects -- next | event | add`), the router's and the ears' times, and the Mini App's doors alike. The hour is set first,
// as the person said it: a silent engine never keeps a matter off the calendar. Then the engine is asked, and code words its answer.
// A line that says when to leave goes under the answer; what does not fit is a question with its buttons, a message of its own (Roma, 2026-12-21,
// Telegram 3524: «интерактивные кнопки нужно отправлять вторым сообщением»). Both wait as rows of `tg_day_asks` until the matter's answer takes them.
import { entryOf, readSchedule } from '../cron/pen.mjs'
import { isoOf } from '../day-words.mjs'
import { isCheck, MODES } from '../projects/clock.mjs'
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { personZone } from '../projects/telegram.mjs'
import { placeOfEntry } from '../projects/where.mjs'
import { dayAsks, newDayAsk, turnDayAsk } from './asks.mjs'
import { firstAt, lastsOf } from './day.mjs'
import { dayAround, fitFor } from './fit.mjs'
import { fitWords, whenWords } from './fit-words.mjs'
import { lookWord } from './offer-words.mjs'
import { settledOf } from './kinds.mjs'

/** An answer not given within this time is not the answer of these words any more. */
const FRESH_S = 30 * 60

/** `hour` — the line asks for the hour of a day already named
 *  @typedef {{ line: string | null, alarm: boolean, hour?: boolean, took?: string | null, buttons: { label: string, href: string }[], ask: string | null, away?: 'none' | 'silent' }} Said */
/**
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar) @param {string} id — the entry
 * @param {{ env?: Record<string, string | undefined>, lang?: string, person?: { who: string | null, alone: boolean }, now?: number, took?: string | null }} [q] `took` — which
 *   place of the map its words were taken for (`tookWords`): told with the matter's answer whatever the day says @param {{ day?: typeof import('../maps/engine.mjs').countDay }} [io]
 * @returns {Promise<Said | null>} null — nothing to ask: no place on the map and no kind, no minute, or an agent's own work
 */
export async function entrySaid(sql, dir, id, { env = process.env, lang = 'en', person = ALONE, now = Math.floor(Date.now() / 1000), took = null } = {}, io = {}) {
  const s = entryOf(readSchedule(dir), id)
  if (!s?.thread || isCheck(s)) return null
  const at = firstAt(s)
  /** The place alone waits for the answer: the day has nothing to say. A doctor «tomorrow» with no hour is asked for it, by code: its hour is the doctor's, and
   *  everything else of that day goes around it (Roma, 2026-12-23, Telegram 4088). */
  const placeOnly = async () => {
    const line = s.timeless && s.event !== MODES.work && s.enabled !== false && settledOf(s.what) ? whenWords({ lang, title: s.name }) : null
    if (took || line) await newDayAsk(sql, { kind: 'time', key: s.id, day: dayAround(at).from, data: { file: s.thread, entry: s.id, at, title: s.name, line, took, alarm: false } })
    return line ? { line, alarm: false, hour: true, buttons: [], ask: null } : null
  }
  if (s.timeless || s.event === MODES.work || s.enabled === false || at <= now) return placeOnly()
  const zone = personZone(env)
  const place = placeOfEntry(s, await listMyPlaces(sql, person))
  const fit = await fitFor(sql, dir, { at, minutes: lastsOf(s), place, what: s.what ?? null, wait: s.wait ?? null, except: [s.id], person, zone, now }, io)
  const words = fit?.ok ? fitWords({ lang, zone, title: s.name, at, what: s.what ?? null, fit }) : null
  if (!words?.line) {
    await placeOnly()
    return fit ? { line: null, alarm: false, buttons: [], ask: null, ...(fit.ok ? {} : { away: fit.away }) } : null
  }
  const data = { file: s.thread, entry: s.id, at, title: s.name, took, line: words.line, alarm: words.alarm, free: fit.free, leave: words.leave, by: fit.by, buttons: words.buttons }
  const ask = await newDayAsk(sql, { kind: 'time', key: s.id, day: dayAround(at).from, data })
  return { line: words.line, alarm: words.alarm, ask, buttons: buttonsOf(words.buttons, ask, lang) }
}
const buttonsOf = (list, ask, lang) => list.map((b) => ({ label: b.label, href: `/${lang}/tg/day/${ask}${b.keep ? '?keep=1' : b.to === null ? '' : `?to=${b.to}`}` }))

/** What waits to be said with this answer: the lines under it and the questions after it, each taken once. @param {{ files: string[], lang: string, now?: number }} q
 *  @returns {Promise<{ lines: string[], asks: { id: string, text: string, buttons: { label: string, href: string }[] }[] }>} */
export async function takeSaid(sql, { files, lang, now = Math.floor(Date.now() / 1000) }) {
  const rows = (await dayAsks(sql, { kind: 'time', states: ['new'], since: now - FRESH_S })).filter((r) => files.includes(r.data.file)).reverse()
  const lines = [], asks = []
  for (const r of rows) {
    if (r.data.took) lines.push(r.data.took)
    if (r.data.alarm) { asks.push({ id: r.id, text: r.data.line, buttons: buttonsOf(r.data.buttons ?? [], r.id, lang) }); continue }
    await turnDayAsk(sql, r.id, 'gone')
    if (r.data.line) lines.push(r.data.line)
  }
  // the day made lighter is offered under a day that holds: while an hour does not fit, that is the one question
  for (const r of (await dayAsks(sql, { kind: 'plan', states: ['new'], since: now - FRESH_S })).filter((x) => files.includes(x.data.file))) {
    if (asks.length) { await turnDayAsk(sql, r.id, 'gone'); continue }
    asks.push({ id: r.id, text: r.data.chat, buttons: [{ label: lookWord(lang), href: `/${lang}/tg/geochron?day=${isoOf(new Date((r.day + 43_200) * 1000))}` }] })
  }
  return { lines, asks }
}

/** The same for a screen that waits: the answer of a moment, or null — a sleeping engine keeps nobody at a spinner. What is said here is said once: a
 *  line belongs to this screen alone, a question stands open for its window. @param {Parameters<typeof entrySaid>} a @param {number} [ms] @returns {Promise<Said | null>} */
export async function saidNow([sql, dir, id, q, io], ms = 5000) {
  let timer
  const late = new Promise((r) => { timer = setTimeout(() => r(null), ms) })
  const r = await Promise.race([entrySaid(sql, dir, id, q, io).catch(() => null), late])
  clearTimeout(timer)
  if (r?.ask) await turnDayAsk(sql, r.ask, r.alarm ? 'asked' : 'gone')
  return r
}
