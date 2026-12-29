// A FILE'S TIME — THE CALENDAR'S SIDE OF THE MINI APP'S PROJECTS (node step 912-5; Roma, Telegram 3570: «отслеживание прогресса нужно
// положить по некоторое хранилище про активности которая следит за тем чтобы в нужной даты были вызваны какие-то события … через четыре
// часа агент автоматически напоминает предоставляет также ссылку на артефакт»; 3602: «крон первичным а про активность вторично»).
// The calendar holds the time; a file holds the id of its next step's entry (`next_entry`), a planned step its own (`entry`); the entry
// names them back (`thread`, `step`), so its minute knows whom it moves. Most of it is pure over the plan of
// `data/cron.json`; what writes is one fact of the engine (1011-2, `lib/engine/hand.mjs`) — the calendar and the tables together or neither.
//   planNext / planStep — a file's next step or a planned step on the clock: `nudge` (a node-notice: the words and the file's link, no
//                         model) or `work` (an agent-task: the agent wakes with the file's brief);
//   switchOff           — a file done or cancelled, a step done: its entries off (nothing turns them on by itself);
//   gate / fired        — at the minute: may it fire, and what it writes — one reminder beside its step, the step planned → active;
//   agenda              — overdue · a day — «какие задания у меня были просроченные вчера» (Roma 3630), answered with buttons.
// 914 (Roma 3744: «что нам гарантирует … завтра ей никто не напомнит»; 3748: «лучше как говорится перестраховаться и поставить на
// будущее дату … Нет критического угрозы если в эту дату произойдёт повторное проверка»): a file that is not closed ALWAYS holds a time
// on the calendar, and code keeps it — never the model.
//   planCheck / armChecks — a CHECK on the clock, the file's next entry: born with the file (tomorrow at 10:00), replaced by the time the
//                         person agreed (`planNext`); `check` in the entry counts the checks that fired in a row with nothing new;
//   timeLost / nextCheck / keepTimes — the safety line of the minute: a next entry fired, missed, ended or gone → the next check, after
//                         1 → 3 → 7 → 30 days (and every 30 days after) while nothing new comes into the file;
//   isQuiet             — «не напоминай про …»: waiting with no next entry — the one silent state besides done and cancelled;
//   togetherAtMinute / minuteText — the nudges of one minute go as ONE message, each file with its button.
import { briefOf, eventOf, getThread, listEvents, newId, nodeOf, pathOf } from './threads.mjs'
import { catalogOf, entryOf, newEntry, passed, personClock } from '../cron/pen.mjs'
import { markOf, withRing } from '../cron/mark.mjs'
import { hm, isOff, occursOn, ymd } from '../cron/occurs.mjs'
import { eventOfEntry, inMatter, lead, LIVE, takeIn } from '../engine/events.mjs'
import { happened, tell } from '../engine/hand.mjs'
import { ask, endOf, keepQuestions, wordsOf } from '../engine/questions.mjs'

/** What the minute does: `nudge` — the words reach the person, no model; `work` — the agent wakes for it. */
export const MODES = { nudge: 'node-notice', work: 'agent-task' }
const CLOSED = new Set(['done', 'cancelled'])
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const modeOf = (s) => (s.event === MODES.work ? 'work' : 'nudge')

/** An hour is given only to a matter that is here and goes on. */
export function openMatter(file, id = file?.id) {
  if (!file) throw new Error(`no matter «${String(id ?? '').slice(0, 40)}» in this element`)
  if (CLOSED.has(file.state)) throw new Error(`the matter «${clip(file.title, 80)}» is ${file.state} — reopen it first: state ${file.id} open`)
  return file
}

/** An hour for the pen: a moment of a press stays a moment; a day with no minute rings at the code's own 10:00, so it has no zone (1036-3) — but whose day it is must be known. */
const hourOf = (at) => ({ time: at.time, start: at.start, ...(at.at ? { at: at.at } : at.of ? { of: at.of, tz: at.tz } : at.ours ? { ours: true } : at.timeless ? { ours: Boolean(personClock()) } : {}) })

