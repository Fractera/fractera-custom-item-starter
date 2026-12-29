// THE QUESTION ABOUT THEIR CLOCK THAT STANDS (core step 1036-6; Roma, 2026-12-29, Telegram 5901: «нам нужно синхронизировать часы для дальнейшего взаимодействия пожалуйста выберите из списка вашей текущей часовой пояс»).
// One file beside `zone.json`, there only while an answer is awaited:
//   { kind: 'moved', at, tz, was, by: 'phone' | 'words', said?, named?, chat?, msg?, former? }   they were seen in `tz` and live by `was`: which of the two is theirs now
//                                                                                     (`msg` — the alarm in that chat, `former` — the one about another place that it takes over)
//   { kind: 'first', at, tz, chat, msg }                                                nobody has confirmed any clock, and the clocks of the world stand as keys under the input line of that chat
// 🔒 Nothing is switched in silence: until they choose, `was` goes on, and no new hour of theirs is taken, for nobody knows by which of the two it was said (`clockSure`).
// The node's hook reads this one file to know that a press may come as the person's own words; `lib/cron/pen.mjs` reads it before an hour is kept, so nothing of the calendar is imported here.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { dataDirOf, zoneHere } from './clock.mjs'
import { keepZone, keptZone } from './clock-confirm.mjs'
import { clash } from './cron/moment.cjs'
import { nameOf } from './zones.mjs'

/** @typedef {{ kind: 'moved' | 'first', at: string, tz: string, was?: string, by?: 'phone' | 'words', said?: string, named?: boolean, chat?: string, msg?: number, former?: number }} Asked */

export const askedFileOf = (dir) => join(dir, 'channel', 'telegram', 'clock-ask.json')

/** What they are asked at this moment, or null. A question that answered itself is none: another clock is kept by now, or the two of it show one hour the year round.
 *  @param {string | null | undefined} dir — the element's data folder @param {number} [now] @returns {Asked | null} */
export function askedAt(dir, now = Date.now()) {
  if (!dir) return null
  let q
  try { q = JSON.parse(readFileSync(askedFileOf(dir), 'utf8')) } catch { return null }
  if (!nameOf(q?.tz)) return null
  const kept = keptZone(dir)
  if (q.kind === 'first') return kept ? null : q
  return q.kind === 'moved' && kept && kept.tz === q.was && clash(q.was, q.tz, now) ? q : null
}
/** Whole or not at all, as `zone.json`. @param {string} dir @param {Asked} q */
export function keepAsked(dir, q) {
  const file = askedFileOf(dir), part = `${file}.${process.pid}.part`
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(part, `${JSON.stringify(q, null, 2)}\n`)
  renameSync(part, file)
  return q
}
export const dropAsked = (dir) => rmSync(askedFileOf(dir), { force: true })

/** May an hour of theirs be taken: they confirmed whose clock it is, and are not asked at this moment whether it is still theirs. @param {Record<string, string | undefined>} [env] */
export const clockSure = (env = process.env) => zoneHere(env).from === 'person' && askedAt(dataDirOf(env))?.kind !== 'moved'
/** The zone an hour of theirs goes by now; null — nobody knows, and only an hour of a place can be kept. @param {Record<string, string | undefined>} [env] @returns {string | null} */
export const sureZone = (env = process.env) => (clockSure(env) ? zoneHere(env).tz : null)

/** They have said whose hour it is, by whatever road: the clock is kept and the question stands no more, in one breath — what waits for it is thought over the next moment. Who stays by the clock they lived by keeps its very
 *  name, and the place they were seen in is remembered (`against`): this same trip is not asked about again.
 *  @param {string} dir @param {Parameters<typeof keepZone>[1]} what @param {Date} [now] @returns {{ zone: ReturnType<typeof keepZone>, asked: Asked | null, stays: boolean }} */
export function clockChosen(dir, what, now = new Date()) {
  const asked = askedAt(dir, now.getTime()), stays = asked?.kind === 'moved' && !clash(what.tz, String(asked.was), now.getTime())
  const zone = keepZone(dir, stays ? { ...what, tz: String(asked.was), against: asked.tz } : what, now)
  dropAsked(dir)
  return { zone, asked, stays }
}
