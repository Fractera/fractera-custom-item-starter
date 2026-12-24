// HOW LONG IT TAKES (core step 1011-11; Roma, 2026-12-24, Telegram 4374: «ты же должен мне обязательно спросить сколько она продолжается … мне кажется это фатальная дыра»). A head put an «honest usual estimate» in
// silence, and the road, the free hours and every clash of the day were counted from it. 🔒 What the person said is read by code and never asked again; what nobody said is asked, and «не знаю» leaves no made-up end.
import { MIND } from './events.mjs'
import { wordsIn } from './guests.mjs'

/** Nobody plans how long these take: a call, a letter, a pickup, what goes without them. */
const SHORT = new Set(['call', 'mail', 'runs', 'wait', 'fetch', 'traffic', 'ride'])
const NUM = { один: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, десять: 10, пятнадцать: 15, двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, one: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 }
/** «до трёх» */
const TILL = { часу: 1, двух: 2, трех: 3, четырех: 4, пяти: 5, шести: 6, семи: 7, восьми: 8, девяти: 9, десяти: 10, одиннадцати: 11, двенадцати: 12 }
const W = Object.keys(NUM).join('|'), N = `\\d{1,3}(?:[.,]\\d)?|${W}`
const HOUR = 'час(?:а|ов|ик|ика)?|hours?|hrs?|horas?|ч|h', MIN = 'мин(?:ут[ауы]?|уток)?|minutes?|mins?|minutos?'
/** «в 12 часов дня» is an hour of the clock, not a length. */
const CLOCK = '(?<!(?:^|[^\\p{L}])(?:в|к|с|до|после|at|by|from|a las)\\s)', DAY = '(?!\\s*(?:дня|утра|вечера|ночи|a\\.?m|p\\.?m))'
const num = (v) => NUM[v] ?? Number(String(v).replace(',', '.'))
const RE = (s) => new RegExp(`(?<![\\p{L}\\p{N}.,:])${s}`, 'giu')
/** The lengths that stand in these words, in minutes; `at` — when the thing begins, for «до трёх часов» said as «до 15:00». Pure. @param {string} text @param {{ at?: string | null }} [q] @returns {number[]} */
export function lengthsIn(text, { at = null } = {}) {
  let t = String(text ?? '').toLowerCase().replace(/ё/g, 'е')
  const out = [], take = (re, f) => { t = t.replace(re, (...m) => { const v = f(m); if (v > 0 && v <= 1440) out.push(Math.round(v)); return ' ' }) }
  const clock = (h, m) => Number(h) * 60 + Number(m ?? 0)
  take(RE('(?:с|from|de)\\s+(\\d{1,2})(?:[:.](\\d{2}))?\\s+(?:до|to|till|until|a)\\s+(\\d{1,2})(?:[:.](\\d{2}))?(?!\\d)'), (m) => clock(m[3], m[4]) - clock(m[1], m[2]))
  // «до трёх» said of what begins at noon is three in the afternoon
  if (at) take(RE(`(?:до|till|until|hasta(?: las)?)\\s+(\\d{1,2}|${Object.keys(TILL).join('|')})(?:[:.](\\d{2}))?(?![\\d\\p{L}])`), (m) => { const from = clock(...at.split(':')), to = clock(TILL[m[1]] ?? m[1], m[2]); return (to <= from ? to + 720 : to) - from })
  take(RE('(?:полтора часа|часа полтора|an hour and a half|hora y media)'), () => 90)
  take(RE('(?:полчас\\p{L}*|half an hour|media hora)'), () => 30)
  take(RE(`${CLOCK}(${N})\\s*(?:${HOUR})(?!\\p{L})${DAY}\\s*(?:и\\s+|and\\s+)?(\\d{1,2})\\s*(?:${MIN})(?!\\p{L})`), (m) => num(m[1]) * 60 + Number(m[2]))
  take(RE(`${CLOCK}(${N})\\s*(?:${HOUR})(?!\\p{L})${DAY}`), (m) => num(m[1]) * 60)
  take(RE(`(?:часа|часов|часика)\\s+(${W})(?!\\p{L})${DAY}`), (m) => num(m[1]) * 60)
  take(RE(`(${N})\\s*(?:${MIN})(?!\\p{L})`), (m) => num(m[1]))
  take(RE(`(?:минут|минуток)\\s+(?:на\\s+)?(${N})(?!\\p{L})`), (m) => num(m[1]))
  take(RE('(?:(?:на|займет|примерно|около|где-то|максимум)\\s+)(?:час|часик)(?!\\p{L})(?!\\s*(?:дня|ночи))'), () => 60)
  if (/^\s*(?:час|часик|an hour|una hora)[.!]?\s*$/.test(t)) out.push(60)
  return out
}

/** Is it asked how long this event takes: it has its hour, it is no trifle, and nobody said its length. `texts` — what the person said in this matter; `trip` — several shops
 *  were chosen for one errand (`event` — the errand itself): it is asked once, about the whole trip, before its hour, and shared among them. → false | 'now' | 'early'. Pure. */
export function lengthUnknown(e, { texts, trip = null }) {
  if (MIND.has(e.what) || SHORT.has(e.what) || e.mode === 'work' || e.minutes === 0) return false
  if (texts.some((t) => lengthsIn(t).includes(e.minutes))) return false
  if (trip && e.what === 'errand') return trip.event === e.id && !trip.shared ? 'early' : false
  return 'now'
}

/** One word in two of its forms, long words by their root: «кулинарный» — «кулинарии», never «крови» — «кран». */
export const sameRoot = (a, b) => { const n = Math.min(a.length, b.length), keep = Math.max(4, n - 2); return a === b || (n >= 5 && a.slice(0, keep) === b.slice(0, keep)) }
/** The keys of the question, his own four (4376); another length is said in words. */
export const LENGTHS = [30, 60, 90, 120]
const COMMON = new Set(['встреча', 'дело', 'сделать', 'купить', 'закупить', 'подготовить', 'meeting', 'make', 'prepare'])
/** How long the last thing of this kind stood in the calendar: the same kind and a word of its name in common, done already. Pure. → { title, minutes } | null
 *  @param {{ title: string, what?: string | null }} e @param {{ title: string, what?: string | null, minutes?: number | null }[]} done the newest first */
export function lastTime(e, done) {
  const mine = wordsIn(e.title).filter((w) => w.length > 3 && !COMMON.has(w))
  return done.find((d) => d.minutes > 0 && d.what === e.what && wordsIn(d.title).some((w) => w.length > 3 && mine.some((m) => sameRoot(m, w)))) ?? null
}
/** «45 минут», «1 час», «1,5 часа», «5 часов». Pure. */
export function lengthWord(m, lang = 'ru') {
  const h = m / 60
  if (lang !== 'ru') return m < 60 ? `${m} min` : `${h} ${h === 1 ? 'hour' : 'hours'}`
  return m < 60 ? `${m} минут` : `${String(h).replace('.', ',')} ${h === 1 ? 'час' : h < 5 ? 'часа' : 'часов'}`
}
