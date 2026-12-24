// «ВЫПОЛНЕНО» ON A MATTER'S REMINDER — ONE TAP, NO MODEL (node step 989-11; Roma, 2026-12-19, Telegram 2942, 2947 and his storyboard: one
// button «✅ Выполнено» under the reminder that follows the talk; 3006: «…для работы нашего Геохрон его обвязки с проектами»).
// Since node step 989-9 the core delivers a matter's reminder in this element's own chat (a row per file «✅ Выполнено · 💬 <title>») and
// follows the talk with it; the tap and the follow come here through the door `POST /api/reminder-done` (the core's key only):
//   done — the entry's own thing becomes done, by its kind:
//     a planned step (`entry.step`)            → the step done, its entries off (as `npm run projects -- step <id> done`);
//     a check of the code («Как продвигается?») → the matter done, its clock and its place plan off (as `state <id> done`);
//     the file's next step                      → a decided step «Выполнено: <the step>» and no next step — the time stays the code's
//                                                 check (914: a file that is not closed always holds a time);
//   peek — which reminders are settled already, and why: the person or the agent answered them in words (989-13), so the follow stops.
// SETTLED — after the reminder came (`since`, the core's notice time), the matter got something that is not the clock's own doing: it is
// done or cancelled or quiet, its step is done, a time the person or the agent named (never the code's own check), or any step that is not
// a reminder. The code's check re-armed by the safety line right after the minute (914) is the clock's doing: it never settles it.
// The calendar first, the tables second (clock.mjs's law); no model; this element's agent is not woken.
import { readSchedule, entryOf } from '../cron/pen.mjs'
import { inMatter, lead } from '../engine/events.mjs'
import { pressIn } from '../engine/loop.mjs'
import { stepIs } from '../engine/moves.mjs'
import { isCheck, isQuiet, switchOff } from './clock.mjs'
import { offPlaces, stateIs } from './next.mjs'
import { eventOf, getNode } from './threads.mjs'

/** A refusal the door turns into its answer: `code` — what went wrong, in a word. */
export class DoneRefused extends Error {
  constructor(code, message) { super(message); this.code = code }
}

const WORDS = {
  ru: { next: (step) => `Выполнено: ${step} (кнопка напоминания)`, closed: 'Выполнено — закрыто кнопкой напоминания' },
  en: { next: (step) => `Done: ${step} (the reminder's button)`, closed: 'Done — closed by the reminder\'s button' },
}
const ENTRY = /^[a-z0-9][a-z0-9-]{0,63}$/
// 989-12: the TAP is the person's own word. Words said in the file after the reminder (answered) or «не напоминай» (quiet) settle the
// follow, never their «Выполнено» — the tap still marks it. Done, cancelled, gone — the matter has it or cannot take it; a time they named
// after the reminder (moved) is their newer word: the stale card gives way, the named minute comes with its own button.
const TAP_HOLDS = new Set(['answered', 'quiet'])
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const stepOf = async (sql, id) => eventOf((await sql('SELECT * FROM tg_thread_events WHERE id = ?', [id]))[0])

/** Why a reminder of entry `s` is settled since `since` (unix seconds), or null — it still waits for the person.
 *  'gone' · 'done' · 'closed' · 'quiet' · 'moved' (a time named after it) · 'answered' (a step that is not a reminder came after it). */
export async function settledWhy(sql, plan, s, since) {
  const file = await getNode(sql, s.thread)
  if (!file || file.kind !== 'file') return 'gone'
  if (file.state === 'done') return 'done'
  if (file.state === 'cancelled') return 'closed'
  if (isQuiet(file)) return 'quiet'
  if (s.step) {
    const step = await stepOf(sql, s.step)
    if (!step || step.thread !== file.id) return 'gone'
    if (step.status === 'done') return 'done'
  }
  const next = entryOf(plan, file.next_entry)
  const named = next ? Date.parse(String(next.saidAt ?? '')) / 1000 : NaN
  if (next && next.id !== s.id && !isCheck(next) && named > since) return 'moved'
  const news = Number((await sql("SELECT COUNT(*) AS n FROM tg_thread_events WHERE thread = ? AND kind != 'reminder' AND at > ?", [file.id, since]))[0]?.n ?? 0)
  return news > 0 ? 'answered' : null
}

const entryFor = (plan, entry) => {
  if (typeof entry !== 'string' || !ENTRY.test(entry)) throw new DoneRefused('bad-entry', 'entry is the id of a calendar entry of this element')
  const s = entryOf(plan, entry)
  if (!s || !s.thread) throw new DoneRefused('no-entry', `no calendar entry «${clip(entry, 40)}» of a matter in this element`)
  return s
}

/**
 * The person tapped «Выполнено»: the entry's own thing done, by its kind — or nothing, when it is settled already.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ entry: string, since: number, lang?: string, now?: Date }} o
 * @returns {Promise<{ ok: true, did: 'step' | 'file' | 'next', title: string } | { ok: true, did: null, why: string, title: string | null }>}
 */
export async function reminderDone(sql, dir, { entry, since, lang = 'ru', now = new Date() }) {
  const thread = entryFor(readSchedule(dir), entry).thread
  return inMatter(sql, dir, { kind: 'reminder-done', matter: thread, data: { entry }, now }, (h, file) => doneByButton(h, file, { entry, since, lang }))
}

/** The same inside a fact: what «Выполнено» does to the thing this entry stands for. */
export async function doneByButton(h, file, { entry, since, lang }) {
  const w = WORDS[lang] ?? WORDS.en, s = entryFor(h.plan, entry)
  const why = await settledWhy(h.sql, h.plan, s, since)
  if (why && !TAP_HOLDS.has(why)) return { ok: true, did: null, why, title: file?.title ?? null }
  if (s.step) { await stepIs(h, file, s.step, 'done'); return { ok: true, did: 'step', title: file.title } }
  if (s.ask) { // 1011-3: «Выполнено» under a question of the engine is its «yes»; one that asks no yes or no — the matter is done, as under a check
    const q = (await h.questions(file.id)).find((x) => x.id === s.ask)
    if (q && ['done', 'close', 'cap'].includes(q.kind)) { await pressIn(h, file, { question: q.id, value: 'yes', lang }); return { ok: true, did: q.kind === 'close' ? 'file' : 'next', title: file.title } }
  }
  if (isCheck(s)) {
    switchOff(h.plan, { thread: file.id, now: h.now })
    await stateIs(h, file, 'done', w.closed)
    await offPlaces(h, file, { kinds: ['plan'], why: 'done' })
    return { ok: true, did: 'file', title: file.title }
  }
  // the file's next step: done as a decided step; the code's check keeps the file's time (914) — the entry itself is history already
  await h.record(file, { kind: 'decided', status: 'done', text: w.next(clip(file.next_step || s.name, 300)), entry: s.id, source: { channel: 'reminder', entry: s.id } })
  await lead(h, file, { step: null, end: 'done' })
  return { ok: true, did: 'next', title: file.title }
}

/** The follow's question (989-12): for each reminder, is it still due, or settled and why. Writes nothing.
 * @param {Array<{ entry: string, since: number }>} list */
export async function reminderPeek(sql, dir, list) {
  const plan = readSchedule(dir)
  const out = []
  for (const { entry, since } of list) {
    const s = typeof entry === 'string' && ENTRY.test(entry) ? entryOf(plan, entry) : null
    const why = !s || !s.thread ? 'gone' : await settledWhy(sql, plan, s, since)
    out.push({ entry, due: !why, why })
  }
  return out
}
