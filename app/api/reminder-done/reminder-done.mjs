// The work of the door POST /api/reminder-done (node step 989-11): «✅ Выполнено» on a matter's reminder, and the follow's question
// which reminders are settled. The rule is `lib/projects/reminder-done.mjs`; here — who may call and what the input must be.
// Only the core calls it (this element's own key, `caller.kind === 'node'`): its one-tap page and the follow of the talk (989-9, 989-12).
// A neighbour never closes this element's matters — 403.
//   { entry, since }            → { ok, did: 'step' | 'file' | 'next', title } — or { ok, did: null, why, title } when settled already
//   { peek: [{ entry, since }] } → { ok, peek: [{ entry, due, why }] } — writes nothing
// `since` — the unix second the reminder came (the core's notice). Pure over `sql` and `dir`: route.ts gives them.
import { DoneRefused, reminderDone, reminderPeek } from '../../../lib/projects/reminder-done.mjs'

const PEEK_MAX = 8
const isSince = (v) => Number.isInteger(v) && v > 1_600_000_000 && v < 4_100_000_000
const refuse = (status, error, reason) => ({ status, body: { error, reason } })

/** @param {any} input @param {{ kind: string, id?: string } | null | undefined} caller
 *  @param {{ sql?: (text: string, params?: unknown[]) => Promise<Record<string, any>[]>, dir?: string, lang?: string }} [deps] */
export async function handle(input, caller, { sql, dir, lang = 'ru' } = {}) {
  if (caller?.kind !== 'node') return refuse(403, 'forbidden', 'only the core marks this element\'s reminders done')
  if (!input || typeof input !== 'object' || Array.isArray(input)) return refuse(400, 'bad_request', 'send { entry, since } or { peek: [{ entry, since }] }')
  if (input.peek !== undefined) {
    if (!Array.isArray(input.peek) || !input.peek.length || input.peek.length > PEEK_MAX || !input.peek.every((p) => p && typeof p === 'object' && isSince(p.since))) {
      return refuse(400, 'bad_request', `peek is a list of 1–${PEEK_MAX} { entry, since }`)
    }
    return { status: 200, body: { ok: true, peek: await reminderPeek(sql, dir, input.peek) } }
  }
  if (!isSince(input.since)) return refuse(400, 'bad_request', 'since is the unix second the reminder came')
  try {
    return { status: 200, body: await reminderDone(sql, dir, { entry: input.entry, since: input.since, lang }) }
  } catch (e) {
    if (e instanceof DoneRefused) return refuse(e.code === 'no-entry' ? 404 : 400, e.code, e.message)
    throw e
  }
}