/** The entry of a time said by the agent: `at` — { start, time } (pen.parseAt), a press's own moment with them (`minuteOf`), `mode` — nudge | work, `words` — what the person reads
 *  (nudge) or the agent is asked (work), in the person's language; 1006-1: `minutes` and `place` — how long it takes and where, if said; 1009:
 *  `what` — its kind of activity, `wait` — how many of the minutes are a queue before it. */
function entryInput(file, { at, mode = 'nudge', name, words, repeat = 'once', until = null, minutes = null, place = null, what = null, wait = null }) {
  if (!at) throw new Error('--at "YYYY-MM-DD HH:MM" — the minute on the person\’s clock')
  if (!MODES[mode]) throw new Error('the mode is nudge (a reminder to the person) or work (--work: the agent wakes for it)')
  return { event: MODES[mode], name: clip(name, 200), message: String(words ?? '').trim() || clip(name, 200), ...hourOf(at), repeat, until, minutes, place, what, wait, timeless: at.timeless === true, project: file.project, thread: file.id }
}

/** A file's next step on the clock: the new entry is pushed into `plan`; the previous next entry of this file, when it has not fired yet,
 *  is removed (a file has one next step). Returns { entry, dropped }; it only changes `plan` — the engine's hand keeps it (`lead`, lib/engine/events.mjs).
 *  @param {{ schedules: Record<string, any>[] }} plan @param {Record<string, any>} file @param {Record<string, any>} input — at, mode, step (the words of the next step), say, repeat, until
 *  @param {{ events: string[], now?: Date }} ctx */
export function planNext(plan, file, input, ctx) {
  openMatter(file)
  const step = clip(input.step, 300)
  if (!step) throw new Error('next <id> "<the nearest event in words>"')
  const entry = newEntry(plan, entryInput(file, { ...input, name: step, words: input.say || step }), ctx)
  const old = entryOf(plan, file.next_entry)
  const dropped = old && old.thread === file.id && !old.step && !passed(old, ctx.now ?? new Date()) ? old : null
  plan.schedules = plan.schedules.filter((s) => s !== dropped)
  plan.schedules.push(entry)
  return { file, entry, dropped }
}

/** A planned step on the clock: its id is born here and the entry names it; the event and its planned row are kept with the same
 *  fact (`addPlanned`, lib/engine/moves.mjs). Returns { entry, stepId }. */
export function planStep(plan, file, input, ctx) {
  openMatter(file)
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
  if (s.thread && (s.thread !== thread || (s.step ?? null) !== step)) throw new Error(`the entry «${s.id}» belongs to the matter ${s.thread} already`)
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
  if (!file) return { fire: false, why: `the matter ${s.thread} is not in this element`, file: null, step: null }
  if (CLOSED.has(file.state)) return { fire: false, why: `the matter «${clip(file.title, 60)}» is ${file.state}`, file, step: null }
  if (s.ask) { // 1011-3: a question rings by its own hour, beside an event too, for as long as it is open
    const open = (await sql("SELECT id FROM tg_questions WHERE id = ? AND state = 'open'", [s.ask]))[0]
    return { fire: Boolean(open), why: open ? null : 'the question is answered already', file, step: null }
  }
  if (!s.step) {
    if (file.next_entry !== s.id) return { fire: false, why: `the matter «${clip(file.title, 60)}» has another nearest event now`, file, step: null }
    return { fire: true, why: null, file, step: null }
  }
  const step = eventOf((await sql('SELECT * FROM tg_thread_events WHERE id = ?', [s.step]))[0])
  if (!step || step.thread !== file.id) return { fire: false, why: `the event ${s.step} is not in the matter «${clip(file.title, 60)}»`, file, step: null }
  if (step.status === 'done') return { fire: false, why: `the step «${clip(step.text, 60)}» is done`, file, step }
  return { fire: true, why: null, file, step }
}

/** The fact of one minute of one entry: told twice, it is one. @param {Date} minute */
export const minuteId = (s, minute) => `minute:${s.id}@${ymd(minute)}T${hm(minute)}`

/** What a fired entry writes — only after its handler reached someone (a reminder nobody got would be a lie on the timeline): one
 *  `reminder` beside its step (the same parent: a reminder never deepens a branch into «Схема»), the step planned → active (Roma
 *  3624: «в процессе») and its event «now». 1011-2: one fact, so a minute gone through twice leaves one record. Returns { event, moved }. */
