// THE PLANNER'S OWN CHAT (core step 1011-11; Roma, 2026-12-24, Telegram 4252, 4270): the talk of planning lives in the app, behind the element's one chat door. 🔒 A DAY IS A MATTER (Roma, 4276, 4285): one chat for
// a day, about any plans; another day is another chat, never one endless feed. No head reads it: a thought gets the matter alone (`loop.mjs` inputOf). A message keeps
// its words and the question it asked; 🔒 ITS KEYS ARE NOT KEPT: the screen hangs the open question's own under it (`keysOf`), so nothing stands twice and an old key cannot be pressed.
// The bot gets one message with «Перейти к планировщику» when something is asked and nobody is in the app; opened — the button goes and a line says so.
// Core step 1011-14 (Roma, 2026-12-25, Telegram 4472): its words are the quick router's line about what they have just said, never the same ones; it goes at once, before anything is thought over, and leaves when
// nothing had to be asked.
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ensureChatTables, newMessageId, saveMessage } from '../chat/store.mjs'
import { dayWords } from '../day-words.mjs'
import { otherRungs } from '../matters/choice.mjs'
import { far } from '../projects/geo.mjs'
import { botOf, linkLang, personZone, sendWithButtons } from '../projects/telegram.mjs'
import { questionRow } from './hand.mjs'
import { wordsOf } from './questions.mjs'

/** The day of this moment on the person's own clock, and the chat of a day. */
export const dayAt = (now, zone) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
export const chatOfDay = (day) => `day-${day}`
export const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? ''))
/** The open screen looks every few seconds: whoever was seen so lately is in the app. */
const IN_APP_S = 20
/** One fact, or the several of one message, as the way in keeps them. */
const factsOf = (of) => [of].flat().filter(Boolean).join(' ')
const DOOR_OLD_S = 12 * 3600
const WORDS = {
  ru: { voice: '🗓 Планировщик', hello: 'Очень надеюсь, что помогу тебе с этим планом. Давай начнём планирование!', go: 'Перейти к планировщику', went: (n) => (n ? `✓ ${n} переходит к планировщику` : '✓ Разговор идёт у планировщика'), took: (n, l) => (n ? `${n} выбирает: ${l}` : `Выбрано: ${l}`), chat: 'Перейти в чат дела', day: 'План дня', change: 'Изменить', moved: (d) => `Вопрос остался без ответа и перешёл в чат: ${d}`, none: 'Здесь я планирую: скажи, что нужно сделать и когда.', later: 'Записал. Подумаю и вернусь с вопросом чуть позже.' },
  en: { voice: '🗓 Planner', hello: 'I hope to help you with this plan. Let us start planning!', go: 'Go to the planner', went: (n) => (n ? `✓ ${n} goes to the planner` : '✓ The talk goes on at the planner'), took: (n, l) => (n ? `${n} chooses: ${l}` : `Chosen: ${l}`), chat: 'Go to the chat of the matter', day: 'The plan of the day', change: 'Change', moved: (d) => `The question was not answered and went over to the chat of: ${d}`, none: 'Here I plan: tell me what is to be done and when.', later: 'Noted. I will think it over and come back with a question a little later.' },
}
export const deskWords = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

const fileOf = (env, name) => (env.SERVICE_DATA_DIR ? join(env.SERVICE_DATA_DIR, name) : null)
const read = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }
const write = (file, v) => { if (!file) return; const tmp = `${file}.${process.pid}`; writeFileSync(tmp, JSON.stringify(v)); renameSync(tmp, file) }
/** The screen is open this very minute: only the screen itself says so (`tg/api/plan`, `seen=1`), never whoever else reads that door (✗ 25 December, Roma, 4446: a reader of it left the bot without its button). */
export function seenNow(env, now = new Date()) { const f = fileOf(env, 'planner-seen'); if (!f) return; if (!existsSync(f)) { mkdirSync(env.SERVICE_DATA_DIR, { recursive: true }); writeFileSync(f, '') } utimesSync(f, now, now) }
export function inApp(env, now = new Date()) { const f = fileOf(env, 'planner-seen'); try { return f ? now.getTime() - statSync(f).mtimeMs < IN_APP_S * 1000 : false } catch { return false } }

