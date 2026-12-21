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
import { ensureChatTables, saveMessage } from '../chat/store.mjs'
import { cardForm } from './feed-card.mjs'

const TEXT_MAX = 4000
const LABEL_MAX = 60
export const BUTTONS_MAX = 3

/** 968-B4-7 (Roma 1209's screenshots — a Russian person in an English Mini App: every link took the FIRST language this element
 *  speaks): the language of the links this element sends — the one asked (`--lang`); else its person's, from their bot's
 *  `person.json` the node writes ({ lang }), when this element speaks it; else the first it speaks, as before. */
export function linkLang(env, asked = null) {
  if (asked) return asked
  const speaks = String(env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? 'en').split(',').map((l) => l.trim()).filter(Boolean)
  let theirs = null
  try { theirs = JSON.parse(readFileSync(join(env.SERVICE_DATA_DIR ?? '', 'channel', 'telegram', 'person.json'), 'utf8')).lang } catch { /* no person yet */ }
  const short = typeof theirs === 'string' ? theirs.toLowerCase().slice(0, 2) : null
  return (short && speaks.includes(short) ? short : speaks[0]) || 'en'
}

const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return null } }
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

/** The Bot API body: the words and one `web_app` button per target, one per row — at most `max` (the agent's answer 3; the nudges of one
 *  minute more, 914). Pure — the test reads it.
 *  @param {{ chat: string, text: string, site: string, buttons: { label: string, href: string }[], max?: number }} m */
export function messageWithButtons({ chat, text, site, buttons, max = BUTTONS_MAX, voice = null }) {
  const clip = (s, n) => { const t = String(s ?? '').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
  // core step 993-5-7 (Roma 3357, 3362): who speaks — a bold first line, the words escaped for Telegram's HTML
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const who = voice ? clip(voice, 120) : ''
  return {
    chat_id: chat,
    ...(who ? { text: `<b>${esc(who)}</b>\n${esc(clip(text, TEXT_MAX - who.length - 16))}`, parse_mode: 'HTML' } : { text: clip(text, TEXT_MAX) }),
    // core step 993-6 (Roma 3399): buttons that name a row (`row: 2`) — the first row holds the others side by side, the second the named ones;
    // without a row each button stands on its own row, as before
    // core step 993-9 (Roma 3426): any number of named rows, in the order of their numbers (no row = 1) — the place question's answers
    // stand first, right under the question (rows −3…−1), the feed's rows after them
    reply_markup: { inline_keyboard: buttons.some((b) => b.row)
      ? [...new Set(buttons.map((b) => b.row ?? 1))].sort((a, b) => a - b).map((n) => buttons.filter((b) => (b.row ?? 1) === n)).map((r) => r.slice(0, max).map((b) => ({ text: clip(b.label, LABEL_MAX), web_app: { url: `${site}${b.href}` } })))
      : buttons.slice(0, max).map((b) => [{ text: clip(b.label, LABEL_MAX), web_app: { url: `${site}${b.href}` } }]) },
  }
}

/** Send it: { ok, detail }. Refused before the network — no bot, an id the bot never admitted, no HTTPS site, no button.
 *  @param {Record<string, string | undefined>} env @param {{ chat: string, text: string, buttons: { label: string, href: string }[], max?: number }} m
 *  @param {typeof fetch} [fetchImpl] */
/**
 * 968-A4: an answer sent with buttons is talk, kept in this element's chat store (lib/chat/store.mjs, the only door) — in the chat of
 * the one file it opens, else `general`; a Telegram message is kept once. `{ chat, stored }`, or `{ error }`: the answer was sent anyway.
 * The node's hook reads «chat <id>» from the command's line and files the person's words of the turn beside it.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ files: string[], chat: string, messageId?: number, text: string, at?: number, run?: { model?: string, effort?: string } }} answer
 *   run — 971-1: the model and effort of the session that answers (`runModelOf`), kept beside the words
 *   gist — 971-2: the one paragraph the card showed, kept beside the full answer
 *   card — 971-4: the message is the matter's card (a photo) — its drawn cover is shown by editing it (`lastCard`)
 */
export async function keepReply(sql, { files, chat, messageId, text, at = Date.now(), run = {}, gist = null, card = false }) {
  const into = files.length === 1 ? files[0] : 'general'
  try {
    await ensureChatTables(sql)
    const tg = Number.isSafeInteger(messageId) && /^-?\d{1,20}$/.test(String(chat)) ? { tg: { chat: Number(chat), msg: messageId } } : {}
    const saved = await saveMessage(sql, into, { role: 'assistant', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author: 'agent', at, ...tg, ...run, ...(gist ? { gist } : {}), ...(card ? { card: true } : {}) } })
    return { chat: into, stored: saved.stored }
  } catch (e) {
    return { error: String(e?.message ?? e) }
  }
}

