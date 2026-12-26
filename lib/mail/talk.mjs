// THE CHAT OF THE MAIL OF A DAY (core step 1015; Roma, 2026-12-26, Telegram 4750: «Почта за сегодня» is a matter of one day like «План»; 4764: «на вкладке почты есть кнопка чата»). A talk of its own for every day, kept
// where every talk of this element is (`lib/chat/store.mjs`). The person asks in their own words, the element that gives `mailbox` answers out of the letters — a model without tools reads them, code checks every number
// and name against the letters — and both are kept here. 🔒 A letter never comes into this talk whole: only what was said about it; its text is opened on its own screen.
import { loadChat, saveMessage } from '../chat/store.mjs'

export const chatOfMail = (day) => `mail-${day}`
/** So many messages at once; an older page comes by `before`. */
export const PAGE = 60
/** The mail hears at most so many pairs of the same talk before the question. */
const BEFORE = 3

const WORDS = {
  ru: { letter: 'Открыть письмо', day: 'Почта за сегодня', connect: 'Подключить Gmail', silent: 'Почта сейчас не отвечает. Письма на месте, спросите через минуту.', no_box: 'Не знаю: почта ещё не подключена. Подключим, это несколько минут, и я буду видеть, кто вам пишет.', limit: 'Лимит Claude исчерпан. Письма собираю и отвечу, когда он обновится.', busy: 'Ещё отвечаю на прошлый вопрос.', reply: 'Отвечать на письма из чата я пока не умею. Откройте письмо, там видно, кому и о чём ответить.', remind: 'Напоминать о письмах я пока не умею. Скажите об этом в чате «План», там напомню.', matter: 'Делать из письма дело я пока не умею. Скажите о нём в общем чате, и дело появится.' },
  en: { letter: 'Open the letter', day: "Today's mail", connect: 'Connect Gmail', silent: 'The mail does not answer now. The letters are safe, ask again in a minute.', no_box: 'I do not know: the mail is not connected yet. It takes a few minutes, and then I see who writes to you.', limit: "Claude's limit is used up. I keep collecting the letters and answer when it renews.", busy: 'I am still answering the last question.', reply: 'I cannot answer letters from the chat yet. Open the letter: it shows whom and about what to answer.', remind: 'I cannot remind you of letters yet. Say it in the chat of the plan and I will.', matter: 'I cannot turn a letter into a matter yet. Say it in the common chat and the matter appears.' },
}
export const talkWords = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

/** What the mail said, as words and keys of this talk. Pure. `base` — the branch's address with the language.
 *  @param {any} r the answer of `POST /api/mail-ask`, or a refusal with `error` @param {{ lang: string, base: string }} io → { text, rows, mail } */
export function saidOf(r, { lang, base }) {
  const w = talkWords(lang)
  if (!r?.ok) return { text: w[r?.error] ?? w.silent, rows: r?.error === 'no_box' ? [[{ label: w.connect, href: `${base}/connect` }]] : [], mail: { error: String(r?.error ?? 'silent') } }
  if (r.kind === 'order') { const id = r.order?.id; return { text: w[r.order?.do] ?? w.reply, rows: id ? [[{ label: w.letter, href: `${base}/letters/${id}` }]] : [], mail: { kind: 'order', letters: id ? [id] : [] } } }
  const ids = (r.letters ?? []).map((l) => l.id).filter(Boolean), source = String(r.source ?? '').replace(/\s+/g, ' ').trim()
  // one letter — the way to it; several — the list of the day stands one press away, on the other side of this very screen
  return { text: `${String(r.answer ?? '').trim()}${source ? `\n> ${source}` : ''}`, rows: ids.length === 1 ? [[{ label: w.letter, href: `${base}/letters/${ids[0]}` }]] : [], mail: { kind: r.kind, letters: ids.slice(0, 20) } }
}

/** The pairs said before, the freshest last. Pure. */
export function pairsOf(messages) {
  const words = (m) => (m.parts ?? []).filter((p) => p.type === 'text').map((p) => p.text).join('\n').replace(/\n> .*$/s, '').trim(), out = []
  for (let i = 0; i < messages.length - 1; i++) if (messages[i].role === 'user' && messages[i + 1].role === 'assistant') out.push({ q: words(messages[i]).slice(0, 400), a: words(messages[i + 1]).slice(0, 600) })
  return out.slice(-BEFORE)
}

/** Their words are kept first, then the mail is asked, then its answer is kept: a closed window loses nothing.
 *  @param {{ sql: any, ask: (body: object) => Promise<any>, day: string, text: string, person: string, lang: string, base: string, zone: string, model?: string | null, effort?: string | null, now?: () => number }} io */
export async function askMailTalk({ sql, ask, day, text, person, lang, base, zone, model = null, effort = null, now = Date.now }) {
  const chat = chatOfMail(day), { messages } = await loadChat(sql, chat, { limit: 2 * BEFORE + 2 })
  const how = model ? { model, ...(effort ? { effort } : {}) } : {}
  await saveMessage(sql, chat, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'miniapp', author: `person:${person}`, at: now(), ...how } })
  const said = saidOf(await ask({ text, lang, zone, day, before: pairsOf(messages), ...how }), { lang, base })
  const { id } = await saveMessage(sql, chat, { role: 'assistant', parts: [{ type: 'text', text: said.text }, ...(said.rows.length ? [{ type: 'data-buttons', data: { rows: said.rows } }] : [])], metadata: { via: 'miniapp', author: 'agent', sender: 'hq', at: now(), mail: said.mail } })
  return { ok: true, id, kind: said.mail.kind ?? null }
}