const call = async (env, method, body, fetchImpl) => { const bot = botOf(env); if (!bot) return null; try { return await (await fetchImpl(`https://api.telegram.org/bot${bot.token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) })).json() } catch { return null } }
/** What they are called in Telegram, asked once; no answer — the lines go without a name. */
export async function nameOf(env, chat, fetchImpl = fetch) {
  const f = fileOf(env, 'planner-names.json'), all = (f && read(f)) ?? {}
  if (!f || !chat || typeof all[chat] === 'string') return all[chat] ?? ''
  const r = await call(env, 'getChat', { chat_id: String(chat) }, fetchImpl), name = String(r?.result?.first_name ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)
  if (r?.ok) write(f, { ...all, [chat]: name })
  return name
}

/** The one message of the bot that leads into the planner; one that still stands unopened is enough. `line` — the living invitation of the fact `of`, or of several said in one message. `fresh` — it was said in the bot this
 *  very moment: whoever writes there is not in the app, and the way in stands under their last words — the button of the invitation before goes (one live set of keys in a chat: Roma, 4319), its words stay.
 *  `into` — the message that stands there already becomes the way in: the core's word that it thinks turns into what was understood, `voice` — whose words they are (Roma, 4466, 4472). */
export async function openDoor(env, { chat, lang, line = null, of = null, fresh = false, into = null, voice = null, now = new Date() }, fetchImpl = fetch) {
  const f = fileOf(env, 'planner-door.json'), had = f ? read(f) : null, at = Math.floor(now.getTime() / 1000), w = deskWords(lang), facts = factsOf(of), text = String(line ?? '').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 1200), stands = had && String(had.chat) === String(chat) && at - had.at < DOOR_OLD_S
  if (fresh ? stands && facts && had.of === facts : inApp(env, now) || stands) return { ok: true, stands: true }
  const r = await sendWithButtons(env, { chat, text: text || w.hello, buttons: [{ label: w.go, href: `/${linkLang(env)}/tg/plan` }], voice: voice || w.voice, messageId: into }, fetchImpl)
  if (!r.ok) return r
  write(f, { chat: String(chat), msg: r.messageId, at, ...(text ? { text } : {}), ...(voice ? { voice } : {}), ...(facts ? { of: facts } : {}) })
  if (had?.msg && had.msg !== r.messageId) await call(env, 'editMessageReplyMarkup', { chat_id: had.chat, message_id: had.msg, reply_markup: { inline_keyboard: [] } }, fetchImpl)
  return r
}
/** Nothing had to be asked after all: the invitation of this fact leaves the chat, whoever has opened it meanwhile keeps it. `keep` — only its button goes: the message is the core's again. */
export async function closeDoor(env, { of, keep = false }, fetchImpl = fetch) {
  const f = fileOf(env, 'planner-door.json'), had = f ? read(f) : null, facts = factsOf(of)
  if (!had?.msg || !facts || had.of !== facts) return false
  write(f, null)
  if (keep) { await call(env, 'editMessageReplyMarkup', { chat_id: had.chat, message_id: had.msg, reply_markup: { inline_keyboard: [] } }, fetchImpl); return true }
  return Boolean((await call(env, 'deleteMessage', { chat_id: had.chat, message_id: had.msg }, fetchImpl))?.ok)
}
const OFFERS = 10
const OFFER_OLD_MS = 24 * 3600_000
const offersIn = (env, now) => { const f = fileOf(env, 'planner-offers.json'), all = f ? read(f) : null; return { f, all: Array.isArray(all) ? all.filter((o) => now.getTime() - o.at < OFFER_OLD_MS) : [] } }
/** An ordinary question with something to do behind it (core step 1011-14; Roma, 4476): the question and the answer they were given wait for the key «Запланировать» and stand nowhere else — no matter, no
 *  message, no memory (card 30b97cf1); a day, the last ten. → its id, the only thing the key carries. */
export function offerPlan(env, { text, title = '', answer = '' }, now = new Date()) {
  const { f, all } = offersIn(env, now), id = newMessageId(now.getTime()), cut = (v, n) => String(v ?? '').trim().slice(0, n)
  if (!f || !cut(text, 1)) return null
  mkdirSync(env.SERVICE_DATA_DIR, { recursive: true })
  write(f, [...all, { id, at: now.getTime(), text: cut(text, 2000), title: cut(title, 200), answer: cut(answer, 2000) }].slice(-OFFERS))
  return id
}
/** The key is pressed: it is given once and is gone from here. → { text, title, answer } | null */
export function takeOffer(env, id, now = new Date()) {
  const { f, all } = offersIn(env, now), o = all.find((x) => x.id === id) ?? null
  if (f && o) write(f, all.filter((x) => x !== o))
  return o
}
/** They came in: the button goes, the line stays. */
export async function cameIn(env, { chat, lang }, fetchImpl = fetch) {
  const f = fileOf(env, 'planner-door.json'), had = f ? read(f) : null, w = deskWords(lang)
  if (!had?.msg) return false
  write(f, null)
  const text = `<b>${String(had.voice ?? w.voice).replace(/[<>&]/g, '')}</b>\n${String(had.text ?? w.hello).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])}\n\n<i>${w.went((await nameOf(env, had.chat ?? chat, fetchImpl)).replace(/[<>&]/g, ''))}</i>`
  return Boolean((await call(env, 'editMessageText', { chat_id: had.chat, message_id: had.msg, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] } }, fetchImpl))?.ok)
}

/** One line of a day's chat: of `day`, else of the day it is said on. `id` — its own, so a line said twice is one. @param {any} m */
export const deskSay = (sql, { id, text, zone = personZone(process.env), day = null, mine = null, now = new Date(), rows = null, ...more }) => ensureChatTables(sql).then(() => saveMessage(sql, chatOfDay(day ?? dayAt(now, zone)), { id, role: mine === null ? 'assistant' : 'user', parts: [{ type: 'text', text: String(text).slice(0, 4000) }, ...(rows ? [{ type: 'data-buttons', data: { rows } }] : [])],
  metadata: { at: now.getTime(), via: mine === null ? 'node' : 'miniapp', author: mine === null ? 'node' : `person:${String(mine || 'telegram').replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 64)}`, ...more } }))
/** The messages of one question: where it was asked, and where a new day took it over. */
export const asksOf = async (sql, id) => ensureChatTables(sql).then(() => sql("SELECT id, chat_id FROM chat_messages WHERE id = ? OR id LIKE ? ORDER BY at, rowid", [`ask-${id}`, `ask-${id}-%`]))
/** The question that is open in this very chat, or null: a day's own talk is never answered by another day's words. */
export async function openIn(sql, chat) {
  // whether a matter is erased (1011-12) is answered by «да» alone, wherever it is said: other words here are never led to that matter
  for (const q of (await sql("SELECT q.*, n.title AS matter_title FROM tg_questions q JOIN tg_nodes n ON n.id = q.matter WHERE q.state = 'open' AND q.kind != 'erase' AND q.live = 1 AND q.shown > 0 ORDER BY q.shown DESC, q.rowid DESC", [])).map(questionRow)) if ((await asksOf(sql, q.id)).at(-1)?.chat_id === chat) return q
  return null
}
/** A question nobody answered goes over into the chat of the new day; the old one says so. → was one moved */
export async function carryOver(sql, { lang = 'ru', now = new Date(), zone }) {
  const today = dayAt(now, zone), w = deskWords(lang)
  let n = 0
  for (const q of (await sql("SELECT * FROM tg_questions WHERE state = 'open' AND live = 1 AND shown > 0", [])).map(questionRow)) {
    const last = (await asksOf(sql, q.id)).at(-1)
    if (!last || last.chat_id >= chatOfDay(today)) continue
    await deskSay(sql, { id: `ask-${q.id}-${today}`, text: textOf(q, lang), now, zone, ask: q.id, matter: q.matter })
    await deskSay(sql, { id: `moved-${q.id}-${today}`, text: w.moved(dayWords(today, last.chat_id.slice(4), lang)), now, zone, day: last.chat_id.slice(4), note: true })
    n += 1
  }
  return n > 0
}
/** The talk of this matter is in the planner's chat: it was said there, or something was asked there. ✗ 24 December, on the bench: «Позвони маме завтра в 12» needs no question, and its card went to the bot while the chat stayed silent. */
export const talkedHere = async (sql, matter) => (await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said')", [matter])).some((f) => { try { return Boolean(JSON.parse(f.data).desk) } catch { return false } }) || Boolean((await sql("SELECT id FROM tg_questions WHERE matter = ? AND live = 1 AND shown > 0 AND kind NOT IN ('card', 'news') LIMIT 1", [matter]))[0])

const TWO = new Set(['here'])
/** The keys of an open question as the screen draws them: `v` — what is sent back, `on` — chosen, `show` — it opens the place first, `to` — the model takes over. Pure. @returns {{ v: string, label: string, on?: true, show?: number, to?: string }[][]} */
export function keysOf(q, { lang = 'ru', model = 'sonnet' } = {}) {
  const w = wordsOf(lang), a = q.about ?? {}, picked = a.picked ?? [], n = picked.length, at = (v) => q.buttons.find(([x]) => x === v)?.[1], rows = []
  const pairs = (list) => { for (let i = 0; i < list.length; i += 2) rows.push(list.slice(i, i + 2)) }
  const pick = (id, label, more = {}) => { const on = picked.includes(id); return { v: `${on ? 'drop' : 'pick'}:${id}`, label: on ? `✅ ${label}` : label, ...(on ? { on: true } : {}), ...more } }
  if (q.kind === 'where' && a.anchors) {
    pairs([...(a.places ?? []).map((p, i) => pick(i, p.name, { show: i })), { v: 'own', label: w.own }])
    if (n) rows.push([{ v: 'next', label: w.onward(n) }])
    else rows.push([{ v: 'later', label: at('later') ?? w.undecided }])
  } else if (q.kind === 'guests') {
    pairs((a.people ?? []).map((p, i) => pick(i, p.name)))
    rows.push([n ? { v: 'next', label: w.onward(n) } : { v: 'later', label: at('later') ?? w.undecided }])
  } else if (q.kind === 'near') {
    for (const x of a.anchors ?? []) rows.push([pick(x.id, at(x.id) ?? x.id)])
    if (n) rows.push([{ v: 'next', label: w.onward(n) }])
  } else {
    const list = q.buttons.map(([v, label], i) => ({ v: v === 'words' ? null : v !== 'say' && (v === 'box' || ['here', 'spot'].includes(q.kind)) ? v : `b:${i}`, label })).filter((k) => k.v)
    if (TWO.has(q.kind) && !a.as) pairs(list)
    else if (['when', 'long'].includes(q.kind)) { pairs(list) } else for (const k of list) rows.push([k])
  }
  const order = ['haiku', 'sonnet', 'opus'], up = (m) => order.indexOf(m) > order.indexOf(model)
  rows.push(otherRungs({ model }).map((r) => ({ v: `model:${r.model}`, label: `${up(r.model) ? '⬆️' : '⬇️'} ${r.model[0].toUpperCase()}${r.model.slice(1)}`, to: r.model })))
  return rows.filter((r) => r.length)
}

/** What the screen of this day draws beside the talk: the open question with its keys, whether something is being thought over, whose plan it is. `model` — the one the field stands on; not said — the one of the last key, else the usual.
 *  @param {any} sql @param {{ lang?: string, model?: string | null, day: string }} q */
export async function stateOf(sql, { lang = 'ru', model: asked = null, day }) {
  // a key «Haiku» under a question is a choice of the field too: it stands there when the window is opened again
  const [last] = await sql("SELECT kind, data FROM tg_facts WHERE kind IN ('new', 'said', 'model') AND data LIKE '%\"desk\":{%\"model\":%' ORDER BY at DESC, rowid DESC LIMIT 1", []), d = last ? JSON.parse(last.data) : null, how = d && (last.kind === 'model' || d.again) ? d.desk : null, model = asked ?? how?.model ?? 'sonnet'
  const q = await openIn(sql, chatOfDay(day))
  const [busy] = await sql("SELECT kind FROM tg_facts WHERE state = 'new' AND deeds IS NULL AND kind IN ('new', 'said') AND data LIKE '%\"live\":true%' AND (held IS NULL OR held <= ?) LIMIT 1", [Math.floor(Date.now() / 1000)])
  // a question that waits for the answer to another one is no thought: its turn comes after that answer (✗ 25 Dec 2026, kub97: two plans of one message, «Думаю…» over the keys of the first)
  const [coming] = busy || q ? [] : await sql("SELECT id FROM tg_questions WHERE live = 1 AND shown = 0 AND state IN ('open', 'news') AND NOT EXISTS (SELECT 1 FROM tg_questions a WHERE a.live = 1 AND a.shown > 0 AND a.state = 'open' AND a.kind != 'erase') LIMIT 1", [])
  const a = q?.about ?? {}
  return { ...(how ? { how } : {}), thinking: Boolean(busy || coming), question: q ? { id: q.id, kind: q.kind, ...(a.as ? { as: a.as } : {}), matter: { id: q.matter, title: q.matter_title }, keys: keysOf(q, { lang, model }),
    ...(q.kind === 'where' && a.anchors ? { places: (a.places ?? []).map((p, i) => ({ i, name: p.name, address: p.address ?? null, lat: p.lat, lon: p.lon, m: p.m ?? null, why: p.why ?? [], own: Boolean(p.own), on: (a.picked ?? []).includes(i) })), anchors: a.anchors } : {}),
    ...(q.kind === 'guests' ? { people: (a.people ?? []).map((p) => ({ name: p.name, text: p.text, at: p.at })) } : {}) } : null }
}
/** The words of a question as they stand in the chat: under the shops and the people — each one's first reason. Pure. */
export function textOf(q, lang) {
  const w = wordsOf(lang), a = q.about ?? {}, pre = a.lost === 'thanks' ? w.allRight : a.lost ? w.lostYou : ''
  if (q.kind === 'where' && a.anchors) return pre + ((a.places ?? []).length ? [q.text, ...a.places.map((p, i) => `**${i + 1}. ${p.name}**\n${[p.address?.split(', ')[0], ...(p.why ?? []).map((x) => `${x.text.replace(/\.$/, '')}${x.from === 'map' && Number.isFinite(p.m) ? `, ${far(p.m, lang)}` : ''}`)].filter(Boolean).slice(0, 3).join('. ')}`)].join('\n') : (a.goes ? w.noPlaces : w.noShops)(a.title ?? q.text.replace(/^[^«]*«|»[^»]*$/g, '')))
  if (q.kind === 'guests' && !(a.people ?? []).length) return pre + w.nobody
  return pre + q.text
}

/** The model they chose in the planner's field for this matter: the last words that carry one. → { model, effort, by? } | null */
export async function chosenHow(sql, matter) {
  for (const f of await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said', 'model') ORDER BY at DESC, rowid DESC LIMIT 12", [matter])) { try { const how = JSON.parse(f.data).desk; if (how?.model) return how } catch { /* the one before */ } }
  return null
}
