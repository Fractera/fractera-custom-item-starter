// THE PRESS OF A MATTER'S START CHOICE (node step 972-3; Roma, Telegram 1437: «первое сразу же запускают в работу вторая … выпадающие
// список … завтра через неделю»). What the Mini App's door `tg/api/choice` does after its locks (the ticket, the own page, JSON):
//   work  → the matter's OWN executor starts now (`runMatter`, why `step`, `stepTask`) — nothing is kept when the core refuses;
//   later → its next contact at that minute in WORK mode (`startLater`): the executor wakes then with the same task;
//   talk  → nothing starts; the person goes to the matter's screen.
// Each press is kept twice: the choice once (`chooseStart`; a second press is refused) and a decided step of the matter.
import { matterModel, runMatter, stepTask } from '../matters/dispatch.mjs'
import { choiceOf, choiceWords, chooseStart } from './choices.mjs'
import { minuteOf, NextRefused, startLater } from './next.mjs'
import { addEvent } from './threads.mjs'

/**
 * → { status, body } for the door. `tg` — the Telegram id of the presser's ticket (`personChat`), null — the answer stays in the talk.
 * @param {{ sql: Function, chatSql: Function, dir: string }} stores
 * @param {{ file: string, pick: string, when?: unknown, lang: string, tg?: string | null }} press
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, now?: Date }} [io]
 */
export async function pressChoice({ sql, chatSql, dir }, { file, pick, when, lang, tg = null }, { env = process.env, fetchImpl = fetch, now = new Date() } = {}) {
  if (!['work', 'later', 'talk'].includes(pick)) return { status: 400, body: { ok: false, error: 'bad-do' } }
  const c = await choiceOf(sql, file)
  if (!c) return { status: 404, body: { ok: false, error: 'no-file' } }
  if (c.chosen) return { status: 409, body: { ok: false, error: 'chosen', chosen: c.chosen } }
  if (c.state === 'done' || c.state === 'cancelled') return { status: 409, body: { ok: false, error: 'closed' } }
  const task = stepTask({ chat: file, retold: c.retold, tg })
  const keep = async (chosen, said) => {
    await chooseStart(sql, { node: file, chosen })
    if (said) await addEvent(sql, { thread: file, kind: 'decided', text: said })
  }
  if (pick === 'work') {
    const { model, effort } = await matterModel(chatSql, file)
    const run = await runMatter(chatSql, { chat: file, title: c.title, text: task, why: 'step', model, effort }, { env, fetchImpl })
    if (!run.ok) return { status: 502, body: { ok: false, error: run.reason ?? 'not-started' } }
    await keep('work', choiceWords(lang, 'work').said)
    return { status: 200, body: run.started ? { ok: true, started: true } : { ok: true, queued: run.queued ?? 1 } }
  }
  if (pick === 'later') {
    if (typeof when !== 'number' || !Number.isFinite(when)) return { status: 400, body: { ok: false, error: 'bad-when' } }
    const at = minuteOf(Math.floor(when))
    const w = choiceWords(lang, 'later', `${at.start} ${at.time}`)
    try {
      const r = await startLater(sql, dir, file, Math.floor(when), { step: w.step, words: task, said: w.said }, now)
      await keep('later', null)   // startLater wrote the decided step with its minute
      return { status: 200, body: { ok: true, at: `${r.entry.start} ${r.entry.time}` } }
    } catch (e) {
      if (e instanceof NextRefused) return { status: e.code === 'no-file' ? 404 : 409, body: { ok: false, error: e.code } }
      throw e
    }
  }
  await keep('talk', choiceWords(lang, 'talk').said)
  return { status: 200, body: { ok: true, talk: true, project: c.project } }
}