export async function sendWithButtons(env, { chat, text, buttons, max, voice = null }, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot) return { ok: false, detail: 'this element has no bot connected yet (its «Telegram bot» page in the node)' }
  if (!/^\d{1,20}$/.test(String(chat)) || !bot.allowed.includes(String(chat))) return { ok: false, detail: `chat ${String(chat).slice(0, 24)} is not one this bot admitted` }
  const site = siteOf(env)
  if (!site) return { ok: false, detail: 'this element has no public HTTPS address yet — a web_app button needs one' }
  if (!buttons.length) return { ok: false, detail: 'no button: name a file, a folder or an item with --open' }
  if (!String(text ?? '').trim()) return { ok: false, detail: 'no words: the message is your answer, never a bare button' }
  try {
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(messageWithButtons({ chat: String(chat), text, site, buttons, max, voice })),
      signal: AbortSignal.timeout(15_000),
    })
    const j = await r.json().catch(() => ({}))
    return j.ok ? { ok: true, messageId: j.result?.message_id, detail: `message ${j.result?.message_id ?? '?'}` } : { ok: false, detail: `telegram: ${String(j.description ?? r.status).slice(0, 200)}` }
  } catch (e) {
    return { ok: false, detail: `telegram: ${String(e?.message ?? e).slice(0, 200)}` }
  }
}

/** 971-2: the matter's card — `sendPhoto` with the caption above the photo and one row of buttons (`feed-card.mjs`). The same refusals
 *  before the network as `sendWithButtons`. → { ok, messageId, detail }
 *  @param {Record<string, string | undefined>} env @param {{ chat: string, photo: Buffer, caption: string, buttons: { label: string, href: string }[] }} m
 *  @param {typeof fetch} [fetchImpl] */
export async function sendCard(env, { chat, photo, caption, buttons }, fetchImpl = fetch) {
  return cardCall(env, 'sendPhoto', { chat, buttons }, (site) => cardForm({ chat, photo, caption, site, buttons }), fetchImpl)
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
    const r = await fetchImpl(`https://api.telegram.org/bot${bot.token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) })
    const j = await r.json().catch(() => ({}))
    return j.ok ? { ok: true, detail: method } : { ok: false, detail: String(j.description ?? r.status).slice(0, 200) }
  } catch (e) {
    return { ok: false, detail: String(e?.message ?? e).slice(0, 200) }
  }
}

const FOLDED = { ru: '⤵️ <i>Новая карточка этого дела — ниже</i>', en: '⤵️ <i>The new card of this matter is below</i>' }
/** 972-7: an old card leaves the chat — `deleteMessage`; Telegram lets a bot delete its message only within 48 hours of its sending, so
 *  an older one is folded: its buttons go and its words say the new card is below. `how: null` — nothing happened (the network, a bot
 *  the person stopped): the next card tries again.
 *  @param {Record<string, string | undefined>} env @param {{ chat: string | number, messageId: number, lang?: string }} m
 *  @param {typeof fetch} [fetchImpl] @returns {Promise<{ how: 'deleted' | 'folded' | 'missing' | null, detail: string }>} */
export async function removeCard(env, { chat, messageId, lang = 'en' }, fetchImpl = fetch) {
  const bot = botOf(env)
  if (!bot || !bot.allowed.includes(String(chat))) return { how: null, detail: 'not a chat this bot admitted' }
  const to = { chat_id: String(chat), message_id: messageId }
  const gone = await botCall(bot, 'deleteMessage', to, fetchImpl)
  if (gone.ok) return { how: 'deleted', detail: gone.detail }
  if (/not found|MESSAGE_ID_INVALID/i.test(gone.detail)) return { how: 'missing', detail: gone.detail }
  if (!/can't be deleted/i.test(gone.detail)) return { how: null, detail: gone.detail }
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
