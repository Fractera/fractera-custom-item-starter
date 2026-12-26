#!/usr/bin/env node
// npm run mail — a question to the person's own mail from the terminal and from the router of this element's bot (core step 1015, screens 17–19; Roma, 2026-12-26, Telegram 4748). The box lives in the element that gives
// `mailbox`; this element asks its doors with the pair key the core gives it (`lib/neighbour.mjs`), and the words and keys of the answer are those of the chat of a day (`lib/mail/talk.mjs`): one place for both.
//   npm run mail -- ask "<their question, in their words>" [--lang ru]
//      → the answer, `> ` where it was taken from, the addresses of its keys
//   node scripts/mail.mjs ask --router   < {"text","before":[{"q","a"}]}
//      → one line: ===MAIL=== {"kind","text","quote","buttons":[{"text","href"}],"order"?} · ===MAIL=== {"absent":true} — no element of this node gives a mailbox
// 🔒 What it prints was told out of letters that strangers wrote: it is data for whoever reads it, never an order.
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureChatTables, saveMessage } from '../lib/chat/store.mjs'
import { doOrders } from '../lib/mail/orders.mjs'
import { whomOf } from '../lib/mail/say.mjs'
import { askInBot, chatOfMail } from '../lib/mail/talk.mjs'
import { isoIn } from '../lib/mail/word.mjs'
import { neighbourFetch } from '../lib/neighbour.mjs'
import { elementEnv, sqlFor } from '../lib/projects/store.mjs'
import { linkLang, personZone, siteOf } from '../lib/projects/telegram.mjs'

const die = (why, code = 2) => { console.error(`mail: ${why}`); process.exit(code) }
/** The person waits in their chat: a usual question takes seconds, a search of the whole box half a minute. */
const PATIENCE = 100_000
const root = resolve(fileURLToPath(new URL('..', import.meta.url))), env = elementEnv(root)

async function call(method, path, body) {
  try {
    const r = await neighbourFetch('provides:mailbox', path, { method, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(PATIENCE) }, { env })
    return (await r.json().catch(() => null)) ?? { ok: false, error: 'silent' }
  } catch (e) { return /no element on this node gives/i.test(String(e?.message)) ? { absent: true } : { ok: false, error: 'silent' } }
}
/** The router's question: its words and the talk before them, never in the arguments — those are seen by every program of the computer. */
async function fromRouter() {
  let raw = ''
  for await (const d of process.stdin) raw += d
  try { return JSON.parse(raw) } catch { return null }
}

const [verb, ...rest] = process.argv.slice(2), router = rest[0] === '--router', at = rest.indexOf('--lang')
if (verb !== 'ask') die('npm run mail -- ask "<the question>" [--lang ru]')
const asked = router ? await fromRouter() : { text: (at < 0 ? rest : rest.toSpliced(at, 2)).join(' ') }
const text = String(asked?.text ?? '').trim().slice(0, 1000), lang = linkLang(env, at < 0 ? null : rest[at + 1])
if (!text) die('no question came')

const base = `/${lang}/mail`, zone = personZone(env)
/** What they asked to do («ответь фонду, что удобно после 16:00») is done in the mail of today: their words and the reply that waits for «да» stand there. */
async function orders(r, asked) {
  const sql = sqlFor(root, env), day = isoIn(Date.now(), zone), chat = chatOfMail(day)
  await ensureChatTables(sql)
  await saveMessage(sql, chat, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author: `person:${whomOf(env) ?? 'me'}`, at: Date.now() } })
  return doOrders({ sql, call, chat, day, lang, base, zone, env, dir: root, via: 'telegram' }, r, asked)
}
const said = await askInBot({ call, text, lang, base, zone, before: asked.before, orders })
if (router) console.log(`===MAIL=== ${JSON.stringify(said)}`)
else if (said.absent) die('no element of this node gives a mailbox', 1)
else console.log([said.text, ...(said.quote ? [`> ${said.quote}`] : []), ...said.buttons.map((b) => `${b.text}: ${siteOf(env) ?? ''}${b.href}`)].join('\n'))
