// THE CLOCKS OF THE WORLD FOR A PERSON TO CHOOSE FROM (core step 1036-4). The names and the rows stand in `lib/zones.json`, made by `npm run build:zones`; what hour each of them shows
// is counted here, at the moment it is asked. The server alone reads this: a page gets the rows it draws, never the table, and counts no zone itself.
import table from './zones.json' with { type: 'json' }
import { wallAt } from './cron/moment.cjs'

const { names, old, rows } = table
const at = (lang) => (lang === 'ru' ? 'ru' : 'en')

/** The name a zone is kept under: «Asia/Calcutta» → «Asia/Kolkata», for a new Linux has no file of the old one. null — no such zone. @param {unknown} tz @returns {string | null} */
export function nameOf(tz) {
  const said = String(tz ?? '').trim()
  if (!said) return null
  let known
  try { known = new Intl.DateTimeFormat('en', { timeZone: said }).resolvedOptions().timeZone } catch { return null } // @person — the zone they named, by the name the tables know it under
  if (names[said]) return said
  const now = old[said] ?? old[known] ?? known // «US/Pacific», «Europe/Belfast»: by the name they stand for
  return names[now] ? now : said
}
const lineOf = (tz) => names[nameOf(tz) ?? '']
/** «Владивосток». A zone younger than the table — by its own last word. @param {string} tz @param {string} lang */
export const cityOf = (tz, lang) => lineOf(tz)?.[lang === 'ru' ? 0 : 2] ?? String(tz).split('/').at(-1).replaceAll('_', ' ')
/** «(по) Владивостоку»; every language but Russian takes the name as it is. @param {string} tz @param {string} lang */
export const byOf = (tz, lang) => (lang === 'ru' ? lineOf(tz)?.[1] : null) ?? cityOf(tz, lang)

/** How far a wall stands from Greenwich at that moment, in minutes to the east. @param {number} ms @param {string} tz */
export function offOf(ms, tz) {
  const w = wallAt(ms, tz)
  return (Date.parse(`${w.start}T${w.time}:00Z`) - (ms - (ms % 60_000))) / 60_000
}

/** Every clock of the planet once, from west to east, within one hour by the alphabet. `mine` — the row this zone stands in.
 *  @param {number} ms @param {string} lang @param {string} [mine] @returns {{ tz: string, label: string, off: number, mine?: true }[]} */
export function rowsAt(ms, lang, mine) {
  const l = at(lang), own = nameOf(mine)
  return rows.map((r) => ({ tz: r[l][0], label: r[l][1], off: offOf(ms, r[l][0]), ...(own && r.of.includes(own) ? { mine: /** @type {const} */ (true) } : {}) }))
    .sort((a, b) => a.off - b.off || a.label.localeCompare(b.label, l))
}
/** A clock of the world whose wall stands so far from Greenwich now, or null. @param {number} ms @param {number} off @param {string} lang */
export const showing = (ms, off, lang) => rowsAt(ms, lang).find((r) => r.off === off)?.tz ?? null
