// A FILE'S TIME — THE CALENDAR'S SIDE OF THE MINI APP'S PROJECTS (node step 912-5; Roma, Telegram 3570: «отслеживание прогресса нужно
// положить по некоторое хранилище про активности которая следит за тем чтобы в нужной даты были вызваны какие-то события … через четыре
// часа агент автоматически напоминает предоставляет также ссылку на артефакт»; 3602: «крон первичным а про активность вторично»).
// The calendar holds the time; a file holds the id of its next step's entry (`next_entry`), a planned step its own (`entry`); the entry
// names them back (`thread`, `step`), so its minute knows whom it moves. Pure over the tables' functions (`threads.mjs`, their only
// writer) and the plan of `data/cron.json` (`lib/cron/pen.mjs`, its only pen) — the caller saves the plan: the calendar first, the
// tables second, the calendar rolled back when the tables refuse.
//   planNext / planStep — a file's next step or a planned step on the clock: `nudge` (a node-notice: the words and the file's link, no
//                         model) or `work` (an agent-task: the agent wakes with the file's brief);
//   switchOff           — a file done or cancelled, a step done: its entries off (nothing turns them on by itself);
//   gate / fired        — at the minute: may it fire, and what it writes — one reminder beside its step, the step planned → active;
//   agenda              — overdue · a day — «какие задания у меня были просроченные вчера» (Roma 3630), answered with buttons.
import { addEvent, briefOf, eventOf, getThread, listEvents, newId, pathOf, setStep } from './threads.mjs'
import { entryOf, newEntry, passed } from '../cron/pen.mjs'
import { isOff, occursOn, ymd } from '../cron/occurs.mjs'

/** What the minute does: `nudge` — the words reach the person, no model; `work` — the agent wakes for it. */
export const MODES = { nudge: 'node-notice', work: 'agent-task' }
const CLOSED = new Set(['done', 'cancelled'])
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const modeOf = (s) => (s.event === MODES.work ? 'work' : 'nudge')

async function openFile(sql, id) {
  const file = await getThread(sql, id)
  if (!file) throw new Error(`no file «${String(id ?? '').slice(0, 40)}» in this element`)
  if (CLOSED.has(file.state)) throw new Error(`the file «${clip(file.title, 80)}» is ${file.state} — reopen it first: state ${file.id} open`)
  return file
}

/** The entry of a time said by the agent: `at` — { start, time } (pen.parseAt), `mode` — nudge | work, `words` — what the person reads
 *  (nudge) or the agent is asked (work), in the person's language. */
function entryInput(file, { at, mode = 'nudge', name, words, repeat = 'once', until = null }) {
  if (!at) throw new Error('--at "YYYY-MM-DD HH:MM" — the minute on this computer\'s clock')
  if (!MODES[mode]) throw new Error('the mode is nudge (a reminder to the person) or work (--work: the agent wakes for it)')
  return { event: MODES[mode], name: clip(name, 200), message: String(words ?? '').trim() || clip(name, 200), time: at.time, start: at.start, repeat, until, project: file.project, thread: file.id }
}

/** A file's next step on the clock: the new entry is pushed into `plan`; the previous next entry of this file, when it has not fired yet,
 *  is removed (a file has one next step). Returns { entry, dropped }; the caller saves the plan, then `setNext(sql, id, { step, entry })`.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql @param {{ schedules: Record<string, any>[] }} plan
 *  @param {string} id @param {Record<string, any>} input — at, mode, step (the words of the next step), say, repeat, until
 *  @param {{ events: string[], now?: Date }} ctx */
export async function planNext(sql, plan, id, input, ctx) {
  const file = await openFile(sql, id)
  const step = clip(input.step, 300)
  if (!step) throw new Error('next <id> "<the next step in words>"')
  const entry = newEntry(plan, entryInput(file, { ...input, name: step, words: input.say || step }), ctx)
  const old = entryOf(plan, file.next_entry)
  const dropped = old && old.thread === file.id && !old.step && !passed(old, ctx.now ?? new Date()) ? old : null
  plan.schedules = plan.schedules.filter((s) => s !== dropped)
  plan.schedules.push(entry)
  return { file, entry, dropped }
}

