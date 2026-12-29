// WHAT A PAGE IS TOLD OF THE CLOCK (core step 1036-5): the zone's name and when its wall changes, two years behind and two ahead. The server alone counts a zone (`cron/moment.cjs`); the page adds and draws
// (`clock-wall.mjs`). The layouts of the Mini App, the mail, the browser and the admin's pages print it before the first widget (`clockScript`), and the clock's door says it anew: a page drawn months ago is right again.
import { setClock } from './clock.mjs'
import { turnsBy } from './clock-wall.mjs'
import { offOf } from './zones.mjs'

/** @type {{ key: string, turns: [number, number][] }} */
let kept = { key: '', turns: [] }
/** Every change of that zone's wall about this moment, counted once a day. @param {string} tz @param {number} [now] ms */
export function turnsOf(tz, now = Date.now()) {
  const key = `${tz} ${Math.floor(now / 86_400_000)}`
  if (kept.key !== key) kept = { key, turns: turnsBy((ms) => offOf(ms, tz), now) }
  return kept.turns
}

/** The clock of a page: whose zone it is and its turns. @param {number} [now] ms */
export function pageClock(now = Date.now()) {
  const { tz } = setClock()
  return { tz, turns: turnsOf(tz, now) }
}
/** The line a layout prints before its first widget: the questions a screen asks with its first frame count their day by it too. @param {ReturnType<typeof pageClock>} told */
export const clockScript = (told) => `self.__clock=${JSON.stringify(told).replace(/</g, '\\u003c')}`
