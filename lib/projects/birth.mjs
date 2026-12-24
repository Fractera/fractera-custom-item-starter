// THE BIRTH OF A FILE (node step 914; Roma, Telegram 3744: «что нам гарантирует … завтра ей никто не напомнит»; 3748: «лучше …
// перестраховаться и поставить на будущее дату»). A file is born with its first check on the clock — tomorrow at 10:00, a nudge with its
// button, no model: a file with no time is a matter nobody will remember. One road for both births: the agent's `projects add` (the
// person ordered the matter) and the press of a proposal in the start window (972, `choice-press.mjs`). The check goes
// through the engine's one hand (1011-2); one that could not be set leaves the file born and says why — the element's minute arms it
// within the hour (`keepTimes`).
import { catalogOf } from '../cron/pen.mjs'
import { inMatter, lead } from '../engine/events.mjs'
import { defaultAt, planCheck } from './clock.mjs'
import { addThread, getNode } from './threads.mjs'

/**
 * → { id, project, parent, event, check: <calendar entry> | null, checkError?: string }
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {string} dir — the element's folder (its `data/cron.json` and the catalog of events)
 * @param {{ project: string, parent?: string | null, title: string, text?: string, parties?: string[], summary?: string | null, source?: unknown }} input
 */
export async function bornFile(sql, dir, input, now = new Date()) {
  const r = await addThread(sql, input)
  try {
    return { ...r, check: await armCheck(sql, dir, await getNode(sql, r.id), now) }
  } catch (e) {
    return { ...r, check: null, checkError: String(e?.message ?? e) }
  }
}

/** The file's check on the clock now — tomorrow at 10:00 (989-14: or the minute `at` the morning review chose); its unfired next entry
 *  gives way. `step` — the words the matter waits with; null — none (`end` — what became of the event that led it). → the entry. */
export async function armCheck(sql, dir, file, now = new Date(), step = file.next_step, at = defaultAt(now), end = 'cancelled') {
  return (await inMatter(sql, dir, { kind: 'check', matter: file.id, now }, async (h, f) => {
    if (!f) throw new Error(`no matter «${file.id}» in this element`)
    const { entry } = planCheck(h.plan, f, { at, check: 0 }, { events: catalogOf(dir), now })
    await lead(h, f, { step, entry, end })
    return { entry }
  })).entry
}
