// THE AGENT'S ANSWER WITH BUTTONS INTO THE MINI APP (node step 912-4; Roma, Telegram 3630: «достаточно в чате сказать что-то и чат
// предложит одну или несколько кнопок для того чтобы сразу же перейти на соответствующую вкладку мини Telegram приложения»). The agent's
// own `reply` tool sends text only, so `npm run projects -- reply` sends its words through this element's OWN bot with an inline
// `web_app` button per file, folder or item — Bot API `sendMessage` with `reply_markup.inline_keyboard`; a `web_app` button is
// «available only in private chats between a user and the bot» (core.telegram.org/bots/api, InlineKeyboardButton, read 2026-12-04) and
// opens the Mini App at an HTTPS address, its launch signed by this bot — the Mini App's own `/api/tg/open` trades it for a ticket.
// The same files the server reads (`lib/cron/telegram.ts`, `lib/own-site.ts`), read here for a script Next does not start:
// `SERVICE_DATA_DIR/channel/telegram/` — `.env` with the bot's token, `access.json` with the ids it admitted; the site — the node's
// `domain.json` of this element or its subdomain in the node's zone. 🔒 The token never leaves for anywhere but api.telegram.org and is
// never printed; a message goes only to an id the bot admitted.
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { ensureChatTables, KEYS_MAX, messagesOfAsk, replaceParts, saveMessage } from '../chat/store.mjs'
import { zoneHere } from '../clock.mjs'
import { cardForm } from './feed-card.mjs'

const TEXT_MAX = 4000
const LABEL_MAX = 60
export const BUTTONS_MAX = 3

/** 968-B4-7 (Roma 1209's screenshots — a Russian person in an English Mini App: every link took the FIRST language this element
 *  speaks): the language of the links this element sends — the one asked (`--lang`); else its person's, from their bot's
 *  `person.json` the node writes ({ lang }), when this element speaks it; else the first it speaks, as before. */
export function linkLang(env, asked = null) {
  if (asked) return asked
  const speaks = String(env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? 'en').split(',').map((l) => l.trim()).filter(Boolean), theirs = personSpeaks(env)
  return (theirs && speaks.includes(theirs) ? theirs : speaks[0]) || 'en'
}
/** The language of the WORDS said to the person in their chat — their own, whatever languages the pages of this element speak; null — no person yet (core step 1036-4). */
export function personSpeaks(env) {
  try { const { lang } = JSON.parse(readFileSync(join(env.SERVICE_DATA_DIR ?? '', 'channel', 'telegram', 'person.json'), 'utf8')); return typeof lang === 'string' && lang ? lang.toLowerCase().slice(0, 2) : null } catch { return null }
}

const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }

/** Core step 1009: the zone the hours said to the person stand by — the one they confirmed; nobody has yet — what this process counts by (`lib/clock.mjs`). */
export const personZone = (env) => zoneHere(env).tz
const channelDir = (env) => { const d = String(env.SERVICE_DATA_DIR ?? '').trim(); return d ? join(d, 'channel', 'telegram') : null }

