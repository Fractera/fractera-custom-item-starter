// THE CHAT OF THE MAIL OF A DAY (core step 1015; Roma, 2026-12-26, Telegram 4750: «Почта за сегодня» is a matter of one day like «План»; 4764: «на вкладке почты есть кнопка чата»). A talk of its own for every day, kept
// where every talk of this element is (`lib/chat/store.mjs`). The person asks in their own words, the element that gives `mailbox` answers out of the letters — a model without tools reads them, code checks every number
// and name against the letters — and both are kept here. 🔒 A letter never comes into this talk whole: only what was said about it; its text is opened on its own screen.
// THE SAME QUESTION IN THE COMMON CHAT (Roma, 4748: «в том числе из общего чата в ответе на вопрос: кто-нибудь писал сегодня про инвестиции?»; screens 17–19): the bot's router asks by `scripts/mail.mjs`, the answer has
// the words of this file (`botSaid`) and is kept nowhere. What they asked to do with a letter is done in the mail of today (`orders.mjs`), and the bot leads there.
import { loadChat, saveMessage } from '../chat/store.mjs'
import { doOrders, ordersOf } from './orders.mjs'
import { hearDraft } from './reply.mjs'

export const chatOfMail = (day) => `mail-${day}`
/** So many messages at once; an older page comes by `before`. */
export const PAGE = 60
/** The mail hears at most so many pairs of the same talk before the question. */
const BEFORE = 3

const WORDS = {
  ru: { letter: 'Открыть письмо', day: 'Почта за сегодня', connect: 'Подключить Gmail', silent: 'Почта сейчас не отвечает. Письма на месте, спросите через минуту.', no_box: 'Не знаю: почта ещё не подключена. Подключим, это несколько минут, и я буду видеть, кто вам пишет.', limit: 'Лимит Claude исчерпан. Письма собираю и отвечу, когда он обновится.', busy: 'Ещё отвечаю на прошлый вопрос.', reply: 'Отвечать на письма из чата я пока не умею. Откройте письмо, там видно, кому и о чём ответить.', remind: 'Напоминать о письмах я пока не умею. Скажите об этом в чате «План», там напомню.', matter: 'Делать из письма дело я пока не умею. Скажите о нём в общем чате, и дело появится.',
    unknown: 'Не знаю: ваша почта ко мне не подключена. Подключите Gmail, и на такие вопросы я отвечу.', minutes: 'Займёт несколько минут, пароль вводится в защищённом окне', matterHere: 'Делать из письма дело я пока не умею. Скажите своими словами, что нужно сделать, и дело появится.', remindHere: 'Скажите, о чём и когда напомнить, и я напомню.',
    willConnect: 'Подключим. Google даст для меня отдельный пароль из 16 букв, ваш обычный мне не нужен.', connected: 'Почта подключена: {address}.', isOff: 'Почту отключили вы. Включите её в настройках, и я продолжу.', closed: 'Чьи письма не читать', box: 'Настройки почты',
    ready: 'Ответ готов: {who}. Отправлю после вашего «да».', look: 'Посмотреть и отправить', choose: 'Выбрать, кому', say: 'Ответить на вопрос' },
  en: { letter: 'Open the letter', day: "Today's mail", connect: 'Connect Gmail', silent: 'The mail does not answer now. The letters are safe, ask again in a minute.', no_box: 'I do not know: the mail is not connected yet. It takes a few minutes, and then I see who writes to you.', limit: "Claude's limit is used up. I keep collecting the letters and answer when it renews.", busy: 'I am still answering the last question.', reply: 'I cannot answer letters from the chat yet. Open the letter: it shows whom and about what to answer.', remind: 'I cannot remind you of letters yet. Say it in the chat of the plan and I will.', matter: 'I cannot turn a letter into a matter yet. Say it in the common chat and the matter appears.',
    unknown: 'I do not know: your mail is not connected to me. Connect Gmail and I will answer such questions.', minutes: 'It takes a few minutes, the password is typed in a secure window', matterHere: 'I cannot turn a letter into a matter yet. Say in your own words what is to be done and the matter appears.', remindHere: 'Tell me what to remind you of and when, and I will.',
    willConnect: 'Let us connect it. Google gives a password of 16 letters for me alone, I do not need your usual one.', connected: 'The mail is connected: {address}.', isOff: 'You turned the mail off. Turn it on in its settings and I go on.', closed: 'Whose letters are not read', box: 'Mail settings',
    ready: 'The answer is ready: {who}. I send it after your “yes”.', look: 'Look and send', choose: 'Choose whom', say: 'Answer the question' },
}
export const talkWords = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