export const fired = (sql, dir, s, { file, step }, minute) => inMatter(sql, dir, { id: minuteId(s, minute), kind: 'minute', matter: file.id, data: { entry: s.id } }, async (h, f) => {
  if (!f) throw new Error('the matter is gone')
  const event = await h.record(f, { kind: 'reminder', status: 'done', text: String(s.message ?? '').trim() || s.name, parent: step?.parent ?? null, entry: s.id, source: { channel: 'cron', entry: s.id, mode: modeOf(s) } })
  const moved = Boolean(step && step.status === 'planned'), ev = eventOfEntry(await h.events(f.id), s.id)
  if (moved) await h.mark(f, step.id, { status: 'active' })
  if (ev?.state === 'open' && s.repeat === 'once') h.eventIs(ev, { state: 'now' })
  return { event, moved }
})

/** The whole minute of an entry that names a file — what the runner does (`lib/cron/events/thread-bound.ts`): the gate, then the handler
 *  (`send` gets the gate's file and step), then the timeline — only when the handler reached someone. Returns the run log's { ok, detail }. */
export async function atMinute(sql, dir, s, send, minute = new Date()) {
  return (await togetherAtMinute(sql, dir, [s], ([t]) => send({ file: t.file, step: t.step, fire: true, why: null }), minute)).get(s.id)
}

/** 914: the bound NUDGES due at one minute, together — what the runner does with them (`thread-bound.ts`): each through the gate; the
 *  ones let through go to `send` as ONE list (one message per person); only when it reached someone, each writes its timeline. Returns
 *  a Map of entry id → the run log's { ok, detail }. The re-arm is the safety line's (`keepTimes`), right after this minute. 1011-2: a minute whose fact is kept
 *  has rung — a server that fell between the message and its log never sends it again. */
