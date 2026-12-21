// THE RAISES' JOURNAL (core step 993-10-6; Roma, 2026-12-16 and 2026-12-21, Telegram 3494, 3496: every raise the person makes is kept, so
// the model table learns which kinds of work the fast model does not carry). A raise is the person's own choice of a model ABOVE the
// one that answered this matter last — by «⬆️» under an answer or by the field's picker; the same model again or a lower one is no raise.
// One line per raise in `<SERVICE_DATA_DIR>/matters/raises.jsonl`: when, which matter, from what, to what. Never the words.
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const RANK = { haiku: 0, sonnet: 1, opus: 2 }
const rankOf = (m) => RANK[/(opus|sonnet|haiku)/.exec(String(m ?? '').toLowerCase())?.[1] ?? ''] ?? -1

/** The model that answered this matter last (the newest assistant message keeps its run's model), or null. */
export async function lastRunModel(sql, chat) {
  const rows = await sql("SELECT metadata FROM chat_messages WHERE chat_id = ? AND role = 'assistant' ORDER BY at DESC, id DESC LIMIT 1", [String(chat)])
  let m = null
  try { m = JSON.parse(String(rows[0]?.metadata ?? 'null')) } catch { /* a broken row names no model */ }
  return typeof m?.model === 'string' ? m.model : null
}

/** A raise or null. Pure.
 * @param {{ from: string | null, to: string, effort?: string | null }} r */
export function raiseOf({ from, to, effort = null }) {
  const a = rankOf(from)
  const b = rankOf(to)
  if (a < 0 || b < 0 || b <= a) return null
  return { from: String(from), to: String(to), ...(effort ? { effort: String(effort) } : {}) }
}

/** Keep the line; a journal that cannot be written never stops the run. */
export function keepRaise(dataDir, chat, raise, at = Date.now()) {
  if (!dataDir || !raise) return false
  try {
    mkdirSync(join(dataDir, 'matters'), { recursive: true })
    appendFileSync(join(dataDir, 'matters', 'raises.jsonl'), `${JSON.stringify({ at, chat: String(chat), ...raise })}\n`)
    return true
  } catch { return false }
}
