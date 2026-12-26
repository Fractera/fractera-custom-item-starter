// HOW A REPLY THAT WAITS FOR THE PERSON'S «ДА» LOOKS (core step 1015, part 3; the agreed screens 11, 13, 14; Roma, 2026-12-26, Telegram 4776, 4778). What is kept is the fact (`metadata.draft`, `reply.mjs`), its words are made at
// every reading: a card with its own keys while it waits (the chat tool's `form`), one thin card when it was dealt with. Pure and without node's own modules: the browser draws by it, the bot and the tests read it.
import { smallCard, stampOf } from '../chat/small-card.mjs'

const WORDS = {
  ru: {
    mail: 'почта', ask: 'Отправить этот ответ?', to: 'Кому', matter: 'Дело', plan: 'План', send: 'Отправить', change: 'Изменить', no: 'Не отправлять', changing: 'Напишите внизу, что изменить', connect: 'Ввести пароль',
    going: 'Отправляю ответ…', maybe: 'Ушёл ли ответ?', maybeWhy: 'Связь прервалась на середине. Посмотрите папку «Отправленные» в Gmail: сам я второй раз не отправлю.', went: 'Ушёл', notWent: 'Не ушёл',
    whom: 'Кому ответить?', both: 'Обоим', all: 'Всем', next: (names) => `Затем: ${names}`,
    sent: 'Ответ ушёл', sentAt: 'Отправлено {at}', gone: 'Ответ не отправлен', goneAt: 'Вы отменили его {at}', changed: 'Ответ изменён', changedAt: 'Новый текст ниже', picked: 'Кому ответить', what: (who) => `Что ответить? ${who}`, didSend: 'Отправил ✅', didNot: 'Хорошо, не отправляю.',
  },
  en: {
    mail: 'mail', ask: 'Send this answer?', to: 'To', matter: 'Matter', plan: 'Plan', send: 'Send', change: 'Change', no: 'Do not send', changing: 'Write below what to change', connect: 'Enter the password',
    going: 'Sending the answer…', maybe: 'Did the answer go?', maybeWhy: 'The connection broke halfway. Look into “Sent” in Gmail: I never send it twice by myself.', went: 'It went', notWent: 'It did not',
    whom: 'Whom to answer?', both: 'Both', all: 'All of them', next: (names) => `Then: ${names}`,
    sent: 'The answer went', sentAt: 'Sent {at}', gone: 'The answer was not sent', goneAt: 'You cancelled it {at}', changed: 'The answer was changed', changedAt: 'The new text is below', picked: 'Whom to answer', what: (who) => `What to answer? ${who}`, didSend: 'Sent ✅', didNot: 'All right, I do not send it.',
  },
}
export const draftWords = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

/** States of it that still ask the person something. */
export const LIVE = ['waits', 'change', 'asks', 'pick', 'maybe']
const short = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trim()}…` : t }

/**
 * What the chat tool draws of a kept draft: `form`, `small`, or nothing — then its words stand as an ordinary message (`asks`).
 * @param {any} d `metadata.draft` @param {{ lang: string, zone?: string, base: string }} how `base` — the branch of the mail with its language
 * @returns {{ form?: import('../../_tools/chat/types/chat').ChatForm, small?: import('../../_tools/chat/types/chat').ChatSmall }}
 */
export function drawDraft(d, { lang, zone, base }) {
  const w = draftWords(lang), at = (ms) => stampOf(ms, { lang, zone }), who = d?.who || d?.to || '', href = d?.thread ? `${base}/letters/${d.thread}` : null
  const thin = (title, line) => ({ small: smallCard({ title: who ? `${title} · ${who}` : title, line, sign: '✉️', href }, { lang, zone }) })
  if (d?.state === 'sent') return thin(w.sent, w.sentAt.replace('{at}', () => at(d.at)))
  if (d?.state === 'gone') return thin(w.gone, w.goneAt.replace('{at}', () => at(d.at)))
  if (d?.state === 'changed') return thin(w.changed, w.changedAt)
  if (d?.state === 'picked') return { small: smallCard({ title: w.picked, line: d.names ?? '', sign: '✉️' }, { lang, zone }) }
  if (d?.state === 'pick') {
    const list = d.of ?? []
    return { form: { from: w.mail, title: w.whom, sub: d.why || null, keys: [...list.map((c) => ({ label: short(c.line ? `${c.who}: ${c.line}` : c.who, 60), press: `to:${c.id}`, main: true })), { label: list.length > 2 ? w.all : w.both, press: 'to:all' }] } }
  }
  if (!['waits', 'change', 'going', 'maybe'].includes(d?.state)) return {}
  const rows = [{ label: w.to, value: short(d.who ? d.who : d.to, 60), href }, ...(d.rows ?? []).map((r) => ({ label: r.kind === 'plan' ? w.plan : w.matter, value: short(r.title, 60), href: r.href }))]
  // the address itself is seen when it is not the name already: what goes and where is what they allow
  const card = { from: d.box || w.mail, rows, body: `«${d.text}»`, meaning: d.meaning || null }, next = d.then?.length ? w.next(d.then.flatMap((q) => q.names ?? []).join(', ')) : null
  if (d.state === 'going') return { form: { ...card, title: w.going, keys: [] } }
  if (d.state === 'maybe') return { form: { ...card, title: w.maybe, note: d.note || w.maybeWhy, keys: [{ label: w.went, press: 'went', main: true }, { label: w.notWent, press: 'notwent' }] } }
  const change = d.state === 'change', send = { label: w.send, press: 'send', main: !change && d.needs !== 'box' }
  return { form: { ...card, title: w.ask, sub: change ? w.changing : [d.who && d.to ? d.to : null, next].filter(Boolean).join(' · ') || null, note: d.note || null,
    keys: change ? [send, { label: w.no, press: 'no' }] : [...(d.needs === 'box' ? [{ label: w.connect, href: `${base}/connect`, main: true }] : []), send, { label: w.change, press: 'change' }] } }
}