/** The bot's token and the ids it admitted, or null — no bot connected. Never printed. */
export function botOf(env) {
  const dir = channelDir(env)
  if (!dir) return null
  let token = ''
  try { token = (readFileSync(join(dir, '.env'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('TELEGRAM_BOT_TOKEN=')) ?? '').slice('TELEGRAM_BOT_TOKEN='.length).trim() } catch { /* no bot */ }
  if (!token) return null
  const allowFrom = readJson(join(dir, 'access.json'))?.allowFrom
  return { token, allowed: Array.isArray(allowFrom) ? allowFrom.map(String) : [] }
}

/** This element's public HTTPS site — its own domain, else its subdomain in the node's zone (the rule of `lib/own-site.ts`); null. */
export function siteOf(env) {
  const dir = String(env.SERVICE_DATA_DIR ?? '').trim()
  if (!dir) return null
  const own = readJson(join(dir, 'domain.json'))?.url
  if (typeof own === 'string' && /^https:\/\/[a-z0-9.-]+$/.test(own)) return own
  const nodeDomain = String(env.NODE_DOMAIN_FILE ?? '').trim()
  const zone = nodeDomain ? readJson(nodeDomain)?.zone : null
  if (typeof zone !== 'string' || !/^[a-z0-9.-]+$/.test(zone)) return null
  const renamed = readJson(join(dir, 'address.json'))?.address
  const address = typeof renamed === 'string' ? renamed : basename(dir.replace(/[\\/]+$/, ''))
  return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(address) ? `https://${address}.${zone}` : null
}

const clip = (s, n) => { const t = String(s ?? '').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The rows of a message's keyboard — the ONE grouping the bot sends and the chat store keeps (core step 993-11-1: the two can never
 *  disagree). Pure — the test reads it.
 *  core step 993-6 (Roma 3399): buttons that name a row (`row: 2`) — the first row holds the others side by side, the second the named
 *  ones; without a row each button stands on its own row, at most `max`. core step 993-9 (Roma 3426): any number of named rows, in the
 *  order of their numbers (no row = 1), each row at most `max`.
 *  @param {{ label: string, href: string, row?: number }[]} buttons @returns {{ label: string, href: string }[][]} */
export function rowsOf(buttons, max = BUTTONS_MAX) {
  const key = (b) => ({ label: clip(b.label, LABEL_MAX), href: b.href })
  return buttons.some((b) => b.row)
    ? [...new Set(buttons.map((b) => b.row ?? 1))].sort((a, b) => a - b).map((n) => buttons.filter((b) => (b.row ?? 1) === n).slice(0, max).map(key))
    : buttons.slice(0, max).map((b) => [key(b)])
}

/** The Bot API body: the words and one `web_app` button per target, one per row — at most `max` (the agent's answer 3; the nudges of one
 *  minute more, 914). Pure — the test reads it.
 *  `html` — words that were made by this element's code in Telegram's own HTML, with a quote or a bold line of theirs (core step 1015, the digest of the mail); never a stranger's text.
 *  @param {{ chat: string, text: string, site: string, buttons: { label: string, href: string }[], max?: number, voice?: string | null, html?: string | null }} m */
export function messageWithButtons({ chat, text, site, buttons, max = BUTTONS_MAX, voice = null, html = null }) {
  // core step 993-5-7 (Roma 3357, 3362): who speaks — a bold first line, the words escaped for Telegram's HTML
  const who = voice ? clip(voice, 120) : ''
  return {
    chat_id: chat,
    ...(html ? { text: html, parse_mode: 'HTML' } : who ? { text: `<b>${esc(who)}</b>\n${esc(clip(text, TEXT_MAX - who.length - 16))}`, parse_mode: 'HTML' } : { text: clip(text, TEXT_MAX) }),
    reply_markup: { inline_keyboard: rowsOf(buttons, max).map((r) => r.map((b) => ({ text: b.label, web_app: { url: `${site}${b.href}` } }))) },
  }
}

/** core step 993-11-1 (Roma 3499, the mock 3564–3567): the keyboard as the chat a message is kept in shows it — the rows the bot sent
 *  (`rowsOf` for a message, `cardRowsOf` for a card), less the key into this very chat («💬 В Проекты» inside Projects is where the
 *  person already is) and any key that is not an own path. Pure — the test reads it.
 *  @param {{ label: string, href: string }[][]} rows @param {string} into — the chat id (a file's) or `general` */
export function keptRows(rows, into) {
  const self = (href) => into !== 'general' && href.includes('/tg/projects/') && href.endsWith(`/${into}`)
  const fit = (b) => b && /^\/(?!\/)\S*$/.test(String(b.href ?? '')) && String(b.href).length <= 512 && String(b.label ?? '').trim() && !self(b.href)
  return (Array.isArray(rows) ? rows : [])
    .map((r) => (Array.isArray(r) ? r : []).filter(fit).slice(0, KEYS_MAX).map((b) => ({ label: clip(b.label, LABEL_MAX), href: b.href })))
    .filter((r) => r.length).slice(0, KEYS_MAX)
}

/** A kept answer's parts — its words, the card of its work (993-11-3) and its keyboard (993-11-1); the same shape when a card moves in
 *  place (`replaceParts`). Pure. @param {{ text: string, rows?: { label: string, href: string }[][], into: string, card?: object | null }} m */
export function partsOf({ text, rows = [], into, card = null }) {
  const keys = keptRows(rows, into)
  return [{ type: 'text', text }, ...(card ? [{ type: 'data-card', data: card }] : []), ...(keys.length ? [{ type: 'data-buttons', data: { rows: keys } }] : [])]
}

/** Send it: { ok, detail }. Refused before the network — no bot, an id the bot never admitted, no HTTPS site, no button.
 *  @param {Record<string, string | undefined>} env @param {{ chat: string, text: string, buttons: { label: string, href: string }[], max?: number }} m
 *  @param {typeof fetch} [fetchImpl] */
/**
 * 968-A4: an answer sent with buttons is talk, kept in this element's chat store (lib/chat/store.mjs, the only door) — in the chat of
 * the one file it opens, else `general`; a Telegram message is kept once. `{ chat, stored }`, or `{ error }`: the answer was sent anyway.
 * The node's hook reads «chat <id>» from the command's line and files the person's words of the turn beside it.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ files: string[], chat: string, messageId?: number, text: string, at?: number, run?: { model?: string, effort?: string }, gist?: string | null, card?: boolean,
 *   rows?: { label: string, href: string }[][], ask?: string | null, chatCard?: object | null }} answer
 *   run — 971-1: the model and effort of the session that answers (`runModelOf`), kept beside the words
 *   gist — 971-2: the one paragraph the card showed, kept beside the full answer
 *   card — 971-4: the message is the matter's card (a photo) — its drawn cover is shown by editing it (`lastCard`)
 */
export async function keepReply(sql, { files, chat, messageId, text, at = Date.now(), run = {}, gist = null, card = false, rows = [], ask = null, chatCard = null }) {
  const into = files.length === 1 ? files[0] : 'general'
  try {
    await ensureChatTables(sql)
    const tg = Number.isSafeInteger(messageId) && /^-?\d{1,20}$/.test(String(chat)) ? { tg: { chat: Number(chat), msg: messageId } } : {}
    // 993-11-1: the keyboard the message carried, kept beside its words — the matter's chat in Projects draws it under the bubble
    const parts = partsOf({ text, rows, into, card: chatCard })
    // 993-15: a message that asks the person a question carries the question's id — its answer rewrites this message (`closeAsk`)
    const asks = typeof ask === 'string' && /^[a-z0-9]{8,40}$/.test(ask) ? { ask } : {}
    const saved = await saveMessage(sql, into, { role: 'assistant', parts, metadata: { via: 'telegram', author: 'agent', at, ...tg, ...run, ...(gist ? { gist } : {}), ...(card ? { card: true } : {}), ...asks } })
    return { chat: into, stored: saved.stored }
  } catch (e) {
    return { error: String(e?.message ?? e) }
  }
}

/** `messageId` — a message of this bot that stands in the chat already gets these words and buttons instead of its own (core step 1011-14): nothing new is sent. `bare` — words of this element's code with no key (core step 1015, «Проверяю…»). */
export async function sendWithButtons(env, { chat, text, buttons, max, voice = null, messageId = null, html = null, bare = false }, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot) return { ok: false, detail: 'this element has no bot connected yet (its «Telegram bot» page in the node)' }
  if (!/^\d{1,20}$/.test(String(chat)) || !bot.allowed.includes(String(chat))) return { ok: false, detail: `chat ${String(chat).slice(0, 24)} is not one this bot admitted` }
  const site = siteOf(env)
  if (!site) return { ok: false, detail: 'this element has no public HTTPS address yet — a web_app button needs one' }
  if (!buttons.length && !bare) return { ok: false, detail: 'no button: name a matter, a folder or an item with --open' }
  if (!String(text ?? '').trim()) return { ok: false, detail: 'no words: the message is your answer, never a bare button' }
  try {
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/${messageId ? 'editMessageText' : 'sendMessage'}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...messageWithButtons({ chat: String(chat), text, site, buttons, max, voice, html }), ...(messageId ? { message_id: messageId } : {}) }),
      signal: AbortSignal.timeout(15_000),
    })
    const j = await r.json().catch(() => ({}))
    return j.ok ? { ok: true, messageId: messageId ?? j.result?.message_id, detail: `message ${messageId ?? j.result?.message_id ?? '?'}` } : { ok: false, detail: `telegram: ${String(j.description ?? r.status).slice(0, 200)}` }
  } catch (e) {
    return { ok: false, detail: `telegram: ${String(e?.message ?? e).slice(0, 200)}` }
  }
}

