// AN INSTRUMENT THIS NODE DOES NOT HAVE (core step 1011-4): the matter goes on, the action is the person's, and the node keeps the need of it — a record behind the core's door, no agent is
// woken by code. The same words are kept by `npm run need`, which an agent says.
import { coreUrlOf } from '../neighbour.mjs'

const WHAT = {
  mail: 'an instrument that sends letters from a mailbox and brings the answers back (provides: mail)',
  browser: 'an instrument that goes through web sites by itself and brings a list (provides: browser)',
  form: 'an instrument that fills in the official form of a web site (provides: form)',
  whatsapp: 'an instrument that writes in WhatsApp (provides: whatsapp)',
  telegram: 'an instrument that writes to people in Telegram (provides: telegram)',
}
/** @param {string} tool @returns {Promise<{ ok: boolean }>} */
export async function keepNeed(tool, { env = process.env, fetchImpl = fetch } = {}) {
  const core = coreUrlOf(env), key = String(env.SETTINGS_SECRET ?? '').trim()
  if (!core || !key || !WHAT[tool]) return { ok: false }
  const r = await fetchImpl(`${core}/api/node/needs`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key }, body: JSON.stringify({ need: WHAT[tool], use: 'an action of a person\'s matter' }), signal: AbortSignal.timeout(10_000) })
  return { ok: Boolean((await r.json().catch(() => null))?.ok) }
}
