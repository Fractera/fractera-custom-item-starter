// THE PERSON HAS MOVED (core step 1036-6; Roma, 2026-12-29, Telegram 5901, 6053: «когда пользователь открывает Личный Штаб, начинает что-то писать, должно происходить сравнение»). Two roads lead here: their phone at every
// opening names its zone, and their own words are heard by whoever reads them anyway. Here is the rule — is it an arrival, and must they be asked — with the words of the alarm, its keys and what a press of one means.
// Pure: no file, no network; `lib/clock-ask.mjs` asks and answers, `lib/clock-asked.mjs` keeps the question.
// 🔒 An arrival is asked about, not a zone: the second trip to London asks again, a laptop that never leaves home asks nothing, and Madrid → Paris is silence, for the two show one hour the year round.
import { clash, wallAt } from './cron/moment.cjs'
import { byOf, cityOf, nameOf, offOf, rowsAt, showing, zoneSaid } from './zones.mjs'

/** @typedef {import('./clock-asked.mjs').Asked} Asked */

/** A trip told in words is asked about once a week: they say «я в Лондоне» every day of it. */
const WEEK = 7 * 86_400_000
/** Where they are now against the clock they live by.
 *   first — nobody has confirmed any clock yet · same — the two clocks are one the year round, and a question that stood answered itself · moved — ask them
 *   stays — nothing new: this device named the same clock at its last opening here, or they chose to live on by the old one with this very place in sight
 *  @param {{ kept: { tz: string, at: string, against?: string } | null, to: string, by: 'phone' | 'words', before?: string | null }} seen `before` — what this device named last time; null — it is here for the first time
 *  @param {number} [now] @returns {'first' | 'same' | 'stays' | 'moved'} */
export function moveOf({ kept, to, by, before = null }, now = Date.now()) {
  if (!kept) return 'first'
  if (!clash(kept.tz, to, now)) return 'same'
  const last = by === 'phone' ? nameOf(before) : null
  if (last) return clash(last, to, now) ? 'moved' : 'stays'
  const stayed = Boolean(kept.against) && !clash(String(kept.against), to, now)
  return stayed && (by === 'phone' || now - Date.parse(kept.at) < WEEK) ? 'stays' : 'moved'
}
/** Whose move it is: the one person of this bot, or among several the one who confirmed the clock. Somebody else who opens the same app has flown nowhere for them.
 *  @param {{ who: string, people: string[] }} viewer @param {{ who?: string } | null} kept */
export const theirClock = ({ who, people }, kept) => (people.length === 1 ? who === people[0] : !kept || kept.who === who)
/** The place a phone stands in: its own zone while it shows that zone's hour. An hour set by hand names no place, so the likeliest is taken: a clock they are known by that shows it (`near` — the one they live by, the one this phone
 *  stood by), else one of the same part of the world, else any. null — it told nothing. @param {{ tz?: string | null, off?: number | null } | null} phone @param {string} lang @param {number} [now] @param {(string | null | undefined)[]} [near] */
export function placeOf(phone, lang, now = Date.now(), near = []) {
  const own = nameOf(phone?.tz), told = Number.isFinite(phone?.off)
  if (!own && !told) return null
  const wall = told ? Number(phone?.off) : offOf(now, own)
  if (own && offOf(now, own) === wall) return own
  const known = [...near, own].flatMap((z) => nameOf(z) ?? []), part = (/** @type {string} */ z) => z.split('/')[0]
  return known.find((z) => offOf(now, z) === wall) ?? rowsAt(now, lang).find((r) => r.off === wall && known.some((z) => part(z) === part(r.tz)))?.tz ?? showing(now, wall, lang)
}