/** A planned step on the clock: its id is born here, the entry names it, the caller saves the plan and then writes the step with
 *  `addEvent(sql, { id: stepId, …, status: 'planned', entry: entry.id })`. Returns { entry, stepId }. */
export async function planStep(sql, plan, id, input, ctx) {
  const file = await openFile(sql, id)
  const words = clip(input.text, 300)
  if (!words) throw new Error('a step needs its words')
  const stepId = newId()
  const entry = newEntry(plan, { ...entryInput(file, { ...input, name: words, words: input.say || words }), step: stepId }, ctx)
  plan.schedules.push(entry)
  return { file, entry, stepId }
}

/** An entry written earlier by `npm run calendar -- add` joins a file (and a step): it names them from now on. Refused when it belongs
 *  to another file already. Returns the entry. */
export function bindExisting(plan, entryId, { thread, step = null, project }) {
  const s = entryOf(plan, entryId)
  if (!s) throw new Error(`no calendar entry «${String(entryId).slice(0, 64)}» — npm run calendar -- list`)
  if (s.thread && (s.thread !== thread || (s.step ?? null) !== step)) throw new Error(`the entry «${s.id}» belongs to the file ${s.thread} already`)
  Object.assign(s, { thread, ...(step ? { step } : {}), ...(project && !s.project ? { project } : {}) })
  return s
}

/** A file done or cancelled — every entry of it that can still fire goes off; a step done — that step's. A one-time entry already
 *  behind is history and stays as it was. Returns the ids switched off. */
export function switchOff(plan, { thread, step = null, now = new Date() }) {
  const off = []
  for (const s of plan.schedules) {
    if (s.thread !== thread || (step && s.step !== step) || s.enabled === false || passed(s, now)) continue
    s.enabled = false
    off.push(s.id)
  }
  return off
}

/** May an entry that names a file fire now? No — the file is gone, done or cancelled; its step is gone, of another file or done; a
 *  file's entry that is no longer its next step. Returns { fire, why, file, step }. */
export async function gate(sql, s) {
  const file = await getThread(sql, s.thread)
  if (!file) return { fire: false, why: `the file ${s.thread} is not in this element`, file: null, step: null }
  if (CLOSED.has(file.state)) return { fire: false, why: `the file «${clip(file.title, 60)}» is ${file.state}`, file, step: null }
  if (!s.step) {
    if (file.next_entry !== s.id) return { fire: false, why: `the file «${clip(file.title, 60)}» has another next step now`, file, step: null }
    return { fire: true, why: null, file, step: null }
  }
  const step = eventOf((await sql('SELECT * FROM tg_thread_events WHERE id = ?', [s.step]))[0])
  if (!step || step.thread !== file.id) return { fire: false, why: `the step ${s.step} is not in the file «${clip(file.title, 60)}»`, file, step: null }
  if (step.status === 'done') return { fire: false, why: `the step «${clip(step.text, 60)}» is done`, file, step }
  return { fire: true, why: null, file, step }
}

/** What a fired entry writes — only after its handler reached someone (a reminder nobody got would be a lie on the timeline): one
 *  `reminder` beside its step (the same parent: a reminder never deepens a branch into «Схема») and the step planned → active (Roma
 *  3624: «в процессе»). Returns { event, moved }. */
export async function fired(sql, s, { file, step }) {
  const r = await addEvent(sql, {
    thread: file.id, kind: 'reminder', status: 'done', text: String(s.message ?? '').trim() || s.name, parent: step?.parent ?? null,
    entry: s.id, source: { channel: 'cron', entry: s.id, mode: modeOf(s) },
  })
  const moved = Boolean(step && step.status === 'planned')
  if (moved) await setStep(sql, step.id, 'active')
  return { event: r.id, moved }
}