/** 971-2: the matter's card — `sendPhoto` with the caption above the photo and one row of buttons (`feed-card.mjs`). The same refusals
 *  before the network as `sendWithButtons`. → { ok, messageId, detail }
 *  @param {Record<string, string | undefined>} env @param {{ chat: string, photo: Buffer, caption: string, buttons: { label: string, href: string }[] }} m
 *  @param {typeof fetch} [fetchImpl] */
export async function sendCard(env, { chat, photo, caption, buttons, above = true }, fetchImpl = fetch) {
  return cardCall(env, 'sendPhoto', { chat, buttons }, (site) => cardForm({ chat, photo, caption, site, buttons, above }), fetchImpl)
}

/** Core step 1016: another photo in the place of this one, with no words and no keys — the card the person dealt with becomes its own thin card, where it stands, whatever its age (Bot API, `editMessageMedia`).
 *  @param {Record<string, string | undefined>} env @param {{ chat: string | number, messageId: number, photo: Buffer }} m @param {typeof fetch} [fetchImpl] @returns {Promise<{ how: 'small' | 'missing' | 'refused' | null, detail: string }>} */
export async function thinCard(env, { chat, messageId, photo }, fetchImpl = fetch) {
  const f = new FormData()
  f.set('chat_id', String(chat)); f.set('message_id', String(messageId))
  f.set('media', JSON.stringify({ type: 'photo', media: 'attach://card' })); f.set('card', new Blob([photo], { type: 'image/png' }), 'card.png')
  f.set('reply_markup', JSON.stringify({ inline_keyboard: [] }))
  return smallWay(env, chat, (bot) => botCall(bot, 'editMessageMedia', f, fetchImpl))
}
/** The same for a question of plain words: two lines in its place. */
export const thinWords = (env, { chat, messageId, title, line }, fetchImpl = fetch) => smallWay(env, chat, (bot) => botCall(bot, 'editMessageText',
  { chat_id: String(chat), message_id: messageId, text: `<b>${esc(title)}</b>\n${esc(line)}`, parse_mode: 'HTML', reply_markup: { inline_keyboard: [] } }, fetchImpl))
