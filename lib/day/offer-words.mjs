// THE WORDS OF A PROPOSAL (core step 1009, line 4; pure): what is proposed and what it saves in one glance, its matters by the hour, one line for the chat
// (the still Roma took on 2026-12-23, Telegram 4082–4084). By code, in the person's language and on their wall — a number of the engine is never retold by a
// model. `en` is the base, `ru` the translation; another language gets English.
import { dayWords, lastsWords } from '../day-words.mjs'
import { hourIn } from './fit-words.mjs'

const WORDS = {
  en: {
    n: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], matter: { one: 'matter', other: 'matters' }, call: { one: 'call', other: 'calls' }, min: { one: 'minute', other: 'minutes' },
    trip: '{n} in one trip', road: '{a} on the road instead of {b}', short: '{a} min', foot: '{b}, if you go home between them.',
    queue: '{n} while you wait in the queue', wait: '{n} while you wait', way: '{n} on the road', with: '{n} at the same time', row: '{n} in a row',
    queueLine: '{h}: {d} in the queue', wayLine: '{h}: {d} on the way', homeLine: 'The way home: {d}', withLine: 'Together with «{h}»', rowLine: '{d} in one go',
    inQueue: 'in the queue', inWait: 'while you wait', onWay: 'on the road', beside: 'at the same time', until: 'until {t}', stays: 'as it stands', queueTill: 'the queue until {t}',
    chatTrip: '💡 {day} {n} fit into one trip: {a} on the road instead of {b}.', chatQueue: '💡 {day}, while you wait in the queue, you can do {l}.', chatWait: '💡 {day}, while you wait («{h}»), you can do {l}.',
    chatWay: '💡 {day} on the road ({h}) you can do {l}.', chatHome: '💡 {day} on the way home you can do {l}.', chatWith: '💡 {day} together with «{h}» you can do {l}.', chatRow: '💡 {day} {n} go well in a row, from {t}.',
    and: ' and ', more: ' and {n} more', look: '🗺 Look and decide',
    taken: '✅ Done, the day is set anew:', left: '👌 Everything stays as it was.', back: '↩️ Back as it was.', gone: '⏳ The day is another one already: this proposal no longer fits.', story: 'Moved: {h} → {f}', storyNew: 'Its hour: {f}', storyBack: 'Back as it was',
  },
  ru: {
    n: ['', 'одно', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь'], matter: { one: 'дело', few: 'дела', many: 'дел', other: 'дела' }, call: { one: 'звонок', few: 'звонка', many: 'звонков', other: 'звонка' }, min: { one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' },
    trip: '{n} одной поездкой', road: '{a} в дороге вместо {b}', short: '{a} мин', foot: '{b}, если заезжать домой между делами.',
    queue: '{n}, пока ждёшь в очереди', wait: '{n}, пока ждёшь', way: '{n} в дорогу', with: '{n} заодно', row: '{n} подряд',
    queueLine: '{h}: очередь {d}', wayLine: '{h}: {d} в пути', homeLine: 'Дорога домой: {d}', withLine: 'Вместе с «{h}»', rowLine: '{d} одним заходом',
    inQueue: 'в очереди', inWait: 'пока ждёшь', onWay: 'в дороге', beside: 'заодно', until: 'до {t}', stays: 'как стоит', queueTill: 'очередь до {t}',
    chatTrip: '💡 {day} {n} ложатся в одну поездку: {a} в дороге вместо {b}.', chatQueue: '💡 {day}, пока ждёшь в очереди, успеешь {l}.', chatWait: '💡 {day}, пока ждёшь («{h}»), успеешь {l}.',
    chatWay: '💡 {day} по дороге («{h}») успеешь {l}.', chatHome: '💡 {day} по дороге домой успеешь {l}.', chatWith: '💡 {day} вместе с «{h}» успеешь {l}.', chatRow: '💡 {day} {n} удобно сделать подряд, с {t}.',
    and: ' и ', more: ' и ещё {n}', look: '🗺 Посмотреть и решить',
    taken: '✅ Готово, день переставлен:', left: '👌 Оставил всё как есть.', back: '↩️ Вернул как было.', gone: '⏳ День уже другой: это предложение не подходит.', story: 'Перенесено: {h} → {f}', storyNew: 'Встало на {f}', storyBack: 'Вернулось как было',
  },
}
const wordsOf = (lang) => WORDS[lang] ?? WORDS.en
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))
const form = (forms, n, lang) => forms[new Intl.PluralRules(WORDS[lang] ? lang : 'en').select(n)] ?? forms.other
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t }
const big = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/** @typedef {{ time: string, title: string, hint: string, was: string | null, moved: boolean }} OfferLine `was` — the hour it leaves, struck through on the card */
/** @typedef {{ title: string, line: string, foot: string | null, chat: string, sign: 'trip' | 'wait' | 'beside' | 'row', rows: OfferLine[] }} OfferSaid */

