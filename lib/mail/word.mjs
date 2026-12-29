// WHAT THE MAIL SAYS BY ITSELF (core step 1015, part 2; the agreed screens 20 and 21; Roma, 2026-12-26, Telegram 4776): the digest of the morning and the urgent letter, in the words of this element. «Почта» gives facts
// (`POST /api/mail-word`), the words are made here by code: no model reads a letter for them. One set of lines for both places — the bot (`toHtml`) and the chat of the mail's day (`toText`). Pure.
// 🔒 A gist was written on the day of the letter and is read on another: «27 декабря» becomes «завтра» or «сегодня» only here, by the day of the reading.
import { stampOf } from '../chat/small-card.mjs'

const WORDS = {
  ru: {
    digest: '📬 Почта за сутки', waits: '✉️ Ждут ответа:', more: (n) => `и ещё ${n}`, urgentIn: '🔴 Срочно:', nobody: 'Никто не ждёт ответа.', offers: { one: 'Офферы: {n} новое', few: 'Офферы: {n} новых', many: 'Офферы: {n} новых', other: 'Офферы: {n} новых' },
    rest: { one: 'Остальные {n} письмо можно не открывать', few: 'Остальные {n} письма можно не открывать', many: 'Остальные {n} писем можно не открывать', other: 'Остальные {n} письма можно не открывать' }, restOne: 'Ещё одно письмо можно не открывать',
    all: { one: 'Пришло {n} письмо, открывать не нужно', few: 'Пришло {n} письма, открывать не нужно', many: 'Пришло {n} писем, открывать не нужно', other: 'Пришло {n} письма, открывать не нужно' },
    closed: (name, n) => `Есть письмо${n > 1 ? ` (${n})` : ''}: «${name}». Читать его вы запретили`,
    urgent: '🔴 Срочно из почты', again: '⏰ Вы просили напомнить', links: 'Ссылку из письма я не открывал. Войдите на их сайт сами: так вы не попадёте к мошенникам.',
    doubt: 'Не могу подтвердить, что письмо от них.', doubtOne: 'Не могу подтвердить, кто это написал: сервер отправителя не проверен.',
    day: 'Почта за сегодня', letter: 'Открыть письмо', evening: 'Напомнить вечером', morning: 'Напомнить завтра утром',
    willAt: (when) => `Напомню ${when}`, today: 'сегодня', tomorrow: 'завтра', at: 'в',
    answered: 'Вы ответили {at}', marked: 'Вы отметили это {at}', over: 'Срок прошёл {at}', newer: 'Новая сводка ниже', below: 'Напоминание ниже',
  },
  en: {
    digest: '📬 Mail of the day', waits: '✉️ Waiting for an answer:', more: (n) => `and ${n} more`, urgentIn: '🔴 Urgent:', nobody: 'Nobody waits for an answer.', offers: { one: 'Offers: {n} new', other: 'Offers: {n} new' },
    rest: { one: 'The other {n} letter can stay unopened', other: 'The other {n} letters can stay unopened' }, restOne: 'One more letter can stay unopened',
    all: { one: '{n} letter came, no need to open it', other: '{n} letters came, no need to open them' },
    closed: (name, n) => `There is a letter${n > 1 ? ` (${n})` : ''}: “${name}”. You forbade reading it`,
    urgent: '🔴 Urgent, from your mail', again: '⏰ You asked to be reminded', links: 'I did not open the link in the letter. Sign in on their site yourself: so you never land with a fraud.',
    doubt: 'I cannot confirm that the letter is theirs.', doubtOne: 'I cannot confirm who wrote it: the sender’s server is not proven.',
    day: "Today's mail", letter: 'Open the letter', evening: 'Remind me tonight', morning: 'Remind me tomorrow morning',
    willAt: (when) => `I will remind you ${when}`, today: 'today', tomorrow: 'tomorrow', at: 'at',
    answered: 'You answered {at}', marked: 'You marked this {at}', over: 'Its day was over {at}', newer: 'The new digest is below', below: 'The reminder is below',
  },
}
export const wordOf = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
const short = (lang) => (WORDS[String(lang ?? '').split('-')[0]] ? String(lang).split('-')[0] : 'en')
const clean = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trim()}…` : t }
const capital = (s) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)
const plural = (forms, n, lang) => (forms[new Intl.PluralRules(lang).select(n)] ?? forms.other).replace('{n}', String(n))

// ── the days of a gist ──
export const isoIn = (ms, zone) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms)
// @utc — a day named by its date, counted in whole days from its noon: no hour of anybody is in it
const nextDay = (iso, n = 1) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
/** «27 декабря»; of English both orders. */
const datesOf = (iso, lang) => { const d = Date.parse(`${iso}T12:00:00Z`), say = (l) => new Intl.DateTimeFormat(l, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(d); return lang === 'en' ? [say('en-GB'), say('en-US')] : [say(lang)] }
/** Before a date that is one of two («29 и 30 декабря»), a beginning or a comparison, the word «завтра» does not stand: the date stays. */
const HOLDS = { ru: /(?:^|[\s(«])(?:с|со|по|от|к|ко|и|или|после|перед|между|за|–|—|-)\s+$|[\d–—-]\s*$/iu, en: /(?:^|[\s(“])(?:and|or|to|after|since|–|—|-)\s+$|[\d–—-]\s*$/iu }
/** A word of the letter's own day («завтра», written there) → its date: read tomorrow, it would lie. */
const RELATIVE = { ru: [['послезавтра', 2], ['сегодня', 0], ['завтра', 1]], en: [['today', 0], ['tomorrow', 1]] }

/** The gist as it is true on the day it is read. Pure. @param {string} line @param {{ at?: number, now: number, zone: string, lang: string }} how `at` — the letter's own second */
export function trueLine(line, { at, now, zone, lang }) {
  const l = short(lang), w = WORDS[l], today = isoIn(now, zone), written = at ? isoIn(at * 1000, zone) : today
  let out = clean(line, 160)
  if (written !== today) for (const [word, n] of RELATIVE[l]) out = out.replace(new RegExp(`(?<![\\p{L}])${word}(?![\\p{L}])`, 'giu'), () => datesOf(nextDay(written, n), l)[0])
  // «завтра, 27 декабря» says one day twice
  for (const date of datesOf(nextDay(today), l)) out = out.replace(new RegExp(`(?<![\\p{L}])${w.tomorrow},\\s*${date}`, 'giu'), w.tomorrow)
  for (const [iso, word] of [[today, w.today], [nextDay(today), w.tomorrow]]) for (const date of datesOf(iso, l)) {
    out = out.replace(new RegExp(`${date}(?:\\s+${iso.slice(0, 4)}(?:\\s*(?:года|г\\.))?)?(?![\\p{L}\\d])`, 'giu'), (hit, i, whole) => (HOLDS[l].test(whole.slice(0, i)) ? hit : word))
  }
  // «до сегодня» is not said; «on tomorrow» neither
  return l === 'ru' ? out.replace(/(?<!\p{L})до сегодня(?!\p{L})/giu, w.today) : out.replace(/\bon (today|tomorrow)\b/gi, '$1').replace(/\bby today\b/gi, w.today)
}

// ── «вечером» ──
const wallOf = (ms, zone) => Date.parse(`${isoIn(ms, zone)}T${new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms)}:00Z`)
/** An hour of a day on the wall of `zone` → its moment; twice, for the day the clocks change. */
export const momentOf = (iso, time, zone) => { const wall = Date.parse(`${iso}T${time}:00Z`); let ms = wall; for (let i = 0; i < 2; i++) ms -= wallOf(ms, zone) - wall; return ms }
/** When «Напомнить вечером» rings: 19:00 of this day, and once the evening is here — 09:00 of the next. Pure. @param {number} now ms @param {string} zone @returns {{ when: 'evening' | 'morning', at: number }} */
export function eveningOf(now, zone) {
  const day = isoIn(now, zone), at = momentOf(day, '19:00', zone)
  return at - now >= 30 * 60_000 ? { when: 'evening', at } : { when: 'morning', at: momentOf(nextDay(day), '09:00', zone) }
}
/** «Напомню сегодня в 19:00». Pure. @param {number} at ms @param {{ now: number, zone: string, lang: string }} how */
export function willRemind(at, { now, zone, lang }) {
  const w = wordOf(lang), l = short(lang), day = isoIn(at, zone), today = isoIn(now, zone), name = day === today ? w.today : day === nextDay(today) ? w.tomorrow : datesOf(day, l)[0]
  return w.willAt(`${name} ${w.at} ${new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at)}`)
}

// ── who and what ──
/** «Марта» of «Марта, хозяйка квартиры», «Лена» of «Лена (родители 4 «Б»)». */
const nameOf = (card) => clean(String(card.who ?? '').split(/[,(]/)[0].trim() || card.who || card.address, 40)
/** A gist that names its sender itself says it once: «Мама ждёт ответа», «Счёт Luz Clara за декабрь». */
const names = (line, who) => { const said = line.toLowerCase(); return (who.toLowerCase().match(/\p{L}{4,}/gu) ?? []).some((x) => said.includes(x.slice(0, Math.max(4, x.length - 2)))) }
/** After «Марта:» a gist goes on in the middle of a sentence. Only a word that can be no name is made small: a verb by its ending, a noun by this list. */
const SMALL = {
  ru: { by: /(?:ть|ться|ти|чь|йте|ите|ьте)$/u, list: new Set('спрашивает просит просят ждёт ждут зовёт зовут хочет хотят предлагает предлагают приглашает приглашают сообщает напоминает присылает прислал прислала подтверждает уточняет отвечает пишет нужен нужна нужно нужны вы ваш ваша ваше ваши до на с не счёт оплата долг карта приём рейс поезд автобус билет собрание школа группа занятия тренировка матч лифт газ вода свет улица бассейн клиника запись врач анализы результаты техник мастер сантехник курьер заказ посылка доставка очки отчёт договор контракт полис регистрация голосование отзыв бронь заезд квитанция выписка сбой сервер сайт сегодня завтра какой какая какое какие когда где кто что сколько во'.split(' ')) },
  en: { by: /$^/u, list: new Set('asks wants waits needs invites reminds says sends offers confirm reply answer pay send sign choose call bring collect renew update return your you the a an our no meeting payment bill invoice flight train parcel order appointment school water gas power today tomorrow when where who what how'.split(' ')) },
}
const goesOn = (line, l) => { const first = /^\p{Lu}\p{Ll}*(?![\p{L}])/u.exec(line)?.[0]; return first && (SMALL[l].list.has(first.toLowerCase()) || SMALL[l].by.test(first)) ? first[0].toLowerCase() + line.slice(1) : line }
/** «Марта: спрашивает, когда удобно мастеру». Pure. @param {any} card @param {{ now: number, zone: string, lang: string }} how */
export function sayCard(card, how) {
  const who = nameOf(card), line = card.line ? trueLine(card.line, { ...how, at: card.at }) : ''
  if (!line) return who
  return !who || names(line, who) ? capital(line) : `${who}: ${goesOn(line, short(how.lang))}`
}
/** A bill or a day: the thing itself, with the sum and the day its words do not name. */
function sayDue(card, how) {
  const l = short(how.lang), line = card.line ? trueLine(card.line, { ...how, at: card.at }) : nameOf(card), day = /^\d{4}-\d{2}-\d{2}$/.test(card.term ?? '') ? card.term : null, digits = (s) => String(s).replace(/[^\d]/g, '')
  const said = day && (datesOf(day, l).some((d) => line.includes(d)) || line.toLowerCase().includes(day === isoIn(how.now, how.zone) ? WORDS[l].today : day === nextDay(isoIn(how.now, how.zone)) ? WORDS[l].tomorrow : '\n'))
  const sum = card.amount && digits(card.amount) && !digits(line).includes(digits(card.amount)) ? `, ${clean(card.amount, 30)}` : ''
  return `${card.amount ? '🧾' : '📅'} ${capital(line)}${sum}${day && !said ? `, ${datesOf(day, l)[0]}` : ''}`
}

// ── the lines of a message: b — a bold one, q — the quote under it ──
const ROWS = 4
/** The digest of the morning (screen 20). Pure. @param {any} word the body of `kind: 'digest'` @param {{ now: number, zone: string, lang: string }} how @returns {{ t: string, b?: true, q?: true }[]} */
export function digestLines(word, how) {
  const w = wordOf(how.lang), urgent = new Set(word.urgent ?? []), waiting = word.waiting ?? [], due = word.due ?? [], hot = [...waiting, ...due].filter((c) => urgent.has(c.id)), calm = waiting.filter((c) => !urgent.has(c.id))
  const rows = calm.slice(0, ROWS), all = Math.max(Number(word.waitingAll) || 0, waiting.length), left = all - waiting.filter((c) => urgent.has(c.id)).length - rows.length
  const gap = { t: '' }, out = [{ t: w.digest, b: true }]
  if (hot.length) out.push(gap, { t: w.urgentIn, b: true }, ...hot.map((c) => ({ t: sayCard(c, how) })))
  if (rows.length) out.push(gap, { t: w.waits, b: true }, ...rows.map((c) => ({ t: sayCard(c, how) })), ...(left > 0 ? [{ t: w.more(left) }] : []))
  const bills = due.filter((c) => !urgent.has(c.id)).slice(0, 3)
  if (bills.length) out.push(gap, ...bills.map((c) => ({ t: sayDue(c, how) })))
  if (!hot.length && !rows.length) out.push(gap, { t: w.nobody })
  const rest = Number(word.rest) || 0, named = hot.length + rows.length + bills.length
  const quiet = !rest ? [] : [!named ? plural(w.all, rest, how.lang) : rest === 1 ? w.restOne : plural(w.rest, rest, how.lang)]
  const shut = (word.closed ?? []).slice(0, 3).map((c) => w.closed(clean(c.name, 40), Number(c.count) || 1))
  const o = word.offers, sale = o?.unread ? [`${plural(w.offers, o.unread, how.lang)}${o.phrase ? `. ${trueLine(o.phrase, { ...how, at: how.now / 1000 })}` : ''}`] : []
  return [...out, ...[...sale, ...quiet, ...shut].map((t) => ({ t, q: /** @type {const} */ (true) }))]
}
/** The urgent letter (screen 21), or the same letter in the evening they chose (`again`). `proven` false — the sender's server did not prove itself. Pure. `will` — when a reminder of it was ordered. @param {any} card @param {{ now: number, zone: string, lang: string, again?: boolean, will?: number | null }} how */
export function urgentLines(card, how) {
  const w = wordOf(how.lang), said = sayCard(card, how), care = [card.proven === false ? (card.links ? w.doubt : w.doubtOne) : '', card.links ? w.links : ''].filter(Boolean).join(' ')
  return [{ t: how.again ? w.again : w.urgent, b: true }, { t: /[.!?…]$/.test(said) ? said : `${said}.` }, ...(how.will ? [{ t: `🔔 ${willRemind(how.will, how)}` }] : []), ...(care ? [{ t: care, q: /** @type {const} */ (true) }] : [])]
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** The lines as Telegram's own HTML: what stands in them is escaped, a letter draws nothing. Pure. */
export function toHtml(lines) {
  const quote = lines.filter((l) => l.q).map((l) => esc(l.t)).join('\n'), body = lines.filter((l) => !l.q).map((l) => (l.b ? `<b>${esc(l.t)}</b>` : esc(l.t))).join('\n')
  return quote ? `${body}\n<blockquote>${quote}</blockquote>` : body
}
/** The same lines for the chat tool: bold and the quote by its marks; the marks of a letter's own words mean nothing. Pure. */
export function toText(lines) {
  const plain = (t) => t.replace(/[*_`~[\]]/g, '')
  return lines.map((l) => (l.b ? `**${plain(l.t)}**` : l.q ? `> ${plain(l.t)}` : plain(l.t).replace(/^([>#-])/, '\u200b$1'))).join('\n')
}

// ── what is left of it: one thin line (core step 1016) ──
/** The title and the line of a message of the mail that waits no more: an urgent letter that was answered, a digest a newer one replaced. Pure. @param {any} mail its `metadata.mail` @param {{ at: number }} deed @param {{ zone?: string, lang: string, now?: number }} how */
export function thinOf(mail, deed, { zone, lang, now }) {
  const w = wordOf(lang), at = () => stampOf(deed.at, { lang: short(lang), zone, now })
  if (mail?.kind === 'digest') return { title: `${w.digest}, ${datesOf(mail.day, short(lang))[0]}`, line: w.newer }
  return { title: `✉️ ${mail?.title ?? ''}`, line: mail?.below && !mail.done ? w.below : (w[mail?.done] ?? w.marked).replace('{at}', at) }
}