/** What became of it: it is small · it is not there any more · Telegram does not let it be changed · null — nobody answered, it is asked again. */
async function smallWay(env, chat, call) {
  const bot = botOf(env)
  if (!bot || !bot.allowed.includes(String(chat))) return { how: 'refused', detail: 'not a chat this bot admitted' }
  const r = await call(bot)
  if (r.ok || /not modified/i.test(r.detail)) return { how: 'small', detail: r.detail }
  return { how: /not found|MESSAGE_ID_INVALID/i.test(r.detail) ? 'missing' : /^Bad Request/i.test(r.detail) ? 'refused' : null, detail: r.detail }
}

/** 971-4: the same card with a new photo (its drawn cover) — `editMessageMedia`; the caption is sent again or Telegram drops it.
 *  @param {Record<string, string | undefined>} env @param {{ chat: string, messageId: number, photo: Buffer, caption: string, buttons: { label: string, href: string }[] }} m
 *  @param {typeof fetch} [fetchImpl] */
export async function editCard(env, { chat, messageId, photo, caption, buttons }, fetchImpl = fetch) {
  return cardCall(env, 'editMessageMedia', { chat, buttons }, (site) => {
    const f = cardForm({ chat, photo, caption, site, buttons })
    const media = { type: 'photo', media: 'attach://card', caption, parse_mode: 'HTML', show_caption_above_media: true }
    const out = new FormData()
    out.set('chat_id', String(chat))
    out.set('message_id', String(messageId))
    out.set('media', JSON.stringify(media))
    out.set('card', f.get('photo'), 'card.png')
    out.set('reply_markup', f.get('reply_markup'))
    return out
  }, fetchImpl)
}

