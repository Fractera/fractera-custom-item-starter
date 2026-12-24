// THE PROPOSAL KEPT AND ANSWERED (core step 1009, line 4): what the engine proposes for a day (`offer.mjs`) stands as one question of `tg_day_asks` (kind
// `plan`, its key — what moves, with whom and beside what), on «Карта дня» and, once, as a line of the chat; «Принять» moves everything it names in one go or
// nothing (`move.mjs`), «Вернуть как было» puts it back, «Не надо» ends it for good.
// 🔒 One open proposal for a day; what was left, or taken and put back, is never offered again; a day that changed ends the one that no longer fits.
import { isoOf } from '../day-words.mjs'
import { NextRefused } from '../projects/next.mjs'
import { ALONE } from '../projects/my-places.mjs'
import { closeAsk, personZone } from '../projects/telegram.mjs'
import { dayAsks, getDayAsk, newDayAsk, turnDayAsk } from './asks.mjs'
import { dayHeld } from './fit.mjs'
import { moveAll } from './move.mjs'
import { offerIn } from './offer.mjs'
import { offerWords, planDone, planStory } from './offer-words.mjs'

/** @typedef {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} Sql */
/** @typedef {{ env?: Record<string, string | undefined>, lang?: string, person?: { who: string | null, alone: boolean }, now?: Date }} How */
/** @typedef {import('./offer-words.mjs').OfferSaid & { id: string, day: string, fresh: boolean }} PlanAsk `fresh` — nobody was told of it before */

const EVERY = ['new', 'asked', 'taken', 'left', 'gone']
/** A Telegram that does not answer never undoes the person's press. */
const close = (sql, env, id, text) => closeAsk(sql, env, { ask: id, text }).catch(() => null)
/** A day by its first second, `YYYY-MM-DD` on this computer's clock — the calendar's own. */
const dateOfDay = (from) => isoOf(new Date((from + 43_200) * 1000))

/**
 * The proposal for the day of a moment, counted anew. @param {Sql} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ at: number, state?: 'new' | 'asked', file?: string | null, env?: Record<string, string | undefined>, lang?: string, person?: { who: string | null, alone: boolean }, zone?: string | null, now?: number }} q
 *   `state` — `new`: a line of the chat waits for this matter's answer (`file`); `asked`: it stands on a screen
 * @param {Parameters<typeof offerIn>[2]} [io] @returns {Promise<{ offer: PlanAsk | null, away?: 'none' | 'silent' }>}
 */
export async function offerFor(sql, dir, { at, state = 'asked', file = null, env = process.env, lang = 'en', person = ALONE, zone = null, now = Math.floor(Date.now() / 1000) }, io = {}) {
  const wall = zone ?? personZone(env)
  const day = await dayHeld(sql, dir, { at, person, zone: wall, now })
  const from = day.q.from, iso = dateOfDay(from)
  const [before, times] = await Promise.all([dayAsks(sql, { kind: 'plan', day: from, states: EVERY }), dayAsks(sql, { kind: 'time', states: ['left'] })])
  const refused = new Set(before.filter((a) => a.state === 'left' || a.state === 'taken').map((a) => a.key))
  const r = await offerIn(day, { refused, held: new Set(times.map((a) => a.data.entry)) }, io)
  if (!r.ok) return { offer: null, away: r.away }
  const open = before.filter((a) => a.state === 'new' || a.state === 'asked')
  const same = r.offer ? open.find((a) => a.key === r.offer.key) ?? null : null
  for (const a of open) if (a !== same && await turnDayAsk(sql, a.id, 'gone') && a.state === 'asked') await close(sql, env, a.id, planDone({ lang, zone: wall, how: 'gone' }))
  if (!r.offer) return { offer: null }
  const said = offerWords({ lang, zone: wall, day: iso, today: isoOf(new Date(now * 1000)), offer: r.offer })
  const data = { ...said, file, moves: r.offer.rows.filter((m) => m.moved).map((m) => ({ entry: m.entry, title: m.title, from: m.from, was: m.was })) }
  if (same) {
    await turnDayAsk(sql, same.id, same.state, { ...data, file: file ?? same.data.file })
    return { offer: { ...said, id: same.id, day: iso, fresh: false } }
  }
  return { offer: { ...said, id: await newDayAsk(sql, { kind: 'plan', key: r.offer.key, day: from, data, state }), day: iso, fresh: !before.some((a) => a.key === r.offer.key) } }
}

const planOf = async (sql, id) => { const ask = await getDayAsk(sql, id); if (ask?.kind !== 'plan') throw new NextRefused('no-ask', 'no such proposal'); return ask }
/** The calendar said no: the day is another one, and the proposal ends with it. */
async function ended(sql, env, id, e, words) {
  if (!(e instanceof NextRefused)) throw e
  if (await turnDayAsk(sql, id, 'gone', null, ['new', 'asked', 'taken'])) await close(sql, env, id, words)
  return { line: words, gone: true }
}

/** «Принять»: everything it names stands at its new hour, or nothing does. @param {Sql} sql @param {string} dir @param {{ id: string }} q @param {How} [how] @returns {Promise<{ line: string, gone?: true, again?: true }>} */
export async function takePlan(sql, dir, { id }, { env = process.env, lang = 'en', now = new Date() } = {}) {
  const ask = await planOf(sql, id), zone = personZone(env), done = planDone({ lang, zone, how: 'taken', moves: ask.data.moves })
  if (ask.state === 'taken') return { line: done, again: true }
  const gone = planDone({ lang, zone, how: 'gone' })
  if (ask.state === 'left' || ask.state === 'gone') return { line: gone, gone: true }
  try {
    const moved = await moveAll(sql, dir, ask.data.moves.map((m) => ({ entry: m.entry, at: m.from, said: planStory({ lang, zone, was: m.was, from: m.from }) })), now, { id, state: 'taken',
      more: (was) => ({ back: was.map((w) => ({ entry: w.entry, at: w.at, day: w.was === null })) }), still: (a) => a.state === 'new' || a.state === 'asked' })
    if (!moved) return { line: done, again: true }
  } catch (e) { return ended(sql, env, id, e, gone) }
  await close(sql, env, id, done)
  return { line: done }
}

/** «Не надо» — it is not offered again; after a take — «Вернуть как было»: every matter where it stood, one with no hour has none again. @param {Sql} sql @param {string} dir @param {{ id: string }} q @param {How} [how] @returns {Promise<{ line: string, gone?: true }>} */
export async function leavePlan(sql, dir, { id }, { env = process.env, lang = 'en', now = new Date() } = {}) {
  const ask = await planOf(sql, id), zone = personZone(env), back = ask.state === 'taken'
  if (back) {
    try { await moveAll(sql, dir, ask.data.back.map((m) => ({ ...m, said: planStory({ lang, zone, was: null, from: m.at, back: true }) })), now, { id, state: 'left', still: (a) => a.state === 'taken' }) } catch (e) { return ended(sql, env, id, e, planDone({ lang, zone, how: 'gone' })) }
  }
  const line = planDone({ lang, zone, how: back ? 'back' : 'left' })
  await turnDayAsk(sql, id, 'left', null, ['new', 'asked', 'taken'])
  await close(sql, env, id, line)
  return { line }
}
