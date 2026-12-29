// «WHAT TIME IS IT WHERE YOU ARE?», ASKED WHERE THE PERSON SPEAKS (core step 1036-4; Roma, 2026-12-29, Telegram 5894: «если пользователь ставит во Владивостоке напоминания завтра в 14:00 речь идёт именно о
// Владивостоке а что запишет сервер?»). An hour was named and nobody has confirmed whose clock it goes by. The question goes where they are: a line with a key in the planner's chat, a message with the same key in
// the bot; the key opens the home, where the clock stands. An element with no address of its own has no such screen: the clocks of the world stand as keys under the input line, a press comes as their own words.
// 🔒 The question is ONE: asked again under later words it leaves its older place, and once the clock is known it becomes a line of what was done, with no key (3524).
// 🔒 THEY HAVE MOVED (core step 1036-6; 5901, 6053): seen in another place by their phone or by their own words, they are asked once, in one chat, whose clock it is now (`raiseMove`). An hour named before they have answered puts
// the alarm lower with one sentence more. Any road of the answer ends in `settleClock`: what waited is taken up, the receipt stands in the chat where the list stood and takes the list away with it.
// 🔒 What waited is never lost: the engine's words are thought over anew (`freeFacts`); what the agent could not set (`npm run clock -- ask --for`) comes back to it with the person's own words, never with a day
// counted before: «tomorrow» of the machine may be another day than theirs.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deleteMessage, loadChat, messagesOfAsk, moveMessages, replaceParts } from './chat/store.mjs'
import { askedAt, clockSure, dropAsked, keepAsked } from './clock-asked.mjs'
import { changeWords } from './clock-change.mjs'
import { keptZone } from './clock-confirm.mjs'
import { livedYesterday, movedWords, moveKeys, moveOf, stayedWords } from './clock-moved.mjs'
import { dataDirOf, zoneHere } from './clock.mjs'
import { clash, wallAt } from './cron/moment.cjs'
import { catalogOf, newEntry } from './cron/pen.mjs'
import { chatOfDay, dayAt, deskSay } from './engine/desk.mjs'
import { editCalendar, freeFacts } from './engine/hand.mjs'
import { closeAsk, dropMessage, keepReply, linkLang, sendKeys, sendWithButtons, siteOf } from './projects/telegram.mjs'
import { byOf, cityOf, rowsAt } from './zones.mjs'

/** The ids of the two questions in the chats — whose clock is it, are you still there — and the reason for which the engine's words wait. */
export const CLOCK_ASK = 'personclock'
export const MOVED_ASK = 'clockmoved'
const CLOCK = 'clock'
/** Several plans of one message name several hours: they are asked once. */
const SOON_MS = 120_000

const WORDS = {
  ru: {
    ask: (h, d) => `🕐 Который у вас час? На сервере сейчас ${h}, ${d}.`,
    named: { key: 'Вы назвали время, а чьи это часы, я ещё не знаю. Сверьте их один раз, и я сразу всё поставлю.', list: 'Вы назвали время, а чьи это часы, я ещё не знаю. Выберите свой город в списке под строкой ввода, и я сразу всё поставлю.' },
    first: { key: 'Сверьте часы один раз: по ним пойдут все напоминания.', list: 'Выберите свой город в списке под строкой ввода: по этим часам пойдут все напоминания.' },
    go: 'Сверить часы', hint: 'Ваш город', known: (city, h) => `✓ Часы ваши: ${city}, ${h}`, set: (by, h) => `✅ Часы идут по ${by}, сейчас ${h}.`,
  },
  en: {
    ask: (h, d) => `🕐 What time is it where you are? On the server it is ${h} now, ${d}.`,
    named: { key: 'You named an hour, and I do not know yet whose clock it goes by. Check it once, and I will set everything right away.', list: 'You named an hour, and I do not know yet whose clock it goes by. Choose your city from the list under the input line, and I will set everything right away.' },
    first: { key: 'Check the clock once: every reminder will go by it.', list: 'Choose your city from the list under the input line: every reminder will go by its clock.' },
    go: 'Check the clock', hint: 'Your city', known: (city, h) => `✓ Your clock: ${city}, ${h}`, set: (by, h) => `✅ The clock goes by ${by} now, it is ${h} there.`,
  },
}
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
const hourAt = (now, tz) => wallAt(now.getTime(), tz).time

