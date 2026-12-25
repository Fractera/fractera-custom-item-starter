// WHAT THE PERSON DOES IN THE PLANNER'S CHAT (core step 1011-11): they come in, write, press a key, or give the talk to another model. Words written here never pass the router: they answer the open question,
// change the plan they were asked to change, or begin a new one. The door `tg/api/plan` calls it, the samples too; no thought is waited for here.
import { personZone } from '../projects/telegram.mjs'
import { deleteMessage, newMessageId, replaceParts } from '../chat/store.mjs'
import { answer, questionOf } from './answer.mjs'
import { asksOf, cameIn, carryOver, chatOfDay, dayAt, deskSay, isDay, openIn, seenNow, takeOffer, textOf } from './desk.mjs'
import { eraseHeard, sureIn, wantsErase } from './erase.mjs'
import { tell } from './hand.mjs'
import { planned, said } from './loop.mjs'
import { keepHere, pressDesk } from './picks.mjs'

const MODELS = { haiku: 'medium', sonnet: 'medium', opus: 'high' }, EFFORTS = new Set(['low', 'medium', 'high', 'xhigh', 'max'])
/** The person's choice of a model as the core takes it, or null. Pure. */
export const howOf = (model, effort = null) => (Object.hasOwn(MODELS, String(model)) ? { model, effort: model === 'opus' && EFFORTS.has(effort) ? effort : MODELS[model] } : null)

/** @typedef {{ sql: any, dir: string, env?: Record<string, string | undefined>, lang?: string, zone?: string, person: { who: string | null, alone: boolean }, now?: Date, day?: any, fetchImpl?: typeof fetch }} At */
/** They opened it: the bot's button goes, the phone's point is good for half an hour. @param {At} at @param {{ point?: { lat: number, lon: number } | null }} [q] */
export async function comeIn({ sql, dir, env = process.env, lang = 'ru', person, zone = null, now = new Date(), fetchImpl = fetch }, { point = null } = {}) {
  seenNow(env, now)
  if (point) await keepHere(sql, dir, { point, now })
  await cameIn(env, { chat: person.who, lang }, fetchImpl)
  await carryOver(sql, { lang, now, zone: zone ?? personZone(env) })
  return { ok: true }
}

/** They pressed «Запланировать» under an ordinary answer (1011-14): the question becomes their words in today's chat, and a plan begins of it and of what they were told. Pressed before, or its day is over — the chat
 *  opens as it is. → { ok, begun } @param {At} at @param {{ offer: string }} press */
export async function takeUp({ sql, dir, env = process.env, person, zone = null, now = new Date() }, { offer }) {
  const o = takeOffer(env, offer, now), id = `offer-${offer}`
  seenNow(env, now)
  if (!o) return { ok: true, begun: false }
  await deskSay(sql, { id, text: o.text, mine: person.who ?? '', now, zone: zone ?? personZone(env) })
  await planned(sql, dir, { id, text: o.text, title: o.title || o.text, tg: person.who, now, desk: {}, told: o.answer || null })
  return { ok: true, begun: true }
}

/** Their words. `day` — the chat they stand in: today's, or a day ahead whose talk then goes on there (Roma, 4285: another day is another chat); one behind is only read. `change` — the plan they pressed
 *  «Изменить» on. → { ok, stopped? } @param {At} at @param {{ text: string, model?: string | null, effort?: string | null, by?: string | null, change?: string | null, day?: string | null }} said */