/** @param {{ lang?: string, zone: string, day: string, today: string, offer: import('./offer.mjs').Offer }} q `day`, `today` — YYYY-MM-DD on the person's wall @returns {OfferSaid} */
export function offerWords({ lang = 'en', zone, day, today, offer }) {
  const w = wordsOf(lang), h = (at) => hourIn(at, zone), { road, host } = offer
  const many = (n, forms) => `${w.n[n] ?? n} ${form(forms, n, lang)}`
  const moved = offer.rows.filter((r) => r.moved)
  /** Under two hours the bare minutes compare at a glance; longer ones say their hours. */
  const plain = Math.max(road.before, road.after) < 120
  const a = plain ? fill(w.short, { a: road.after }) : lastsWords(road.after, lang), b = plain ? String(road.before) : lastsWords(road.before, lang)
  const named = moved.slice(0, 3).map((r) => `«${clip(r.title, 40)}»`)
  const l = moved.length > 3 ? named.join(', ') + fill(w.more, { n: moved.length - 3 }) : named.length > 1 ? named.slice(0, -1).join(', ') + w.and + named.at(-1) : named[0] ?? ''
  const on = big(dayWords(day, today, lang)), of = host?.title ? clip(host.title, 40) : ''
  const lasts = (n) => lastsWords(n, lang)

  /** @returns {[string, string, string]} title, line, chat */
  const said = () => {
    if (offer.kind === 'route' || offer.kind === 'stay') {
      const n = many(offer.rows.filter((r) => !r.host).length, w.matter) // a podcast laid into its road is no stop of the trip
      return [fill(w.trip, { n }), fill(w.road, { a, b }), fill(w.chatTrip, { day: on, n, a: plain ? `${road.after} ${form(w.min, road.after, lang)}` : a, b })]
    }
    if (host) {
      const n = many(moved.length, offer.kind === 'series' && offer.calls ? w.call : w.matter)
      if (host.kind === 'way') {
        const d = host.minutes === null ? '' : lasts(host.minutes)
        return [fill(w.way, { n }), fill(host.title ? w.wayLine : w.homeLine, { h: of, d }), fill(host.title ? w.chatWay : w.chatHome, { day: on, h: of, l })]
      }
      if (host.kind === 'queue') return [fill(w.queue, { n }), fill(w.queueLine, { h: of, d: lasts((host.till - host.from) / 60) }), fill(w.chatQueue, { day: on, l })]
      if (host.kind === 'wait') return [fill(w.wait, { n }), of, fill(w.chatWait, { day: on, h: of, l })]
      return [fill(w.with, { n }), fill(w.withLine, { h: of }), fill(w.chatWith, { day: on, h: of, l })]
    }
    const n = many(offer.rows.length, offer.calls ? w.call : w.matter), first = offer.rows[0], last = offer.rows.at(-1)
    return [fill(w.row, { n }), fill(w.rowLine, { d: lasts((last.to - first.from) / 60) }), fill(w.chatRow, { day: on, n, t: h(first.from) })]
  }
  const [title, line, chat] = said()

  const besideWord = { queue: w.inQueue, wait: w.inWait, way: w.onWay, with: w.beside }
  /** What they lie beside: a queue says until when, the end of a road where it leads. */
  const beside = host?.title && host.from !== null ? {
    at: host.kind === 'way' ? host.from : host.from - 1, time: h(host.from), title: host.title, moved: false, was: null,
    hint: [host.place, host.kind === 'queue' ? fill(w.queueTill, { t: h(host.till) }) : host.kind === 'way' ? w.stays : fill(w.until, { t: h(host.to) })].filter(Boolean).join(', '),
  } : null
  const isHost = (r) => beside !== null && !r.moved && r.entry === host.entry
  /** @type {(OfferLine & { at: number })[]} */
  const rows = offer.rows.map((r) => (isHost(r) ? beside : {
    at: r.from, time: h(r.from), title: r.title, moved: r.moved, was: r.moved && r.was !== null && h(r.was) !== h(r.from) ? h(r.was) : null,
    hint: r.moved ? [r.host ? besideWord[r.host.kind] : r.place, r.was === null || r.host || !r.place ? fill(w.until, { t: h(r.to) }) : null].filter(Boolean).join(', ') : [r.place, w.stays].filter(Boolean).join(', '),
  }))
  if (beside && !offer.rows.some(isHost)) rows.push(beside)
  const sign = /** @type {OfferSaid['sign']} */ (offer.kind === 'route' || offer.kind === 'stay' ? 'trip' : !host ? 'row' : host.kind === 'queue' || host.kind === 'wait' ? 'wait' : 'beside')
  return {
    sign, title: big(title), line, foot: offer.home && road.before > road.after ? fill(w.foot, { b: plain ? `${road.before} ${form(w.min, road.before, lang)}` : b }) : null, chat,
    rows: rows.sort((x, y) => x.at - y.at).map(({ at, ...r }) => r),
  }
}

/** The one button under the line of the chat. */
export const lookWord = (lang) => wordsOf(lang).look
/** What the press made of it: `taken` with its new hours, `left`, `back`, `gone`. @param {{ lang?: string, zone: string, how: 'taken' | 'left' | 'back' | 'gone', moves?: { title: string, from: number }[] }} q */
export const planDone = ({ lang = 'en', zone, how, moves = [] }) => [wordsOf(lang)[how], ...(how === 'taken' ? moves.map((m) => `${hourIn(m.from, zone)} ${clip(m.title, 60)}`) : [])].join('\n')
/** What the matter's own story keeps of it. @param {{ lang?: string, zone: string, was: number | null, from: number, back?: boolean }} q */
export const planStory = ({ lang = 'en', zone, was, from, back = false }) => (back ? wordsOf(lang).storyBack : fill(was === null ? wordsOf(lang).storyNew : wordsOf(lang).story, { h: was === null ? '' : hourIn(was, zone), f: hourIn(from, zone) }))
