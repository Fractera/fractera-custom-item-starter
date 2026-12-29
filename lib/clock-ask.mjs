// «WHAT TIME IS IT WHERE YOU ARE?», ASKED WHERE THE PERSON SPEAKS (core step 1036-4; Roma, 2026-12-29, Telegram 5894: «если пользователь ставит во Владивостоке напоминания завтра в 14:00 речь идёт именно о
// Владивостоке а что запишет сервер?»). An hour was named and nobody has confirmed whose clock it goes by. The question goes where they are: a line with a key in the planner's chat, a message with the same key in
// the bot; the key opens the home, where the clock stands. An element with no address of its own has no such screen: the clocks of the world stand as keys under the input line, a press comes as their own words.
// 🔒 The question is ONE: asked again under later words it leaves its older place, and once the clock is known it becomes a line of what was done, with no key (3524).
// 🔒 What waited is never lost: the engine's words are thought over anew (`freeFacts`); what the agent could not set (`npm run clock -- ask --for`) comes back to it with the person's own words, never with a day
// counted before: «tomorrow» of the machine may be another day than theirs.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deleteMessage, loadChat, messagesOfAsk, moveMessages } from './chat/store.mjs'
import { changeWords } from './clock-change.mjs'
import { zoneHere } from './clock.mjs'
import { wallAt } from './cron/moment.cjs'
import { catalogOf, newEntry } from './cron/pen.mjs'
import { chatOfDay, dayAt, deskSay } from './engine/desk.mjs'
import { editCalendar, freeFacts } from './engine/hand.mjs'
import { closeAsk, dropMessage, keepReply, linkLang, sendKeys, sendWithButtons, siteOf } from './projects/telegram.mjs'
import { byOf, cityOf, rowsAt } from './zones.mjs'

/** The question's id in the chats, and the reason for which the engine's words wait. */
export const CLOCK_ASK = 'personclock'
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
/** The clocks of the world as keys of a chat: the server's own first, then from west to east. «Владивосток · 23:24». Pure. @param {{ lang: string, tz: string, now: Date }} q */
export function clockKeys({ lang, tz, now }) {
  const rows = rowsAt(now.getTime(), lang, tz)
  return [...rows.filter((r) => r.mine), ...rows.filter((r) => !r.mine)].map((r) => `${r.label} · ${hourAt(now, r.tz)}`)
}

/** @typedef {{ sql: (text: string, params?: unknown[]) => Promise<Record<string, any>[]>, env: Record<string, string | undefined>, lang: string, now?: Date }} At */
let turn = Promise.resolve()
/**
 * Ask it. `chat` — whom, by their Telegram id; `desk` — they spoke in the planner's chat: its line stands there (`on` — a day ahead), and the bot is silent; `named` — an hour was named.
 * One at a time: several thoughts of one message come here in the same second.
 * @param {At & { chat?: string | null, desk?: { id: string, on?: string | null } | null, named?: boolean }} q @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ ok: boolean, text?: string, known?: true, stands?: true, detail?: string }>} `known` — there is nothing to ask; `stands` — asked a moment ago
 */
export function askClock(q, fetchImpl = fetch) {
  const mine = turn.then(() => ask(q, fetchImpl))
  turn = mine.then(() => undefined, () => undefined)
  return mine
}
async function ask({ sql, env, lang, chat = null, desk = null, named = false, now = new Date() }, fetchImpl) {
  const { tz, from } = zoneHere(env), w = of(lang), list = !desk && !siteOf(env), key = { label: w.go, href: `/${linkLang(env)}/tg` }
  if (from === 'person') return { ok: true, known: true }
  const text = askWords({ lang, tz, named, list, now }), before = await messagesOfAsk(sql, CLOCK_ASK)
  if (desk) await deskSay(sql, { id: `clock-${desk.id}`, zone: tz, day: desk.on ?? null, text, now, rows: [[key]], ask: CLOCK_ASK })
  else {
    const last = before.find((m) => String(m.metadata?.tg?.chat) === String(chat))
    if (last && now.getTime() - last.metadata.at < SOON_MS) return { ok: true, stands: true, text: last.parts[0].text }
    const sent = list ? await sendKeys(env, { chat, text, keys: clockKeys({ lang, tz, now }), hint: w.hint }, fetchImpl) : await sendWithButtons(env, { chat, text, buttons: [key] }, fetchImpl)
    if (!sent.ok) return { ok: false, detail: sent.detail }
    await keepReply(sql, { files: [], chat, messageId: sent.messageId, text, at: now.getTime(), rows: list ? [] : [[key]], ask: CLOCK_ASK })
  }
  for (const m of before) await leave(sql, env, m, fetchImpl)
  return { ok: true, text }
}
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
  const words = await freeFacts(sql, dir, CLOCK), jobs = await dared('what the agent could not set waits on', wakeWith({ dir, env, tz, now }))
  await dared('the question keeps its key', closeAsk(sql, env, { ask: CLOCK_ASK, text: of(lang).known(cityOf(tz, lang), hourAt(now, tz)) }, fetchImpl))
  return { words, jobs }
}
/** What the chat hears when the clock was set by their words: the list of keys leaves with it. `change` — they lived by another clock until now (`was`): what repeats goes with them, what keeps the former place is named (core step 1036-5).
 *  @param {At & { chat: string, was?: string, change?: ReturnType<typeof import('./clock-change.mjs').changeOf> | null }} q */
export async function saySet({ sql, env, lang, chat, was, change = null, now = new Date() }, fetchImpl = fetch) {
  const { tz } = zoneHere(env), text = `${of(lang).set(byOf(tz, lang), hourAt(now, tz))}${change && was ? changeWords(change, { lang, was, tz }) : ''}`, r = await sendKeys(env, { chat, text, keys: null }, fetchImpl)
  if (r.ok) await keepReply(sql, { files: [], chat, messageId: r.messageId, text, at: now.getTime() })
  return { ...r, text }
}