/** The whole minute of an entry that names a file — what the runner does (`lib/cron/events/thread-bound.ts`): the gate, then the handler
 *  (`send` gets the gate's file and step), then the timeline — only when the handler reached someone. Returns the run log's { ok, detail }. */
export async function atMinute(sql, s, send) {
  const g = await gate(sql, s)
  if (!g.fire) return { ok: false, detail: `not fired — ${g.why}` }
  const r = await send(g)
  if (!r.ok) return r
  try {
    const f = await fired(sql, s, g)
    return { ok: true, detail: `${r.detail} · the file's timeline: a reminder${f.moved ? ', the step in progress' : ''}` }
  } catch (e) {
    return { ok: true, detail: `${r.detail} · the file's timeline NOT written: ${clip(e?.message ?? e, 160)}` }
  }
}

/** The address of a file's page in the Mini App (the site is added by the caller). */
export const fileHref = (file, lang) => `/${lang}/tg/projects/${file.project}/${file.id}`

/** The main chat's words for a nudge: the entry's words, then the file and its full link (Telegram makes it a link). */
export function noticeText(s, { title, link }) {
  const head = String(s.message ?? '').trim() || s.name
  return `${head}\n💬 «${clip(title, 120)}»${link ? ` — ${link}` : ''}`
}

/** The brief an agent wakes with for a `work` entry: the file as it stands at the minute, the step first (912-3's brief). */
export async function alarmBrief(sql, { file, step }) {
  const events = await listEvents(sql, file.id)
  const above = (await pathOf(sql, file.id)).slice(0, -1).map((p) => p.title)
  return briefOf({ node: file, events, place: [file.project, ...above].join(' › '), focus: step?.id ?? null })
}

const dayOf = (which, now) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(which)) { const [y, m, d] = which.split('-').map(Number); return new Date(y, m - 1, d) }
  const shift = { yesterday: -1, today: 0, tomorrow: 1 }[which]
  return shift === undefined ? null : new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift)
}
const minuteOf = (day, time) => { const [h, m] = time.split(':').map(Number); return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m) }

/** The person's tasks by the calendar (Roma 3630), only entries that belong to a file which is not closed and are on:
 *  `overdue` — a one-time entry whose minute is behind while its step (or the file's next step) is not done — a repeating entry has no
 *  deadline; `yesterday` · `today` · `tomorrow` · `YYYY-MM-DD` — the entries that fire that day, each saying whether it is done or overdue.
 *  The oldest first. @param {{ which: string, now?: Date, project?: string | null }} q */
export async function agenda(sql, plan, { which, now = new Date(), project = null }) {
  const day = which === 'overdue' ? null : dayOf(which, now)
  if (which !== 'overdue' && !day) throw new Error('due overdue | yesterday | today | tomorrow | YYYY-MM-DD')
  const out = []
  for (const s of plan?.schedules ?? []) {
    if (!s.thread || isOff(plan, s)) continue
    if (day ? !occursOn(s, day) : s.repeat !== 'once') continue
    const file = await getThread(sql, s.thread)
    if (!file || CLOSED.has(file.state) || (project && file.project !== project)) continue
    const step = s.step ? eventOf((await sql('SELECT * FROM tg_thread_events WHERE id = ?', [s.step]))[0]) : null
    if (s.step && (!step || step.thread !== file.id)) continue
    if (!s.step && file.next_entry !== s.id) continue
    const [y, m, d] = s.start.split('-').map(Number)
    const at = minuteOf(day ?? new Date(y, m - 1, d), s.time)
    const done = step?.status === 'done'
    const overdue = s.repeat === 'once' && !done && passed(s, now)
    if (!day && !overdue) continue
    out.push({ at: Math.floor(at.getTime() / 1000), date: ymd(at), time: s.time, entry: s.id, mode: modeOf(s), words: String(s.message ?? '').trim() || s.name,
      done, overdue, file: { id: file.id, title: file.title, project: file.project, state: file.state }, step: step ? { id: step.id, text: step.text, status: step.status } : null })
  }
  return out.sort((a, b) => a.at - b.at)
}
