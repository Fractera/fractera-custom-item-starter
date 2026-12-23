// THE DAY'S QUESTION IN TELEGRAM (core step 1009): a message of its own with its buttons (Roma, 2026-12-21, Telegram 3524), kept in the matter's chat with the
// question's id — answered, only that message turns into the outcome (993-15). One sender for the command (`projects reply`) and for the element's own minute.
import { keepReply, rowsOf, sendWithButtons } from '../projects/telegram.mjs'
import { turnDayAsk } from './asks.mjs'

/** @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {Record<string, string | undefined>} env
 *  @param {{ chat: string, files: string[], ask: { id: string, text: string, buttons: { label: string, href: string }[] } }} q @param {typeof fetch} [fetchImpl]
 *  @returns {Promise<{ ok: boolean, detail: string }>} not sent — the question stays as it was */
export async function sendDayAsk(sql, env, { chat, files, ask }, fetchImpl = fetch) {
  const buttons = ask.buttons.map((b) => ({ ...b, row: 1 }))
  const r = await sendWithButtons(env, { chat, text: ask.text, buttons, max: 2 }, fetchImpl)
  if (!r.ok) return { ok: false, detail: String(r.detail) }
  await turnDayAsk(sql, ask.id, 'asked')
  await keepReply(sql, { files, chat, messageId: r.messageId, text: ask.text, rows: rowsOf(buttons, 2), ask: ask.id })
  return { ok: true, detail: String(r.detail) }
}