/** One plain call of the Bot API with this element's own bot → { ok, detail }. */
async function botCall(bot, method, body, fetchImpl) {
  try {
    const form = body instanceof FormData
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/${method}`, { method: 'POST', ...(form ? {} : { headers: { 'content-type': 'application/json' } }), body: form ? body : JSON.stringify(body), signal: AbortSignal.timeout(form ? 30_000 : 15_000) })
    const j = await r.json().catch(() => ({}))
    return j.ok ? { ok: true, detail: method, ...(j.result?.message_id ? { messageId: j.result.message_id } : {}) } : { ok: false, detail: String(j.description ?? r.status).slice(0, 200) }
  } catch (e) {
    return { ok: false, detail: String(e?.message ?? e).slice(0, 200) }
  }
}

/** Core step 1036-4: words with a list of keys under the input line, one in a row (`ReplyKeyboardMarkup`): a press comes as the person's own words, and no address of this element is needed. `keys: null` — words alone,
 *  and a list that stands there leaves. A key with a `style` is coloured (`primary` — blue, Bot API, KeyboardButton). → { ok, messageId, detail }
 *  @param {Record<string, string | undefined>} env @param {{ chat: string | number, text: string, keys: (string | { text: string, style: string })[] | null, hint?: string }} m @param {typeof fetch} [fetchImpl] */
export async function sendKeys(env, { chat, text, keys, hint = '' }, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot) return { ok: false, detail: 'this element has no bot connected yet (its «Telegram bot» page in the node)' }
  if (!/^\d{1,20}$/.test(String(chat)) || !bot.allowed.includes(String(chat))) return { ok: false, detail: `chat ${String(chat).slice(0, 24)} is not one this bot admitted` }
  const reply_markup = keys?.length ? { keyboard: keys.map((k) => [typeof k === 'string' ? { text: clip(k, LABEL_MAX) } : { text: clip(k.text, LABEL_MAX), style: k.style }]), resize_keyboard: true, one_time_keyboard: true, ...(hint ? { input_field_placeholder: clip(hint, 64) } : {}) } : { remove_keyboard: true }
  return botCall(bot, 'sendMessage', { chat_id: String(chat), text: clip(text, TEXT_MAX), reply_markup }, fetchImpl)
}
/** A message of this bot leaves the chat; Telegram lets it go no more (48 hours) — its keys alone do. → is it gone */
export async function dropMessage(env, { chat, messageId }, fetchImpl = fetch) {
  const bot = botOf(env), to = { chat_id: String(chat), message_id: messageId }
  if (!bot || !bot.allowed.includes(String(chat))) return false
  if ((await botCall(bot, 'deleteMessage', to, fetchImpl)).ok) return true
  await botCall(bot, 'editMessageReplyMarkup', { ...to, reply_markup: { inline_keyboard: [] } }, fetchImpl)
  return false
}

/** core step 993-15 (Roma, 2026-12-21, Telegram 3524: «в случае если пользователь завершил интерактивное действие текст сообщать кнопки
 *  удалять»): a question the person answered — each of its own messages, in Telegram and in the chat store alike, becomes the words of
 *  the outcome with no buttons; the answer above it is untouched. Telegram edits a bot's message at any age (only deleting has 48 hours).
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql @param {Record<string, string | undefined>} env
 *  @param {{ ask: string, text: string }} q @param {typeof fetch} [fetchImpl]
 *  @returns {Promise<{ messages: number, edited: number, kept: number, detail: string }>} */
export async function closeAsk(sql, env, { ask, text }, fetchImpl = fetch) {
  const list = await messagesOfAsk(sql, ask)
  const bot = botOf(env)
  const words = clip(text, TEXT_MAX)
  let edited = 0
  let kept = 0
  const fails = []
  for (const m of list) {
    const tg = m.metadata?.tg
    if (bot && tg && bot.allowed.includes(String(tg.chat))) {
      const r = await botCall(bot, 'editMessageText', { chat_id: String(tg.chat), message_id: tg.msg, text: words, reply_markup: { inline_keyboard: [] } }, fetchImpl)
      if (r.ok || /not modified/i.test(r.detail)) edited += 1
      else fails.push(r.detail)
    }
    if (await replaceParts(sql, m.id, [{ type: 'text', text: words }])) kept += 1
  }
  return { messages: list.length, edited, kept, detail: fails.join('; ').slice(0, 200) }
}

const FOLDED = { ru: '⤵️ <i>Новая карточка этого дела — ниже</i>', en: '⤵️ <i>The new card of this matter is below</i>' }
/** 972-7: an old card leaves the chat — `deleteMessage`; Telegram lets a bot delete its message only within 48 hours of its sending, so
 *  an older one is folded: its buttons go and its words say the new card is below — core step 1016: with `thin`, the picture that says so, the big photo gives way to it.
 *  `how: null` — nothing happened (the network, a bot the person stopped): the next card tries again.
 *  @param {Record<string, string | undefined>} env @param {{ chat: string | number, messageId: number, lang?: string, thin?: () => Promise<Buffer> }} m
 *  @param {typeof fetch} [fetchImpl] @returns {Promise<{ how: 'deleted' | 'folded' | 'missing' | null, detail: string }>} */
export async function removeCard(env, { chat, messageId, lang = 'en', thin }, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot || !bot.allowed.includes(String(chat))) return { how: null, detail: 'not a chat this bot admitted' }
  const to = { chat_id: String(chat), message_id: messageId }
  const gone = await botCall(bot, 'deleteMessage', to, fetchImpl)
  if (gone.ok) return { how: 'deleted', detail: gone.detail }
  if (/not found|MESSAGE_ID_INVALID/i.test(gone.detail)) return { how: 'missing', detail: gone.detail }
  if (!/can't be deleted/i.test(gone.detail)) return { how: null, detail: gone.detail }
  const photo = thin ? await thin().catch(() => null) : null
  if (photo && (await thinCard(env, { chat, messageId, photo }, fetchImpl)).how === 'small') return { how: 'folded', detail: gone.detail }
  const fold = await botCall(bot, 'editMessageCaption', { ...to, caption: FOLDED[lang] ?? FOLDED.en, parse_mode: 'HTML', show_caption_above_media: true }, fetchImpl)
  return fold.ok || /not modified/i.test(fold.detail) ? { how: 'folded', detail: gone.detail } : { how: null, detail: fold.detail }
}

async function cardCall(env, method, { chat, buttons }, form, fetchImpl) {
  const bot = botOf(env)
  if (!bot) return { ok: false, detail: 'this element has no bot connected yet (its «Telegram bot» page in the node)' }
  if (!/^\d{1,20}$/.test(String(chat)) || !bot.allowed.includes(String(chat))) return { ok: false, detail: `chat ${String(chat).slice(0, 24)} is not one this bot admitted` }
  const site = siteOf(env)
  if (!site) return { ok: false, detail: 'this element has no public HTTPS address yet — a web_app button needs one' }
  if (!buttons.length) return { ok: false, detail: 'no button' }
  try {
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/${method}`, { method: 'POST', body: form(site), signal: AbortSignal.timeout(30_000) })
    const j = await r.json().catch(() => ({}))
    const id = j.result?.message_id
    return j.ok ? { ok: true, messageId: id, detail: `card ${id ?? '?'}` } : { ok: false, detail: `telegram: ${String(j.description ?? r.status).slice(0, 200)}` }
  } catch (e) {
    return { ok: false, detail: `telegram: ${String(e?.message ?? e).slice(0, 200)}` }
  }
}