/** Said here in our own words; of any other refusal the mail says itself why («Google не отвечает…»). */
const KNOWN = new Set(['silent', 'no_box', 'limit', 'busy'])
function whyOf(r, w) {
  const why = typeof r?.why === 'string' ? r.why.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
  return KNOWN.has(r?.error) ? w[r.error] : why ? `${why[0].toUpperCase()}${why.slice(1)}${/[.!?…]$/.test(why) ? '' : '.'}` : w.silent
}
/** What the person can do about a refusal: [the key's words, the page of the branch], or null — it passes by itself. */
const wayOf = (r, w) => (r?.error === 'no_box' || r?.error === 'no_password' ? [w.connect, '/connect'] : r?.error === 'off' ? [w.box, '/box'] : null)

/** What the mail said, as words and keys of this talk. Pure. `base` — the branch's address with the language.
 *  @param {any} r the answer of `POST /api/mail-ask`, or a refusal with `error` @param {{ lang: string, base: string }} io → { text, rows, mail } */
export function saidOf(r, { lang, base }) {
  const w = talkWords(lang)
  if (!r?.ok) { const way = wayOf(r, w); return { text: whyOf(r, w), rows: way ? [[{ label: way[0], href: `${base}${way[1]}` }]] : [], mail: { error: String(r?.error ?? 'silent') } } }
  if (r.kind === 'order') { const id = r.order?.id; return { text: w[r.order?.do] ?? w.reply, rows: id ? [[{ label: w.letter, href: `${base}/letters/${id}` }]] : [], mail: { kind: 'order', letters: id ? [id] : [] } } }
  const ids = (r.letters ?? []).map((l) => l.id).filter(Boolean), source = String(r.source ?? '').replace(/\s+/g, ' ').trim()
  // one letter — the way to it; several — the list of the day stands one press away, on the other side of this very screen
  return { text: `${String(r.answer ?? '').trim()}${source ? `\n> ${source}` : ''}`, rows: ids.length === 1 ? [[{ label: w.letter, href: `${base}/letters/${ids[0]}` }]] : [], mail: { kind: r.kind, letters: ids.slice(0, 20) } }
}

