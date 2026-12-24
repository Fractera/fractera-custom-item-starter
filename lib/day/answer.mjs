// THE PERSON ANSWERED THE DAY (core step 1009): one press in the Mini App — an hour that fits, «leave it as it is», or back again. The calendar moves
// first (`move.mjs`), then the question's own message turns into its outcome, in Telegram and in the matter's chat alike (993-15), with what the day
// says of the new hour. A question whose matter went another way says so and changes nothing.
import { NextRefused } from '../projects/next.mjs'
import { ALONE } from '../projects/my-places.mjs'
import { closeAsk, personZone } from '../projects/telegram.mjs'
import { dayAsks, getDayAsk, turnDayAsk } from './asks.mjs'
import { fitDone, fitStory } from './fit-words.mjs'
import { moveAll } from './move.mjs'
import { entrySaid } from './say.mjs'

/** @typedef {{ env?: Record<string, string | undefined>, lang?: string, person?: { who: string | null, alone: boolean }, now?: Date }} How */

/** The question's messages become its outcome; a Telegram that does not answer never undoes the person's press. */
const close = (sql, env, ask, text) => closeAsk(sql, env, { ask, text }).catch(() => null)

/** «🕐 На 13:00»: the matter of this question to that hour. → { line } what the window and the message say
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir @param {{ id: string, to: number }} q @param {How} [how] @param {Parameters<typeof entrySaid>[4]} [io] */
export async function takeTime(sql, dir, { id, to }, { env = process.env, lang = 'en', person = ALONE, now = new Date() } = {}, io = {}) {
  const ask = await getDayAsk(sql, id)
  if (ask?.kind !== 'time') throw new NextRefused('no-ask', 'no such question')
  const zone = personZone(env)
  const { title, at, entry } = ask.data
  const taken = (a) => a.state === 'taken' && a.data.to === to, again = { line: fitDone({ lang, zone, title, at, to, how: 'moved' }), to, was: at, again: true }
  if (taken(ask)) return again
  try {
    // the question turns with the hour: a new one about this entry ends the open one, so it must be turned before the next is asked
    const moved = await moveAll(sql, dir, [{ entry, at: to, said: fitStory({ lang, zone, at: ask.data.to ?? at, to }) }], now, { id, state: 'taken', more: () => ({ to }), still: (a) => ['new', 'asked', 'taken'].includes(a.state) && !taken(a) })
    if (!moved) return again
  } catch (e) {
    if (!(e instanceof NextRefused) || e.code === 'past') throw e
    const line = fitDone({ lang, zone, title, at, how: 'gone' })
    if (await turnDayAsk(sql, id, 'gone')) await close(sql, env, id, line)
    return { line, gone: true }
  }
  // the day says of the new hour what it says of any: when to leave — in the same message; the row it left is taken here
  const said = await entrySaid(sql, dir, entry, { env, lang, person, now: Math.floor(now.getTime() / 1000) }, io).catch(() => null)
  if (said?.ask) await turnDayAsk(sql, said.ask, 'gone')
  const line = [fitDone({ lang, zone, title, at, to, how: 'moved' }), said?.line].filter(Boolean).join('\n')
  await close(sql, env, id, line)
  return { line, to, was: at }
}

/** «Оставить 12:20», or back to it after a press: the hour the person named first stands. @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir @param {{ id: string }} q @param {How} [how] */
export async function leaveTime(sql, dir, { id }, { env = process.env, lang = 'en', now = new Date() } = {}) {
  const ask = await getDayAsk(sql, id)
  if (ask?.kind !== 'time') throw new NextRefused('no-ask', 'no such question')
  const zone = personZone(env)
  const { title, at, entry, to, leave, by } = ask.data
  if (ask.state === 'taken') await moveAll(sql, dir, [{ entry, at, said: fitStory({ lang, zone, at: to, to: at }) }], now, { id, state: 'left', still: (a) => a.state === 'taken' })
  const line = fitDone({ lang, zone, title, at, how: 'kept', leave: ask.data.alarm ? leave : null, by })
  await turnDayAsk(sql, id, 'left', null, ['new', 'asked', 'taken'])
  await close(sql, env, id, line)
  return { line }
}

/** This matter's hour is being set anew: what was asked about its hour before is answered by it. → how many questions ended */
export async function endAsksOf(sql, file, { env = process.env, lang = 'en' } = {}) {
  const open = (await dayAsks(sql, { kind: 'time' })).filter((a) => a.data.file === file)
  for (const a of open) {
    await turnDayAsk(sql, a.id, 'gone')
    if (a.state === 'asked') await close(sql, env, a.id, fitDone({ lang, zone: personZone(env), title: a.data.title, at: a.data.at, how: 'gone' }))
  }
  return open.length
}
