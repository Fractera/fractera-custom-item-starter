// WHAT IS DEALT WITH STANDS SMALL (core step 1016; Roma, 2026-12-26, Telegram 4778: «вместо этого рисовать на её месте другую карточку … слева очень маленькую [картинку] справа название дела в одну
// линию сколько поместится … Внизу текст вы отметили это в: 25 дек 11:45:22»; 4779: «везде лента должна быть аккуратная чистая тонкая … которые не обработанные могут быть большими но после обработки
// должны превращаться буквально в одну малюсенькую карточку»). A big card waits for the person, a small one says that they dealt with it: by a key, by words, by voice — whatever it was, the same card.
// 🔒 ONE MAKER for every feed: a matter's chat, the chat of a day, the mail, the bot's own chat. What was done is KEPT as a fact (`metadata.settled`: when and what), its words are made at every reading —
// in the reader's language and by the clock of this element's person (`clock-window.mjs`, 1036-5). Pure: the browser draws by it, the server and the tests read it.
import { theClock } from '../clock-window.mjs'

const WORDS = {
  ru: { marked: 'Вы отметили это {at}', locale: 'ru-RU' },
  en: { marked: 'You marked this {at}', locale: 'en-GB' },
}
const wordsOf = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
/** What a person does with a card: closed or cancelled the matter, gave it another hour, asked for silence, put it in the plan, answered it. */
export const DEEDS = ['closed', 'cancelled', 'moved', 'quiet', 'planned', 'answered']

/** «25 дек, 11:45:22» — the day and the hour with its seconds, on the clock of `zone` (none — the one this element's person lives by); a moment of another year says its year. Pure. @param {number} ms @param {{ lang?: string, zone?: string, now?: number }} [how] */
export function stampOf(ms, { lang = 'ru', zone, now = theClock().now() } = {}) {
  const w = wordsOf(lang), say = zone ? (x, l, how) => new Intl.DateTimeFormat(l, { ...how, timeZone: zone }).format(x) : theClock().say, year = (x) => say(x, 'en', { year: 'numeric' })
  const day = say(ms, w.locale, { day: 'numeric', month: 'short', ...(year(ms) === year(now) ? {} : { year: 'numeric' }) }).replace(/\s?г\.$/u, '').replace('.', '')
  return `${day}, ${say(ms, 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
}
/** «28 дек, 10:00» — the hour something was moved to, by the same clock. Pure. */
export const hourOf = (ms, how) => stampOf(ms, how).replace(/:\d\d$/, '')
/** «Вы отметили это 25 дек, 11:45:22». Pure. */
export const markedAt = (ms, how) => wordsOf(how?.lang).marked.replace('{at}', () => stampOf(ms, how))

const moment = (v) => (Number.isSafeInteger(v) && Number(v) > 0 ? Number(v) : null)
/** What was kept of the deed, or null: its moment, one of the known deeds and, of a move, the moment it was moved to. Pure. @param {unknown} v @returns {{ at: number, did: string, to: number | null } | null} */
export function settledOf(v) {
  const s = /** @type {{ at?: unknown, did?: unknown, to?: unknown } | null | undefined} */ (v), at = moment(s?.at)
  return at && DEEDS.includes(String(s?.did)) ? { at, did: String(s?.did), to: moment(s?.to) } : null
}

/**
 * The small card of one thing, as the chat tool draws it. `line` — words of its own under the title; without them — when the person dealt with it. `aside` — a short value beside the title that is never cut: its hour, the hour
 * it was moved to (`to`, a moment). `waits` — thin, for another card stands live under it, and it still waits.
 * @param {{ title: string, at?: number | null, to?: number | null, line?: string | null, aside?: string | null, picture?: string | null, sign?: string | null, href?: string | null, waits?: boolean }} c @param {{ lang?: string, zone?: string, now?: number }} [how]
 * @returns {{ title: string, line: string, aside: string | null, picture: string | null, sign: string | null, href: string | null, waits?: true }}
 */
export function smallCard({ title, at = null, to = null, line = null, aside = null, picture = null, sign = null, href = null, waits = false }, how = {}) {
  return { title: String(title ?? '').replace(/\s+/g, ' ').trim(), line: line ?? (at ? markedAt(at, how) : ''), aside: aside ?? (to ? `→ ${hourOf(to, how)}` : null), picture, sign, href, ...(waits ? { waits: /** @type {true} */ (true) } : {}) }
}
