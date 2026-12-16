// THE PRESS IN THE START WINDOW (node step 972; Roma, Telegram 1437: «первое сразу же запускают в работу вторая … выпадающие список …
// завтра через неделю»; 1474: «пользователь решил просто обсудить … в ожидании того что пользователь получит ответ от модели»; 1475:
// «важно модели вернуть решение пользователя»; 1478–1480: the matter is born by the press, never before). What the Mini App's door
// `tg/api/choice` does after its locks (the ticket, the own page, JSON):
//   work  → the FILE is born from the proposal (`bornFile`: its first check tomorrow at 10:00) and its OWN executor starts now
//           (`runMatter`, why `step`, `stepTask`);
//   later → the file is born and its start is put on the clock at that minute in WORK mode (`startLater`): the executor wakes then;
//   talk  → the file is born, the ready message «Хочу сначала обсудить…» is kept as the person's words in its talk (the chat door's own
//           `inputOf`) and the executor wakes to answer them (why `words`); the window goes to the matter's screen;
//   drop  → nothing is born; the proposal is closed and a line of the person's decision is kept in this element's talk (`general`).
// The file is bound to the proposal the moment it is born: a press whose run failed is pressed again without a second file. Each press is
// kept twice — the proposal's `chosen` (once; a second press is refused) and, for a born file, a decided step («Выбрано: …»).
import { inputOf } from '../chat/doors.mjs'
import { saveMessage } from '../chat/store.mjs'
import { matterModel, runMatter, stepTask, wordsTask } from '../matters/dispatch.mjs'
import { bornFile } from './birth.mjs'
import { bindFile, choiceOf, choiceWords, CHOICES, chooseDraft, draftOf } from './choices.mjs'
import { minuteOf, NextRefused, startLater } from './next.mjs'
import { addEvent } from './threads.mjs'

const DAY = 86_400_000

/**
 * → { status, body } for the door; a born file is named in the body (`file`, `project`) so the door gives its href.
 * @param {{ sql: Function, chatSql: Function, dir: string }} stores
 * @param {{ id: string, pick: string, when?: unknown, lang: string, tg?: string | null, person?: string | null }} press
 *   tg — the Telegram id of the presser's ticket (`personChat`): the executor answers them there; null — in the talk only
 *   person — the session's user id: the author of «Обсудить»'s ready message and of a drop's line
 * @param {{ env?: Record<string, string | undefined>, fetchImpl?: typeof fetch, now?: Date }} [io]
 */
export async function pressChoice({ sql, chatSql, dir }, { id, pick, when, lang, tg = null, person = null }, { env = process.env, fetchImpl = fetch, now = new Date() } = {}) {
  if (!CHOICES.includes(pick)) return { status: 400, body: { ok: false, error: 'bad-do' } }
  const view = await choiceOf(sql, id)
  if (!view) return { status: 404, body: { ok: false, error: 'no-draft' } }
  if (view.chosen) return { status: 409, body: { ok: false, error: 'chosen', chosen: view.chosen, file: view.file, project: view.project } }
  // the minute is checked BEFORE a birth: a refused «later» leaves no file behind
  let minute = null
  if (pick === 'later') {
    if (typeof when !== 'number' || !Number.isFinite(when)) return { status: 400, body: { ok: false, error: 'bad-when' } }
    minute = Math.floor(when)
    if (minute * 1000 < now.getTime() + 60_000) return { status: 409, body: { ok: false, error: 'past' } }
    if (minute * 1000 > now.getTime() + 731 * DAY) return { status: 409, body: { ok: false, error: 'far' } }
  }

  if (pick === 'drop') {
    await chooseDraft(sql, { id, chosen: 'drop' })
    const words = choiceWords(lang, 'drop', { title: view.title }).dropped
    try {
      await saveMessage(chatSql, 'general', { role: 'user', parts: [{ type: 'text', text: words }], metadata: { via: 'miniapp', author: authorOf(person), proposal: id } })
    } catch (e) {
      // the press stands whatever the talk said; the proposal's row is the record the agent reads (`projects drafts`)
      return { status: 200, body: { ok: true, dropped: true, kept: false, reason: String(e?.message ?? e).slice(0, 200) } }
    }
    return { status: 200, body: { ok: true, dropped: true } }
  }

  // the birth — once per proposal: a press pressed again after a failed run finds its file
  let file = view.file
  if (!file) {
    const d = await draftOf(sql, id)
    const born = await bornFile(sql, dir, { project: d.project, title: d.title, text: d.text, source: { channel: 'miniapp', proposal: id } }, now)
    file = born.id
    await bindFile(sql, id, file)
  }
  const task = stepTask({ chat: file, retold: view.retold, tg })
  const named = { file, project: view.project }

  if (pick === 'work') {
    const { model, effort, by } = await matterModel(chatSql, file)
    const run = await runMatter(chatSql, { chat: file, title: view.title, text: task, why: 'step', model, effort, by }, { env, fetchImpl })
    if (!run.ok) return { status: 502, body: { ok: false, error: run.reason ?? 'not-started', ...named } }
    await kept(sql, id, file, 'work', choiceWords(lang, 'work').said)
    return { status: 200, body: { ok: true, ...(run.started ? { started: true } : { queued: run.queued ?? 1 }), ...named } }
  }

  if (pick === 'later') {
    const at = minuteOf(minute)
    const w = choiceWords(lang, 'later', { when: `${at.start} ${at.time}` })
    try {
      const r = await startLater(sql, dir, file, minute, { step: w.step, words: task, said: w.said }, now)
      await kept(sql, id, file, 'later', null)   // startLater wrote the decided step with its minute
      return { status: 200, body: { ok: true, at: `${r.entry.start} ${r.entry.time}`, ...named } }
    } catch (e) {
      if (e instanceof NextRefused) return { status: e.code === 'no-file' ? 404 : 409, body: { ok: false, error: e.code, ...named } }
      throw e
    }
  }

  // talk: their ready words in the matter's talk, the executor answers them there
  const ready = choiceWords(lang, 'talk').ready
  const said = await inputOf(chatSql, file, { text: ready }, person)
  if (said.status !== 201) return { status: said.status, body: { ...said.body, ...named } }
  await kept(sql, id, file, 'talk', choiceWords(lang, 'talk').said)
  const { model, effort, by } = await matterModel(chatSql, file)
  const run = await runMatter(chatSql, { chat: file, title: view.title, text: wordsTask({ chat: file, message: String(said.body.id), text: ready, tg }), why: 'words', model, effort, by }, { env, fetchImpl })
  return { status: 200, body: { ok: true, talk: true, run: run.ok ? (run.started ? 'started' : 'queued') : { ok: false, reason: run.reason }, ...named } }
}

/** The press kept: the proposal's choice once, and a decided step of the born file. */
async function kept(sql, id, file, chosen, said) {
  await chooseDraft(sql, { id, chosen })
  if (said) await addEvent(sql, { thread: file, kind: 'decided', text: said })
}

const authorOf = (person) => {
  const p = String(person ?? '').replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64)
  return p ? `person:${p}` : 'node'
}