export async function write({ sql, dir, env = process.env, lang = 'ru', person, zone: own = null, now = new Date() }, { text, model = null, effort = null, by = null, change = null, day = null }) {
  const words = String(text ?? '').trim().slice(0, 4000), zone = own ?? personZone(env), today = dayAt(now, zone), on = isDay(day) && day !== today ? day : null, how = { ...howOf(model, effort), ...(on ? { on } : {}) }, id = newMessageId(now.getTime())
  if (!words) return { ok: false, why: 'no-words' }
  if (on && on < today) return { ok: false, why: 'behind' }
  seenNow(env, now)
  await deskSay(sql, { id, text: words, mine: person.who ?? '', now, zone, day: on, ...(how.model ? { model: how.model, effort: how.effort, ...(by ? { by } : {}) } : {}) })
  const known = change ? (await sql("SELECT id FROM tg_nodes WHERE id = ? AND kind = 'file' AND state NOT IN ('done', 'cancelled')", [String(change)]))[0]?.id ?? null : null, matter = known ?? (await openIn(sql, chatOfDay(on ?? today)))?.matter ?? null
  // «сотри дело …», and «да» to its question: read before anything else, whichever matter the chat talks of (1011-12)
  const e = await eraseHeard(sql, dir, { id, matter: wantsErase(words)?.named ? null : known ?? (sureIn(words) === null ? matter : null), text: words, now, lang })
  if (e) { await deskSay(sql, { id: e.question ? `ask-${e.question}` : `erase-${id}`, text: e.text, now: new Date(now.getTime() + 1), zone, day: on, // under their words, never above
     ...(e.question ? { ask: e.question, matter: e.matter } : {}) }); return { ok: true, erase: e.erase } }
  if (!matter) { await planned(sql, dir, { id, text: words, tg: person.who, now, desk: how }); return { ok: true } }
  const r = await said(sql, dir, { id, matter, text: words, now, lang, live: true, desk: how, change: Boolean(known) })
  if (r.stopped) await deskSay(sql, { id: `stop-${id}`, text: `⏹ «${r.title}»`, now, zone, day: on })
  return { ok: true, ...(r.stopped ? { stopped: true } : {}) }
}

/** The talk goes on with another model: the first words are read anew when nothing was answered yet; the people and the shops are looked for again; else it only thinks from now on. */
async function modelTo({ sql, dir, lang, now }, q, how) {
  const { n } = (await sql("SELECT COUNT(*) AS n FROM tg_questions WHERE matter = ? AND state = 'answered'", [q.matter]))[0], [first] = await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [q.matter])
  await tell(sql, dir, { id: `model:${q.id}:${how.model}:${now.getTime()}`, kind: 'model', matter: q.matter, data: { desk: how }, now }, (h) => { if (Number(n) && q.kind === 'guests') { const { people, ...about } = q.about ?? {}; h.alsoIs('questions', q.id, { shown: 0, about }) } })
  if (Number(n) || !first) return
  const { text } = JSON.parse(first.data)
  for (const m of await asksOf(sql, q.id)) await deleteMessage(sql, m.id)
  await said(sql, dir, { id: `again-${q.id}-${how.model}`, matter: q.matter, text, now, lang, live: true, desk: how, again: true })
}

/** One press. `v` — a key's own (`desk.mjs` keysOf). → { ok } | { ok: false, why, as? } @param {At} at @param {{ question: string, v: string, place?: any, keep?: boolean }} press */
export async function press(at, { question, v, place = null, keep = false }) {
  const { sql, dir, lang = 'ru', now = new Date() } = at, q = await questionOf(sql, question), n = /^b:(\d{1,2})$/.exec(v)?.[1], to = /^model:(haiku|sonnet|opus)$/.exec(v)?.[1]
  seenNow(at.env ?? process.env, now)
  if (!q || q.state !== 'open') return { ok: false, why: 'gone' }
  if (to) { await modelTo({ sql, dir, lang, now }, q, howOf(to)); return { ok: true, model: to } }
  if (n !== undefined) return answer(at, { question, v: Number(n) })
  const r = await pressDesk({ sql, dir, lang, now }, { question: q, value: v, place, keep })
  // a shop of their own stands in the message's list too
  if (r.ok && v === 'own') { const text = textOf(await questionOf(sql, question), lang); for (const m of await asksOf(sql, q.id)) await replaceParts(sql, m.id, [{ type: 'text', text }]) }
  return r
}