export async function togetherAtMinute(sql, dir, list, send, minute = new Date()) {
  const results = new Map()
  const through = []
  for (const s of list) {
    if (await happened(sql, minuteId(s, minute))) { results.set(s.id, { ok: true, detail: 'rang already — its record is kept' }); continue }
    const g = await gate(sql, s)
    if (g.fire && !s.ask && (await sql("SELECT a.id FROM tg_actions a JOIN tg_events e ON e.id = a.event WHERE e.entry = ? AND a.tool != 'person' AND a.state IN ('draft', 'ready', 'starting', 'running') LIMIT 1", [s.id]))[0]) {
      // 1011-4: an instrument does this one, its minute only begins it — nobody is told to do what is done without them
      await inMatter(sql, dir, { id: minuteId(s, minute), kind: 'minute', matter: g.file.id, data: { entry: s.id } }, async (h, f) => { const ev = f && eventOfEntry(await h.events(f.id), s.id); if (ev?.state === 'open') h.eventIs(ev, { state: 'now' }) })
      results.set(s.id, { ok: true, detail: 'its action begins, the person is not called' })
    } else if (g.fire) through.push({ s, file: g.file, step: g.step })
    else results.set(s.id, { ok: false, detail: `not fired — ${g.why}` })
  }
  if (!through.length) return results
  const r = await send(through)
  const many = through.length > 1 ? ` · one message for ${through.length} files` : ''
  for (const t of through) {
    if (!r.ok) { results.set(t.s.id, { ...r, detail: `${r.detail}${many}` }); continue }
    try {
      const f = await fired(sql, dir, t.s, t, minute)
      results.set(t.s.id, { ok: true, detail: `${r.detail}${many} · the matter's timeline: a reminder${f.moved ? ', the event in progress' : ''}` })
    } catch (e) {
      results.set(t.s.id, { ok: true, detail: `${r.detail}${many} · the matter's timeline NOT written: ${clip(e?.message ?? e, 160)}` })
    }
  }
  return results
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

// ── 914: a file that is not closed always holds a time ───────────────────────────────────────────────────────────────────────────────

/** The hour a file's first check is set for (tomorrow, on the person's wall), and the pause after a check that brought nothing new:
 *  1 day, then 3, 7 and 30 — and 30 again after that (Roma's approval, card 12ecf0d0: «Прекрасно,»; his word changes them). */
export const CHECK_TIME = '10:00'
export const BACKOFF_DAYS = [1, 3, 7, 30]
/** At most this many files are named and get a button in the one message of a minute; the rest are counted. */
export const MINUTE_FILES_MAX = 8
/** The core's notice door takes 1–1500 characters (`/api/node/notice`). */
const MAIN_MAX = 1500

/** An entry the code set (a check), not a time the person agreed: it carries `check` — how many checks fired before it with nothing new. */
export const isCheck = (s) => Number.isInteger(s?.check)
/** Core step 993-10 item 11: did anybody name a time for this file since `since` (ms) — its executor in this run or the person's own hand, as
 *  its next step or a planned one. A check is nobody's word. */
export const timeNamedSince = (plan, thread, since) => plan.schedules.some((s) => s.thread === thread && !isCheck(s) && Date.parse(String(s.saidAt ?? '')) >= since)
/** Quiet — the person said «не напоминай про …»: the file waits and holds no next entry. Nothing re-arms it until a time is set again. */
export const isQuiet = (file) => file.state === 'waiting' && !file.next_entry

/** `days` after a day, at `time`: { start, time }. */
const checkAt = (from, days, time) => ({ start: ymd(new Date(from.getFullYear(), from.getMonth(), from.getDate() + days)), time })
const dayOfEntry = (s) => { const [y, m, d] = s.start.split('-').map(Number); return new Date(y, m - 1, d) }
const minuteAt = (at) => { const [y, m, d] = at.start.split('-').map(Number); const [h, mi] = at.time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }

/** The check a file is born with: tomorrow at 10:00 on the person's wall — the code's own hour: it has no zone and goes with them. */
export const defaultAt = (now = new Date()) => checkAt(now, 1, CHECK_TIME)

/** A check on the clock — pushed into `plan` as the file's next entry, a nudge (the words are made at its minute in the person's language,
 *  `minuteText`). `drop` — the file's previous next entry that has not fired yet leaves the plan (a file has one next step).
 *  Returns { entry, dropped }; it only changes `plan`. */
export function planCheck(plan, file, { at, check = 0, drop = true }, ctx) {
  const entry = newEntry(plan, { event: MODES.nudge, name: `🔔 «${clip(file.title, 120)}»`, time: at.time, start: at.start, ...(at.at ? { at: at.at } : { ours: true }), repeat: 'once', project: file.project, thread: file.id }, ctx)
  entry.check = check
  const old = drop ? entryOf(plan, file.next_entry) : null
  const dropped = old && old.thread === file.id && !old.step && !passed(old, ctx.now ?? new Date()) ? old : null
  plan.schedules = plan.schedules.filter((s) => s !== dropped)
  plan.schedules.push(entry)
  return { entry, dropped }
}

/** Several checks at once (the safety line). `wants` — [{ file, at, check }]. */
export const armChecks = (plan, wants, ctx, { drop = true } = {}) => wants.map((w) => ({ file: w.file, why: w.why ?? null, ...planCheck(plan, w.file, { at: w.at, check: w.check, drop }, ctx) }))

/** Why a file's time is lost, or null: its next entry is gone (or never was), a one-time minute behind (fired, or the computer slept
 *  through it), a repeat past its end. An entry the person switched off by hand in the calendar is their choice — never lost. */
export function timeLost(plan, file, now = new Date()) {
  const s = entryOf(plan, file.next_entry)
  if (!s) return file.next_entry ? 'gone' : 'none'
  if (s.enabled === false) return null
  if (s.repeat === 'once') return passed(s, now) ? 'behind' : null
  return s.until && s.until < ymd(now) ? 'ended' : null
}

/** The next check of a file whose time is lost: after a minute behind — at that minute's hour, 1 day later, then 3, 7 and 30 while nothing
 *  but reminders came into the file since that entry was set (anything did — 1 day again); otherwise tomorrow at 10:00. Never a minute
 *  behind `now`. Returns { at: { start, time }, check } — the count the new entry carries. */
export async function nextCheck(sql, plan, file, now = new Date()) {
  const s = entryOf(plan, file.next_entry)
  if (!s || s.repeat !== 'once' || !passed(s, now)) return { at: defaultAt(now), check: 0 }
  const since = Math.floor(Date.parse(String(s.saidAt ?? '')) / 1000)
  const news = Number.isFinite(since)
    ? Number((await sql("SELECT COUNT(*) AS n FROM tg_thread_events WHERE thread = ? AND kind != 'reminder' AND at > ?", [file.id, since]))[0]?.n ?? 0)
    : 0
  const silent = news > 0 ? 0 : (isCheck(s) ? s.check : 0)
  let at = checkAt(dayOfEntry(s), BACKOFF_DAYS[Math.min(silent, BACKOFF_DAYS.length - 1)], s.time)
  // the computer slept past it: the first day ahead at the same hour
  if (minuteAt(at) <= now) at = checkAt(now, minuteAt({ start: ymd(now), time: s.time }) > now ? 0 : 1, s.time)
  return { at, check: silent + 1 }
}

/** The safety line (rides the element's minute, law 465 — nothing new ticks): every file that is not closed and not quiet whose time is
 *  lost gets its next check. A file whose next contact is a PLACE (918: an armed plan of `near.mjs`, «когда будешь рядом с Лувром») holds
 *  it there and is left alone — a place does not expire by time. Reads only — `keepChecks` arms them. Returns [{ file, why, at, check }]. */
export async function keepTimes(sql, plan, { now = new Date() } = {}) {
  const rows = await sql("SELECT * FROM tg_nodes WHERE kind = 'file' AND state IN ('open', 'waiting') AND id NOT IN (SELECT thread FROM tg_place_reminders WHERE state = 'armed' AND kind = 'plan')", [])
  const out = []
  for (const file of rows.map(nodeOf)) {
    if (isQuiet(file)) continue
    const why = timeLost(plan, file, now)
    if (why) out.push({ file, why, ...(await nextCheck(sql, plan, file, now)) })
  }
  return out
}

/** The safety line's deed (1011-2: one fact): each file whose time is lost holds its next check; the event that led it stays as it was. → [{ file, entry, why }] */
export const keepChecks = (sql, dir, now = new Date(), { lang = 'ru' } = {}) => tell(sql, dir, { kind: 'keep', now }, async (h) => {
  const wants = await keepTimes(sql, h.plan, { now }), armed = []
  if (wants.length) await takeIn(h, wants.map((w) => w.file))
  for (const w of wants) {
    // 1011-3: an event the loop wrote is asked about at its end by code (`asks`), with no check in between
    const ev = (await h.events(w.file.id)).find((e) => e.asks && LIVE.has(e.state) && e.entry === w.file.next_entry), s = entryOf(h.plan, ev?.entry)
    if (s && !(await h.questions(w.file.id)).length) {
      const [text, buttons] = wordsOf(lang).done(clip(ev.title, 120)), q = await ask(h, w.file, { kind: 'done', text, buttons, about: { event: ev.id, entry: s.id }, from: endOf(s, ev.minutes) })
      armed.push({ file: w.file, why: w.why, entry: entryOf(h.plan, q.entry) })
      continue
    }
    const [a] = armChecks(h.plan, [w], { events: catalogOf(dir), now }, { drop: false })
    await lead(h, a.file, { step: a.file.next_step, entry: a.entry })
    armed.push(a)
  }
  await keepQuestions(h, armed)
  return armed
})

const WORDS = {
  ru: { check: (t) => `Как продвигается «${t}»?`, head: 'Пора вспомнить о делах:', more: (n) => `…и ещё ${n} — все в «Проектах»`, quiet: 'Уже не актуально — скажи «не напоминай про …», и я замолчу.' },
  en: { check: (t) => `How is «${t}» going?`, head: 'Time to look at these matters:', more: (n) => `…and ${n} more — all in «Projects»`, quiet: 'No longer relevant — say «don\'t remind me about …» and I will stop.' },
}

/** 989-10: the matters of one minute as the core's notice carries them (`own.files`, checked at the core's door — node step 989-9): each
 *  file, its calendar entry and step, its title and its path in this Mini App; at most MINUTE_FILES_MAX. `items` — [{ s, file }]. */
export const ownFiles = (items, lang) => items.slice(0, MINUTE_FILES_MAX).map(({ s, file }) => ({
  thread: String(file.id), entry: String(s.id), step: s.step ? String(s.step) : null, title: clip(file.title, 120), href: fileHref(file, lang),
}))

/** 989-10: did the core deliver the copy in this element's own chat? A core of node step 989-9 counts those copies in `own`; an older
 *  core says nothing, and then the element sends its own copy as before — one copy in its chat with either core. */
export const coreDelivered = (answer) => Number.isInteger(answer?.own) && answer.own > 0

/** 989-14 (Roma, 2026-12-19, Telegram 3013: «Может же секретарь выполнить эту работу … сам отметить задачи которые продвигаются и при
 *  необходимости спросить задачи которые надо бы закрыть»; 3017: «давай оставим хайку»): the code's own CHECKS of one minute no longer
 *  reach the person — they wake ONE run of the secretary, which judges each matter from its brief. Its task, in the agent's language
 *  (English), each matter's brief as the clock wrote it. `parts` — [{ file, s, brief }]. Pure. */
export function reviewTask(parts, lang) {
  const head = [
    `⟦review · the morning review of the code's checks, node step 989-14⟧ ${parts.length} matter(s) came due for a check now.`,
    'Do the morning review (skill proactivity §3, «The morning review»): a matter that moves — `npm run projects -- check <id> --at`',
    'a few days ahead, nothing to the person; one that looks done or forgotten, and one due today — into ONE question:',
    '`npm run projects -- ask "<one short question>" --file <id> …`. Nothing to ask — nothing. Never close a matter yourself.',
    `The person's language: ${lang}.`,
  ].join(' ')
  const items = parts.map(({ file, s, brief }, i) => [
    `${i + 1}. file ${file.id} «${clip(file.title, 120)}» (${file.project}) · check ${s.id}${isCheck(s) && s.check ? ` · ${s.check} check(s) in a row with nothing new` : ''}`,
    String(brief ?? '').trim(),
  ].join('\n'))
  return [head, ...items].join('\n\n').slice(0, 30_000)
}

/** `trail` — the zones they lived by before (core step 1036-5): an hour said by another clock says whose it is.
 *  The words of the nudges of one minute in the person's language: `own` — for the element's own bot (each file has its button), `main`
 *  — for the node's main chat (the core's door takes text only: each file with its full link). One file — its words as before; two or
 *  more — a head and a line per file, at most MINUTE_FILES_MAX named. `items` — [{ s, title, link }]. */
export function minuteText(items, lang, trail = []) {
  const w = WORDS[lang] ?? WORDS.en, who = { lang, trail }
  const many = items.length > 1
  const line = ({ s, title }) => {
    const said = String(s.message ?? '').trim()
    if (said) return many ? `«${clip(title, 80)}»: ${said}` : said
    return isCheck(s) ? w.check(clip(title, 120)) : String(s.name ?? '').trim()
  }
  const hint = items.some(({ s }) => isCheck(s) && !s.ask) ? `\n${w.quiet}` : ''
  if (!many) {
    const [it] = items
    const words = withRing(it.s, line(it), who)
    const link = it.link ? `${isCheck(it.s) ? ' —' : `\n💬 «${clip(it.title, 120)}» —`} ${it.link}` : isCheck(it.s) ? '' : `\n💬 «${clip(it.title, 120)}»`
    return { own: `⏰ ${words}${hint}`, main: `${words}${link}${hint}`.slice(0, MAIN_MAX) }
  }
  const row = (it) => { const m = markOf(it.s, who); return `• ${line(it)}${m ? ` (${m.text})` : ''}` }
  const shown = items.slice(0, MINUTE_FILES_MAX)
  const more = (named) => (items.length > named ? [w.more(items.length - named)] : [])
  // the main chat: as many lines with their links as the core's door takes (1500 characters), the rest counted
  const lines = [w.head]
  for (const it of shown) {
    const next = [...lines, `${row(it)}${it.link ? ` — ${it.link}` : ''}`]
    if ([...next, ...more(next.length - 1)].join('\n').length + hint.length > MAIN_MAX) break
    lines.push(next.at(-1))
  }
  return {
    own: [`⏰ ${w.head}`, ...shown.map(row), ...more(shown.length)].join('\n') + hint,
    main: ([...lines, ...more(lines.length - 1)].join('\n') + hint).slice(0, MAIN_MAX),
  }
}