/** The words of the question: the server's hour stands in them, theirs stands beside the message itself. Pure. @param {{ lang: string, tz: string, named: boolean, list: boolean, now: Date }} q */
export function askWords({ lang, tz, named, list, now }) {
  const w = of(lang), day = new Intl.DateTimeFormat(lang === 'ru' ? 'ru' : 'en', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  return `${w.ask(hourAt(now, tz), day)} ${w[named ? 'named' : 'first'][list ? 'list' : 'key']}`
}
/** The clocks of the world as keys of a chat: the server's own first, or the place they named (`place`) by its name alone, then from west to east. «Владивосток · 23:24». Pure. @param {{ lang: string, tz: string, now: Date, place?: string | null }} q */
export function clockKeys({ lang, tz, now, place = null }) {
  const rows = rowsAt(now.getTime(), lang, place ?? tz)
  return [...rows.filter((r) => r.mine).map((r) => (place ? { ...r, tz: place, label: cityOf(place, lang) } : r)), ...rows.filter((r) => !r.mine)].map((r) => `${r.label} · ${hourAt(now, r.tz)}`)
}

/** @typedef {{ sql: (text: string, params?: unknown[]) => Promise<Record<string, any>[]>, env: Record<string, string | undefined>, lang: string, now?: Date }} At */
let turn = Promise.resolve()
/** One at a time: several thoughts of one message come here in the same second, and a press may come while the alarm is still on its way. @template T @param {() => Promise<T>} act @returns {Promise<T>} */
const inTurn = (act) => { const mine = turn.then(act); turn = mine.then(() => undefined, () => undefined); return mine }
/**
 * Ask it. `chat` — whom, by their Telegram id; `desk` — they spoke in the planner's chat: its line stands there (`on` — a day ahead), and the bot is silent; `named` — an hour was named; `place` — they said where they are.
 * @param {At & { chat?: string | null, desk?: { id: string, on?: string | null } | null, named?: boolean, place?: string | null }} q @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, text?: string, known?: true, stands?: true, detail?: string }>} `known` — there is nothing to ask; `stands` — asked a moment ago
 */
export const askClock = (q, fetchImpl = fetch) => inTurn(() => ask(q, fetchImpl))
async function ask({ sql, env, lang, chat = null, desk = null, named = false, place = null, now = new Date() }, fetchImpl) {
  const { tz } = zoneHere(env), data = dataDirOf(env), w = of(lang), list = !desk && !siteOf(env), key = keyHome(env, lang)
  if (clockSure(env)) return { ok: true, known: true }
  if (askedAt(data, now.getTime())?.kind === 'moved') return alarm({ sql, env, lang, chat, desk, named, now }, fetchImpl)
  const text = askWords({ lang, tz, named, list, now }), before = await messagesOfAsk(sql, CLOCK_ASK)
  if (desk) await deskSay(sql, { id: `clock-${desk.id}`, zone: tz, day: desk.on ?? null, text, now, rows: [[key]], ask: CLOCK_ASK })
  else {
    const last = before.find((m) => String(m.metadata?.tg?.chat) === String(chat))
    if (last && now.getTime() - last.metadata.at < SOON_MS) return { ok: true, stands: true, text: last.parts[0].text }
    const sent = list ? await sendKeys(env, { chat, text, keys: clockKeys({ lang, tz, now, place }), hint: w.hint }, fetchImpl) : await sendWithButtons(env, { chat, text, buttons: [key] }, fetchImpl)
    if (!sent.ok) return { ok: false, detail: sent.detail }
    await keepReply(sql, { files: [], chat, messageId: sent.messageId, text, at: now.getTime(), rows: list ? [] : [[key]], ask: CLOCK_ASK })
    if (list && data) keepAsked(data, { kind: 'first', at: now.toISOString(), tz: place ?? tz, chat: String(chat), msg: sent.messageId })
  }
  for (const m of before) await leave(sql, env, m, fetchImpl)
  return { ok: true, text }
}
const keyHome = (env, lang) => ({ label: of(lang).go, href: `/${linkLang(env)}/tg` })

// ── they have moved ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** They were seen in a place, by their phone at an opening or by their own words: what it means for their clock (`moveOf`), and the question is written down at once — from this moment on the home shows it and an hour of theirs
 *  waits. Asked already about this very clock → nothing new; about another one → this place takes its turn. `back` — they are home again before they answered: the question is gone, the caller closes it (`settleClock`).
 *  @param {{ env: Record<string, string | undefined>, to: string, by: 'phone' | 'words', before?: string | null, said?: string | null, now?: Date }} seen @returns {{ road: 'first' | 'same' | 'back' | 'stays' | 'stands' | 'moved', asked: import('./clock-asked.mjs').Asked | null }} */
export function moveSeen({ env, to, by, before = null, said = null, now = new Date() }) {
  const data = dataDirOf(env), at = now.getTime(), kept = data ? keptZone(data) : null, asked = askedAt(data, at), road = moveOf({ kept, to, by, before }, at), stands = asked?.kind === 'moved'
  if (road === 'same' && stands) { dropAsked(data); return { road: 'back', asked } }
  if (road !== 'moved' || !kept || !data) return { road, asked }
  if (stands && !clash(asked.tz, to, at)) return { road: 'stands', asked }
  return { road, asked: keepAsked(data, { kind: 'moved', at: now.toISOString(), tz: to, was: kept.tz, by, ...(said ? { said: String(said).slice(0, 300) } : {}), ...(stands && asked.chat ? { chat: asked.chat, former: asked.msg ?? asked.former } : {}) }) }
}
/** The alarm in their chat, once, with the clocks of the world as keys under the input line. Answered while it was on its way → nothing goes out. @param {At & { chat: string }} q @param {typeof fetch} [fetchImpl] */
export const raiseMove = (q, fetchImpl = fetch) => inTurn(() => alarm(q, fetchImpl))
async function alarm({ sql, env, lang, chat = null, desk = null, named = false, now = new Date() }, fetchImpl) {
  const data = dataDirOf(env), q = askedAt(data, now.getTime())
  if (q?.kind !== 'moved') return { ok: true, known: true }
  const say = { lang, tz: q.tz, was: q.was, yesterday: livedYesterday(keptZone(data), now.getTime()), named }, before = (await messagesOfAsk(sql, MOVED_ASK)).filter((m) => stands(m, q))
  if (desk) { // their list stands in the bot as it stood; here is a line with the way to the clock
    const text = movedWords({ ...say, list: false })
    await deskSay(sql, { id: `clock-${desk.id}`, zone: q.was, day: desk.on ?? null, text, now, rows: [[keyHome(env, lang)]], ask: MOVED_ASK })
    for (const m of before.filter((m) => !m.metadata?.tg)) await leave(sql, env, m, fetchImpl)
    return { ok: true, text }
  }
  const text = movedWords({ ...say, list: true })
  if (q.msg && q.chat === String(chat) && now.getTime() - Date.parse(q.at) < SOON_MS && (q.named || !named)) return { ok: true, stands: true, text }
  const sent = await sendKeys(env, { chat, text, keys: moveKeys({ lang, tz: q.tz, was: q.was, now: now.getTime() }), hint: of(lang).hint }, fetchImpl)
  if (!sent.ok) return { ok: false, detail: sent.detail }
  await keepReply(sql, { files: [], chat, messageId: sent.messageId, text, at: now.getTime(), ask: MOVED_ASK })
  const { former: _, ...on } = q
  if (askedAt(data, now.getTime())?.at === q.at) keepAsked(data, { ...on, at: now.toISOString(), chat: String(chat), msg: sent.messageId, ...(named || q.named ? { named: true } : {}) })
  for (const m of before.filter((m) => m.metadata?.tg)) await leave(sql, env, m, fetchImpl)
  return { ok: true, text }
}
/** Is this message the question that stands: the alarm with its list, or a line of the planner's chat that still holds its key. The alarms of former trips are talk. */
const holds = (m) => m.parts.some((p) => p.type === 'data-buttons')
const stands = (m, q) => (m.metadata?.tg ? [q.msg, q.former].includes(m.metadata.tg.msg) && String(m.metadata.tg.chat) === q.chat : holds(m))

/** The same question stands lower now: this one goes. */
async function leave(sql, env, m, fetchImpl) {
  const { tg } = m.metadata ?? {}
  if (tg) await dropMessage(env, { chat: tg.chat, messageId: tg.msg }, fetchImpl)
  await deleteMessage(sql, m.id)
}

// ── what the agent could not set ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const waitsOf = (env) => (env.SERVICE_DATA_DIR ? join(env.SERVICE_DATA_DIR, 'clock-waits.json') : null)
const readWaits = (file) => { try { const all = JSON.parse(readFileSync(file, 'utf8')); return Array.isArray(all) ? all : [] } catch { return [] } }
/** The agent's work that needs an hour of theirs waits for the clock, in their own words. The same words twice are one. → how many wait @param {Record<string, string | undefined>} env @param {string} words */
export function keepWait(env, words, now = new Date()) {
  const file = waitsOf(env), said = String(words ?? '').replace(/\s+/g, ' ').trim().slice(0, 600)
  if (!file || !said) return 0
  const all = [...readWaits(file).filter((x) => x.words !== said), { words: said, at: now.toISOString(), tz: zoneHere(env).tz }].slice(-10), part = `${file}.${process.pid}.part`
  writeFileSync(part, `${JSON.stringify(all, null, 2)}\n`)
  renameSync(part, file)
  return all.length
}
/** Its own clock wakes the agent at the next minute with everything that waited. No such alarm in this element, a pen that refused — they wait on. */
async function wakeWith({ dir, env, tz, now }) {
  const file = waitsOf(env), all = file && existsSync(file) ? readWaits(file) : []
  if (!all.length) return 0
  const wall = (at, zone) => { const w = wallAt(at, zone); return `${w.start} ${w.time}` }
  const message = `The person's clock is known now: ${tz}, ${wall(now.getTime(), tz)} on their wall. Set by it what waited, from their own words and not from a day you counted before: ${all.map((x) => `«${x.words}» (said at ${wall(Date.parse(x.at), tz)} of their wall)`).join('; ')}. Then tell them in one line what stands and when`
  await editCalendar(dir, (plan) => { plan.schedules.push(newEntry(plan, { event: 'agent-task', name: 'The clock is known: set what waited for it', message, at: now.getTime() + 60_000, repeat: 'once' }, { events: catalogOf(dir), now })) })
  rmSync(file, { force: true })
  return all.length
}

/** Before the clock was known a talk with the planner stood in the machine's day: what they said on their own next day (or the one before) goes over into its chat. */
async function intoTheirDay(sql, { was, tz, now }) {
  const from = dayAt(now, was), to = dayAt(now, tz)
  if (from === to) return
  for (;;) { // what goes leaves the page, so the next one is again the last of this chat
    const { messages } = await loadChat(sql, chatOfDay(from), { limit: 60 }), theirs = messages.filter((m) => dayAt(new Date(m.metadata.at), tz) === to).map((m) => m.id)
    if (theirs.length) await moveMessages(sql, theirs, chatOfDay(to))
    if (!theirs.length || theirs.length < messages.length) return
  }
}

/**
 * The clock is known, by whatever road: a press on the home, their words. The question gives way to what was done, their day's talk stands in their day, and everything that waited is taken up.
 * `was` — the zone this process counted by a moment ago; `first` — nobody's clock was known until now.
 * @param {At & { dir: string, was: string, first: boolean }} q `dir` — the element's folder @param {typeof fetch} [fetchImpl] @returns {Promise<{ words: number, jobs: number }>} words of theirs that are thought over now, jobs the agent wakes for
 */
export async function clockKnown({ sql, dir, env, lang, was, first, now = new Date() }, fetchImpl = fetch) {
  const { tz } = zoneHere(env), dared = (what, act) => act.catch((e) => { console.error(`[clock] ${what}: ${String(e?.message ?? e).slice(0, 200)}`); return 0 })
  if (first) await dared('the talk of this day stands where it stood', intoTheirDay(sql, { was, tz, now }))
  const words = await dared('the words that waited are thought over within a minute', freeFacts(sql, dir, CLOCK)), jobs = await dared('what the agent could not set waits on', wakeWith({ dir, env, tz, now }))
  // closed once: what the first day said of their clock is no word about a later one
  if (first || (await messagesOfAsk(sql, CLOCK_ASK).catch(() => [])).some(holds)) await dared('the question keeps its key', closeAsk(sql, env, { ask: CLOCK_ASK, text: of(lang).known(cityOf(tz, lang), hourAt(now, tz)) }, fetchImpl))
  await dared('the line of the move keeps its key', closeLines(sql, of(lang).known(cityOf(tz, lang), hourAt(now, tz))))
  return { words, jobs }
}
/** The lines of the planner's chat that asked about a move become what was done; the alarm in the bot stays as words, for Telegram edits no message that carried a list. */
async function closeLines(sql, text) {
  for (const m of await messagesOfAsk(sql, MOVED_ASK)) if (!m.metadata?.tg && holds(m)) await replaceParts(sql, m.id, [{ type: 'text', text }])
}
/**
 * They have said whose hour it is and it is kept (`clockChosen`), or they came back before they answered (`moveSeen`, `back`): the tail of every road — the home, a key of the list, their words. What waited is taken up, and the
 * chat where the question stood hears what stands now; the list of keys leaves with that line.
 * @param {At & { dir: string, was: string, first: boolean, asked: import('./clock-asked.mjs').Asked | null, stays?: boolean, back?: boolean, change?: ReturnType<typeof import('./clock-change.mjs').changeOf> | null, chat?: string | null }} q
 *   `asked` — the question that stood; `chat` — they said it here in words: told in any case @param {typeof fetch} [fetchImpl] @returns {Promise<{ words: number, jobs: number, said: { ok: boolean, text?: string, detail?: string } | null }>}
 */
export const settleClock = (q, fetchImpl = fetch) => inTurn(async () => {
  const { sql, env, lang, was, asked, stays = false, back = false, change = null, chat = null, now = new Date() } = q, took = await clockKnown({ ...q, now }, fetchImpl)
  // the alarm may have gone out while they pressed on the home: it stands in the chat's own records, not in the question
  const late = asked?.kind === 'moved' && !asked.chat ? (await messagesOfAsk(sql, MOVED_ASK).catch(() => [])).find((m) => m.metadata?.tg && m.metadata.at >= Date.parse(asked.at))?.metadata.tg.chat : null
  const to = asked?.chat ?? chat ?? (late ? String(late) : null)
  return { ...took, said: to ? await saySet({ sql, env, lang, chat: to, was, change, still: stays ? 'stays' : back ? 'back' : null, now }, fetchImpl) : null }
})
/** What the chat hears when the clock was set by their words: the list of keys leaves with it. `change` — they lived by another clock until now (`was`): what repeats goes with them, what keeps the former place is named (core step 1036-5). `still` — it did not change: they stay by it, or are back.
 *  @param {At & { chat: string, was?: string, change?: ReturnType<typeof import('./clock-change.mjs').changeOf> | null, still?: 'stays' | 'back' | null }} q */
export async function saySet({ sql, env, lang, chat, was, change = null, still = null, now = new Date() }, fetchImpl = fetch) {
  const { tz } = zoneHere(env), text = still ? stayedWords({ lang, tz, back: still === 'back', now: now.getTime() }) : `${of(lang).set(byOf(tz, lang), hourAt(now, tz))}${change && was ? changeWords(change, { lang, was, tz }) : ''}`, r = await sendKeys(env, { chat, text, keys: null }, fetchImpl)
  if (r.ok) await keepReply(sql, { files: [], chat, messageId: r.messageId, text, at: now.getTime() })
  return { ...r, text }
}