/** These wait for the person: of several letters the key leads to such a one. */
const WAITS = new Set(['wait_me', 'act'])
const short = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trim()}…` : t }
/** The same answer for the bot's own chat: where it was looked stands apart, as a quote, and there are at most two keys, both into this branch — the letter (by its sender's name, when the answer speaks of several) and the
 *  mail of the day. `order` — what they asked to do with a letter, for whoever can do it. Pure.  @param {any} r @param {{ lang: string, base: string }} io
 *  @returns {{ kind: string, text: string, quote: string, buttons: { text: string, href: string }[], order?: string }} */
export function botSaid(r, { lang, base }) {
  const w = talkWords(lang), key = (text, path = '') => ({ text, href: `${base}${path}` })
  if (!r?.ok) { const way = wayOf(r, w), none = r?.error === 'no_box'; return { kind: 'refused', text: none ? w.unknown : whyOf(r, w), quote: none ? w.minutes : '', buttons: way ? [key(...way)] : [] } }
  if (r.kind === 'order') { const id = r.order?.id, order = String(r.order?.do ?? ''); return { kind: 'order', order, text: { matter: w.matterHere, remind: w.remindHere }[order] ?? w.reply, quote: '', buttons: id ? [key(w.letter, `/letters/${id}`)] : [] } }
  const list = (r.letters ?? []).filter((l) => l?.id), one = list.find((l) => WAITS.has(l.state)) ?? list[0]
  const letter = one ? [key(list.length > 1 ? `✉️ ${short(one.who || one.address, 30) || w.letter}` : w.letter, `/letters/${one.id}`)] : []
  return { kind: String(r.kind), text: String(r.answer ?? '').trim() || w.silent, quote: short(r.source, 200), buttons: r.kind === 'closed' ? [key(w.closed, '/closed')] : [...letter, key(w.day)] }
}

/** «Подключи мою почту», «почта подключена?» ask for the box itself and for no letter in it. */
const JOIN = '(?<!(?:^|\\s)(?:не|not|don\'t)\\s)(?:подключ|привяж|connect)', MAILBOX = '(?:почт|gmail|ящик|e-?mail|inbox)'
const FOR_BOX = new RegExp(`${JOIN}\\p{L}*[^.?!]{0,40}${MAILBOX}|${MAILBOX}\\p{L}*[^.?!]{0,20}${JOIN}`, 'iu')
/** The box as it is, for such words: not there yet — the way to connect it, there — its address. Pure. @param {any} s the answer of `GET /api/mailbox` */
export function boxSaid(s, { lang, base }) {
  const w = talkWords(lang), key = (text, path = '') => ({ text, href: `${base}${path}` }), address = short(s?.box?.address, 120)
  if (s?.error === 'no_box' || !address || s.state === 'none' || (s.state === 'no_password' && !s.looked && !s.first?.ended && !s.first?.done)) return { kind: 'box', text: w.willConnect, quote: w.minutes, buttons: [key(w.connect, '/connect')] }
  return { kind: 'box', text: s.state === 'off' ? w.isOff : w.connected.replace('{address}', () => address), quote: s.state === 'trouble' ? short(s.reasons?.[0]?.title, 120) : '', buttons: s.state === 'off' ? [key(w.box, '/box')] : [key(w.day), key(w.box, '/box')] }
}

/** What was done with their orders, for the bot: the reply itself stands in the mail of the day, where its whole text, its address and its keys are; here — that it is ready, and the way to it. Pure.
 *  @param {{ said: string, reply: { words: string, draft: any } | null }} done @param {{ lang: string, base: string }} io */
export function replySaid({ said, reply }, { lang, base }) {
  const w = talkWords(lang), d = reply?.draft, key = (label) => [{ text: label, href: `${base}?side=chat` }]
  const [words, quote, buttons] = d?.state === 'waits' ? [w.ready.replace('{who}', () => d.who || d.to), short(d.meaning || d.text, 200), key(w.look)] : d?.state === 'pick' ? [reply.words, d.why ?? '', key(w.choose)] : d ? [reply.words, '', key(w.say)] : [reply?.words ?? '', '', key(w.day)]
  return { kind: 'order', text: [said, words].filter(Boolean).join('\n'), quote, buttons }
}

/** A question of the common chat → what the bot says, or { absent } — no element of this node gives a mailbox. `call(method, path, body?)` — the mail's own door, its refusals as they are.
 *  @param {{ call: (method: string, path: string, body?: object) => Promise<any>, text: string, lang: string, base: string, zone: string, before?: { q: string, a: string }[], orders?: ((r: any, asked: any[]) => Promise<{ said: string, reply: any }>) | null }} io `orders` — does what they asked to do with a letter; without it only the words are said */
export async function askInBot({ call, text, lang, base, zone, before = [], orders = null }) {
  if (FOR_BOX.test(text)) {
    const s = await call('GET', `/api/mailbox?lang=${encodeURIComponent(lang)}`)
    if (s?.absent) return { absent: true }
    if (s?.ok || s?.error === 'no_box') return boxSaid(s, { lang, base })
  }
  const pairs = (Array.isArray(before) ? before : []).filter((p) => typeof p?.q === 'string' && typeof p?.a === 'string').slice(-BEFORE).map((p) => ({ q: p.q.slice(0, 400), a: p.a.slice(0, 600) }))
  const r = await call('POST', '/api/mail-ask', { text, lang, zone, before: pairs })
  if (r?.absent) return { absent: true }
  // a matter out of a letter, and nothing else, is the planner's: the router hears `order` and hands it over
  const all = orders ? ordersOf(r) : null, asked = all?.every((o) => o.do === 'matter') ? null : all
  return asked ? replySaid(await orders(r, asked), { lang, base }) : botSaid(all ? { ...r, order: r.order ?? { do: 'matter', id: all[0].ids[0] } } : r, { lang, base })
}

/** The pairs said before, the freshest last. Pure. */
export function pairsOf(messages) {
  const words = (m) => (m.parts ?? []).filter((p) => p.type === 'text').map((p) => p.text).join('\n').replace(/\n> .*$/s, '').trim(), out = []
  for (let i = 0; i < messages.length - 1; i++) if (messages[i].role === 'user' && messages[i + 1].role === 'assistant') out.push({ q: words(messages[i]).slice(0, 400), a: words(messages[i + 1]).slice(0, 600) })
  return out.slice(-BEFORE)
}

/** Their words are kept first, then the mail is asked, then its answer is kept: a closed window loses nothing. Words said under a reply that waits («да», «не надо», what to change) are about it, and the mail is not asked.
 *  @param {{ sql: any, call: (method: string, path: string, body?: object) => Promise<any>, day: string, text: string, person: string, lang: string, base: string, zone: string, model?: string | null, effort?: string | null, now?: () => number, env?: any, dir?: string }} io */
export async function askMailTalk({ sql, call, day, text, person, lang, base, zone, model = null, effort = null, now = Date.now, ...more }) {
  const chat = chatOfMail(day), { messages } = await loadChat(sql, chat, { limit: 2 * BEFORE + 2 })
  const how = model ? { model, ...(effort ? { effort } : {}) } : {}, io = { sql, call, chat, day, lang, base, zone, how, now, ...more }
  await saveMessage(sql, chat, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'miniapp', author: `person:${person}`, at: now(), ...how } })
  if (await hearDraft(io, text, messages)) return { ok: true, id: null, kind: 'reply' }
  const r = await call('POST', '/api/mail-ask', { text, lang, zone, day, before: pairsOf(messages), ...how }), orders = ordersOf(r)
  if (orders) { const { reply } = await doOrders(io, r, orders); return { ok: true, id: reply?.id ?? null, kind: 'order' } }
  const said = saidOf(r, { lang, base })
  const { id } = await saveMessage(sql, chat, { role: 'assistant', parts: [{ type: 'text', text: said.text }, ...(said.rows.length ? [{ type: 'data-buttons', data: { rows: said.rows } }] : [])], metadata: { via: 'miniapp', author: 'agent', sender: 'hq', at: now(), mail: said.mail } })
  return { ok: true, id, kind: said.mail.kind ?? null }
}
