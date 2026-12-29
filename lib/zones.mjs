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

/** «во Владивостоке», «на Канарских островах», «in Vladivostok». @param {string} tz @param {string} lang */
export const inOf = (tz, lang) => (lang === 'ru' ? lineOf(tz)?.[3] : null) ?? `${lang === 'ru' ? 'в' : 'in'} ${cityOf(tz, lang)}`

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
const bare = (s) => String(s).toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}/_+]+/gu, ' ').trim()
/** The zone a person means by a place, as the list shows it («Владивосток · 23:24», «Мадрид, Париж, Берлин»), as they say it («по Владивостоку», «Berlin»), or a zone's own name. null — no such place here.
 *  @param {unknown} words @returns {string | null} */
export function zoneSaid(words) {
  const said = String(words ?? '').replace(/\s*·?\s*\d{1,2}:\d{2}\s*$/, '').trim(), key = bare(said).replace(/^по /, '')
  if (!key) return null
  if (/^(?:UTC|[A-Za-z_]+\/[A-Za-z0-9_+\-/]+)$/.test(said)) return nameOf(said)
  for (const r of rows) for (const l of ['ru', 'en']) if (bare(r[l][1]) === key) return r[l][0]
  return Object.keys(names).find((tz) => names[tz].some((n) => bare(n) === key)) ?? null
}
/** A Russian name with no ending: «Москвы», «Москва» → «москв»; «Дубая», «Дубай» → «дуб». */
const stem = (word) => bare(word).replace(/[аеиоуыэюяйь]+$/u, '')
/** Adjectives that part from their city by more than an ending. */
const APART = { москов: 'Europe/Moscow', гринвич: 'UTC' }
let stems
/** The zone of a city whose name stands in another form: «(по времени) Лондона», «(по) лондонск(ому времени)». Two cities under one stem are none. @param {string} word @param {boolean} [adjective] @returns {string | null} */
export function zoneByStem(word, adjective = false) {
  if (!stems) {
    stems = new Map()
    for (const [tz, [ru]] of Object.entries(names)) { const k = stem(ru); if (k.length > 1) stems.set(k, stems.has(k) && stems.get(k) !== tz ? null : tz) }
  }
  if (!adjective) return stems.get(stem(word)) ?? null
  const said = bare(word), root = stem(said.replace(/[сц]к$/u, ''))
  return APART[root] ?? [root, root.replace(/ж$/u, 'г'), said].reduce((found, k) => found ?? stems.get(k) ?? null, /** @type {string | null} */ (null))
}
/** A clock of the world whose wall stands so far from Greenwich now, or null. @param {number} ms @param {number} off @param {string} lang */
export const showing = (ms, off, lang) => rowsAt(ms, lang).find((r) => r.off === off)?.tz ?? null
