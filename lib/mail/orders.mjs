// WHAT THEY ASKED TO DO WITH THEIR LETTERS (core step 1015, part 3; the agreed screens 11, 13, 14): «Марте отвечу сама, напомни в семь. Остальное не важно» is several things said at once. «Почта» names them (`orders` of
// `POST /api/mail-ask`, in the order they were said) and closes the letters itself (`did`); this element does the rest: a reminder in its own calendar, a reply that waits for their «да». What was done is said in one message, the replies
// come after it, one question at a time. An answer without `orders` — a mail of an older version — is not read here.
import { saveMessage } from '../chat/store.mjs'
import { elementDirOf } from '../cron/pen.mjs'
import { remindOfLetter } from './remind.mjs'
import { nextReply } from './reply.mjs'
import { saidWill } from './say.mjs'
import { momentOf, sayCard, willRemind } from './word.mjs'

const WORDS = {
  ru: { closed: { one: 'Закрыл {n} письмо', few: 'Закрыл {n} письма', many: 'Закрыл {n} писем', other: 'Закрыл {n} письма' }, rest: { one: 'Остальное {n} письмо закрыл', few: 'Остальные {n} письма закрыл', many: 'Остальные {n} писем закрыл', other: 'Остальные {n} письма закрыл' }, sorted: ', почта за сегодня разобрана ✅', matter: 'Делать из письма дело я пока не умею: скажите о нём в общем чате, и дело появится', noRemind: 'Напоминание не поставил: почта не нашла это письмо', letter: 'Открыть письмо' },
  en: { closed: { one: 'Closed {n} letter', other: 'Closed {n} letters' }, rest: { one: 'Closed the other {n} letter', other: 'Closed the other {n} letters' }, sorted: ", today's mail is sorted ✅", matter: 'I cannot turn a letter into a matter yet: say it in the common chat and the matter appears', noRemind: 'The reminder is not set: the mail did not find this letter', letter: 'Open the letter' },
}
const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v)
/** «2026-12-26T19:00» on the wall of `zone` → ms; an hour that is over or no hour — null: the evening is taken then. */
export function hourSaid(at, { zone, now }) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(String(at ?? '')), ms = m ? momentOf(m[1], m[2], zone) : NaN
  return ms > now ? ms : null
}
/** The orders as this element does them, at most three; not one of them — null. Pure. */
export function ordersOf(r) {
  if (!r?.ok || !Array.isArray(r.orders)) return null
  const out = r.orders.slice(0, 3).map((o) => ({ do: String(o?.do), ids: (Array.isArray(o?.ids) ? o.ids : []).filter(isId).slice(0, 3), words: String(o?.words ?? '').trim().slice(0, 1000), at: o?.at ?? '' })).filter((o) => ['reply', 'remind', 'matter'].includes(o.do) && (o.ids.length || o.do === 'matter'))
  return out.length ? out : null
}

/** @param {import('./reply.mjs').Io & { env?: any, dir?: string, day: string, remind?: typeof remindOfLetter, will?: typeof saidWill }} io @param {any} r the answer of the mail @param {NonNullable<ReturnType<typeof ordersOf>>} orders
 *  @returns {Promise<{ said: string, reply: Awaited<ReturnType<typeof nextReply>> }>} */
export async function doOrders(io, r, orders) {
  const { sql, call, chat, lang, base, zone, day, env = process.env, dir = elementDirOf(), via = 'miniapp', now = Date.now, remind = remindOfLetter, will = saidWill } = io
  const w = WORDS[lang === 'ru' ? 'ru' : 'en'], how = { now: now(), zone, lang }, lines = [], told = orders.filter((o) => o.do === 'remind').flatMap((o) => o.ids)
  const list = told.length ? (await call('GET', `/api/mail-threads?${new URLSearchParams({ lang, ids: told.join(',') })}`))?.list ?? [] : []
  for (const o of orders) {
    if (o.do === 'matter') lines.push(w.matter)
    if (o.do === 'remind') for (const id of o.ids) {
      const card = list.find((c) => c.id === id)
      if (!card) { lines.push(w.noRemind); continue }
      const { at } = await remind(dir, { id, title: sayCard(card, how), zone, when: hourSaid(o.at, how), now: new Date(how.now) })
      // the message that told of it in the bot says the hour too; without one there is nothing to change
      await will({ sql, env, now: how.now }, id, at).catch(() => 0)
      lines.push(willRemind(at, how))
    }
  }
  const n = Array.isArray(r.did) ? r.did.length : 0
  if (n) {
    const forms = orders.length ? w.rest : w.closed, left = (await call('GET', `/api/mail-day?${new URLSearchParams({ lang, day, zone })}`))
    // sorted — when nobody waits but those the person spoke of in these very words
    const spoken = new Set(orders.flatMap((o) => o.ids)), sorted = Array.isArray(left?.waiting) && !left.more?.waiting && left.waiting.every((c) => spoken.has(c.id))
    lines.push(`${(forms[new Intl.PluralRules(lang).select(n)] ?? forms.other).replace('{n}', String(n))}${sorted ? w.sorted : ''}`)
  }
  const said = lines.map((l) => (/[.!?✅]$/.test(l) ? l : `${l}.`)).join(' ')
  if (said) await saveMessage(sql, chat, { role: 'assistant', parts: [{ type: 'text', text: said }, ...(told.length === 1 && !n ? [{ type: 'data-buttons', data: { rows: [[{ label: w.letter, href: `${base}/letters/${told[0]}` }]] } }] : [])], metadata: { via, author: 'agent', sender: 'hq', at: now(), mail: { kind: 'order', letters: told } } })
  const reply = await nextReply(io, orders.filter((o) => o.do === 'reply').map((o) => ({ ids: o.ids, words: o.words, why: String(r.answer ?? '') })))
  return { said, reply }
}