/** 917 (Roma, Telegram 4030: «показывать выбор карт которые могут существовать на устройстве»): a step's place into the person's chat as
 *  Telegram's own place — `sendVenue` with its name (Bot API: title and address are required), a bare `sendLocation` without one; Telegram's
 *  client opens it in its own map. Pure — the test reads it. @param {{ chat: string, name?: string | null, lat: number, lon: number }} p */
export function placeMessage({ chat, name, lat, lon }) {
  const title = String(name ?? '').trim().slice(0, 120)
  return title
    ? { method: 'sendVenue', body: { chat_id: chat, latitude: lat, longitude: lon, title, address: title } }
    : { method: 'sendLocation', body: { chat_id: chat, latitude: lat, longitude: lon } }
}

/** Send a place through this element's own bot to an id it admitted: { ok, detail }. */
export async function sendPlace(env, p, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot) return { ok: false, detail: 'this element has no bot connected yet' }
  if (!/^\d{1,20}$/.test(String(p.chat)) || !bot.allowed.includes(String(p.chat))) return { ok: false, detail: 'not a chat this bot admitted' }
  if (!Number.isFinite(Number(p.lat)) || !Number.isFinite(Number(p.lon))) return { ok: false, detail: 'the step has no point on the map' }
  const m = placeMessage({ chat: String(p.chat), name: p.name, lat: Number(p.lat), lon: Number(p.lon) })
  try {
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/${m.method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m.body), signal: AbortSignal.timeout(15_000),
    })
    const j = await r.json().catch(() => ({}))
    return j.ok ? { ok: true, detail: `${m.method} ${j.result?.message_id ?? '?'}` } : { ok: false, detail: `telegram: ${String(j.description ?? r.status).slice(0, 200)}` }
  } catch (e) {
    return { ok: false, detail: `telegram: ${String(e?.message ?? e).slice(0, 200)}` }
  }
}
