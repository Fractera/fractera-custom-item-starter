// THE GROUPS OF LETTERS IN THE CHAT (core step 1015; Roma, 2026-12-26, Telegram 4903: «если приходит сообщение одной группы то предыдущие более ранние сообщения удаляются … ярлычок как картинку слева … «группа личные, непрочитанные пять» …
// когда пользователь открывает читает а потом приходит следующее … предыдущий ярлычок исчезает а в новом … одно непрочитанной»). One rule of the mail — one message in the bot and one thin line in the talk of the day, however many
// letters came. «Почта» counts (`POST /api/mail-word`, kind `group`), the message is made here; no model. The label's colour is this element's own: Gmail does not give it over IMAP.
// 🔒 The caption is said in words beside the picture: a phone shows it in its notification, a picture alone reads there as «Photo».
import { deleteMessage, getMessage, messagesById, saveMessage, settleMessages } from '../chat/store.mjs'
import { stampOf } from '../chat/small-card.mjs'
import { removeCard, sendCard } from '../projects/telegram.mjs'
import { renderStrip } from '../snippet/strip.mjs'
import { chatOfMail } from './talk.mjs'
import { isoIn, sayCard } from './word.mjs'

/** The colours a label may have: the tiles of the Mini App (`styles/globals.css`, `--tg-tile-*`), said once more for a picture that no browser draws. */
export const LABELS = { red: '#ef4444', orange: '#f59e0b', yellow: '#eab308', green: '#22c55e', blue: '#2f80ed', violet: '#a855f7', grey: '#8e8e93' }
const WORDS = {
  ru: { unread: { one: '{n} непрочитанное', few: '{n} непрочитанных', many: '{n} непрочитанных', other: '{n} непрочитанных' }, fresh: { one: '{n} новое', few: '{n} новых', many: '{n} новых', other: '{n} новых' }, last: 'Последнее:', open: 'Открыть', read: 'Прочитано {at}', below: 'Новая карточка ниже' },
  en: { unread: { one: '{n} unread', other: '{n} unread' }, fresh: { one: '{n} new', other: '{n} new' }, last: 'The last one:', open: 'Open', read: 'Read {at}', below: 'The new card is below' },
}
const wordsOf = (lang) => WORDS[lang === 'ru' ? 'ru' : 'en']
/** Mailings are «new», the letters of any other rule are «unread» (the agreed drawings). */
export const unreadWords = (n, lang, rule = null) => { const f = wordsOf(lang)[rule === 'offers' ? 'fresh' : 'unread']; return (f[new Intl.PluralRules(lang === 'ru' ? 'ru' : 'en').select(n)] ?? f.other).replace('{n}', String(n)) }
export const groupId = (rule, at) => `mail-group-${rule}-${Number(at).toString(36)}`
export const groupHref = (rule, lang) => `/${lang}/mail/groups/${rule}`
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The label itself, the square at the left of the picture; `quiet` — everything in the group was read. */
const tileOf = (color, quiet) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="296" height="296" viewBox="0 0 296 296"><rect width="296" height="296" fill="${color}" opacity="${quiet ? 0.5 : 1}"/><g transform="translate(76 76) scale(6)" opacity="${quiet ? 0.7 : 1}"><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" fill="#fff"/><circle cx="7.5" cy="7.5" r="1.7" fill="${color}"/></g></svg>`)
/** The picture of a group: unread — in a frame of its colour, read — folded and quiet. @param {{ name: string, color: string }} rule @param {{ line: string, quiet?: boolean, root: string }} how */
export const groupStrip = (rule, { line, quiet = false, root }) => { const c = LABELS[rule.color] ?? LABELS.grey; return renderStrip({ title: rule.name, line, picture: tileOf(c, quiet), frame: quiet ? null : c, root }) }

/** The same group as one thin line of the talk: `tone` is the label's colour, the chat tool draws the label and the frame by it. Pure. */
export function groupSmall(rule, { unread, at = null, lang, zone, now }) {
  const w = wordsOf(lang)
  return { title: rule.name, line: unread ? unreadWords(unread, lang, rule.id) : w.read.replace('{at}', () => stampOf(at, { lang, zone, now }).replace(/:\d\d$/, '')), aside: null, picture: null, sign: null, tone: rule.color, href: groupHref(rule.id, lang), ...(unread ? { waits: true } : {}) }
}

/** The word `group`: letters came to a rule, or all of them were read elsewhere. @param {any} io the one of `say.mjs`, with `root` @param {any} word @returns {Promise<{ said: true } | { said: false, why: string } | { silent: string }>} */
export async function group(io, { rule, unread, last, at, readAt, phrase }) {
  const { sql, env, to, now, lang, zone, fetchImpl, root } = io, w = wordsOf(lang), before = (await messagesById(sql, [`mail-group-${rule.id}-*`]))
  if (!unread) return (await readGroup({ sql, now, lang, zone }, rule.id, readAt ? readAt * 1000 : now)) ? { said: true } : { said: false, why: 'already' }
  const id = groupId(rule.id, at)
  if (await getMessage(sql, id)) return { said: false, why: 'already' }
  const line = unreadWords(unread, lang, rule.id), gist = last ? sayCard(last, { now, zone, lang }) : '', text = phrase || (gist ? `${unread > 1 ? `${w.last} ` : ''}${gist}` : line)
  // the count stands on the picture, the caption never repeats it (the drawing agreed in 4907)
  const r = await sendCard(env, { chat: to, photo: await groupStrip(rule, { line, root }), caption: esc(text), above: false, buttons: [{ label: w.open, href: groupHref(rule.id, lang) }] }, fetchImpl)
  if (!r.ok) return /^telegram:/.test(String(r.detail)) ? { silent: r.detail } : { said: false, why: 'nobody' }
  await saveMessage(sql, chatOfMail(isoIn(now, zone)), { id, role: 'assistant', parts: [{ type: 'text', text: `${rule.name}: ${text}` }], metadata: { via: 'telegram', author: 'agent', sender: 'hq', at: now, tg: { chat: Number(to), msg: r.messageId }, mail: { kind: 'group', rule }, small: groupSmall(rule, { unread, lang, zone, now }) } })
  // the new one stands: only now the one before leaves, so a silence of Telegram never loses the group
  for (const m of before) {
    const tg = m.metadata?.tg
    if (tg?.msg && !m.metadata?.cardGone) {
      const { how } = await removeCard(env, { chat: tg.chat, messageId: tg.msg, lang, thin: () => groupStrip(rule, { line: w.below, quiet: true, root }) }, fetchImpl)
      if (!how) continue
    }
    await deleteMessage(sql, m.id)
  }
  return { said: true }
}

/** The person opened the group (or read it all in Gmail): its card is dealt with — thin here at once, in the bot at its next turn (`small-in-bot.mjs`). → how many */
export async function readGroup({ sql, now = Date.now(), lang, zone }, id, at = now) {
  const [m] = await messagesById(sql, [`mail-group-${id}-*`]), rule = m?.metadata?.mail?.rule
  return rule && !m.metadata.settled ? settleMessages(sql, [m.id], { at, did: 'closed' }, { small: groupSmall(rule, { unread: 0, at, lang, zone, now }) }) : 0
}