const WORDS = {
  ru: {
    seen: (was, tz) => `Вчера вы находились в часовом поясе ${was}, сегодня вы находитесь в часовом поясе ${tz}.`, now: (was, tz) => `До сих пор вы находились в часовом поясе ${was}, сейчас вы находитесь в часовом поясе ${tz}.`,
    list: 'Нам нужно синхронизировать часы для дальнейшего взаимодействия. Пожалуйста, выберите из списка ваш текущий часовой пояс.', key: 'Нам нужно синхронизировать часы для дальнейшего взаимодействия. Пожалуйста, выберите ваш текущий часовой пояс.',
    named: 'Вы назвали время: поставлю его, как только выберете.', stay: (by) => `Остаюсь по ${by}`, stays: (by, h) => `✅ Часы по-прежнему идут по ${by}, сейчас ${h}.`, back: (by) => `✅ Вы снова по ${by}, часы не меняю.`,
  },
  en: {
    seen: (was, tz) => `Yesterday you were in the time zone ${was}, today you are in the time zone ${tz}.`, now: (was, tz) => `Until now you were in the time zone ${was}, now you are in the time zone ${tz}.`,
    list: 'We need to synchronise the clock to go on. Please choose your current time zone from the list.', key: 'We need to synchronise the clock to go on. Please choose your current time zone.',
    named: 'You named an hour: I will set it as soon as you choose.', stay: (by) => `I stay by ${by}`, stays: (by, h) => `✅ The clock still goes by ${by}, it is ${h} there.`, back: (by) => `✅ You are back by ${by}, the clock stays as it is.`,
  },
}
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
const hourAt = (now, tz) => wallAt(now, tz).time
/** Did they live by that clock yesterday already: one confirmed this very day (two flights in a day) is no «yesterday». @param {{ at: string, tz: string } | null} kept @param {number} [now] */
export const livedYesterday = (kept, now = Date.now()) => !kept || wallAt(Date.parse(kept.at), kept.tz).start < wallAt(now, kept.tz).start

/** The alarm, in his own words. `list` — the clocks stand as keys under it; else it has one key, to the home. `named` — an hour was said in the meantime and waits for the answer.
 *  @param {{ lang: string, tz: string, was: string, yesterday?: boolean, list?: boolean, named?: boolean }} q */
export function movedWords({ lang, tz, was, yesterday = true, list = true, named = false }) {
  const w = of(lang)
  return `⚠️ ${w[yesterday ? 'seen' : 'now'](cityOf(was, lang), cityOf(tz, lang))} ${w[list ? 'list' : 'key']}${named ? ` ${w.named}` : ''}`
}
/** Its keys: where they are now, first and blue; «Остаюсь по Мадриду»; then every other clock of the world from west to east. @param {{ lang: string, tz: string, was: string, now?: number }} q @returns {(string | { text: string, style: string })[]} */
export function moveKeys({ lang, tz, was, now = Date.now() }) {
  const mine = [tz, was].map((z) => rowsAt(now, lang, z).find((r) => r.mine)?.tz), rest = rowsAt(now, lang).filter((r) => !mine.includes(r.tz))
  return [{ text: `${cityOf(tz, lang)} · ${hourAt(now, tz)}`, style: 'primary' }, `${of(lang).stay(byOf(was, lang))} · ${hourAt(now, was)}`, ...rest.map((r) => `${r.label} · ${hourAt(now, r.tz)}`)]
}
/** What the chat hears when the clock did not change: they chose to live on by it, or came back to it by themselves. @param {{ lang: string, tz: string, back: boolean, now?: number }} q */
export const stayedWords = ({ lang, tz, back, now = Date.now() }) => of(lang)[back ? 'back' : 'stays'](byOf(tz, lang), hourAt(now, tz))

const plain = (s) => String(s ?? '').replace(/\s*·\s*\d{1,2}:\d{2}\s*$/, '').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** A key of the list comes as the person's own words, and so does a place typed or said by voice while the question stands: the whole message is that place, nothing beside it. → the clock they chose, or null — it is no answer.
 *  @param {unknown} text @param {Asked} q @param {number} [now] @returns {string | null} */
export function pressOf(text, q, now = Date.now()) {
  const was = String(q.was ?? '')
  if (q.kind === 'moved' && ['ru', 'en'].some((l) => plain(text) === plain(of(l).stay(byOf(was, l))))) return was
  const tz = zoneSaid(String(text ?? '').slice(0, 120))
  if (!tz || q.kind !== 'moved') return tz
  return !clash(tz, q.tz, now) ? q.tz : !clash(tz, was, now) ? was : tz // their phone's own name of that clock, not the row's
}
