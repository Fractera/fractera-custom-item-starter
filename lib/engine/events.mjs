// WHAT AN EVENT IS AND HOW IT FOLLOWS ITS HOUR (core step 1011-2). A matter holds events (`tg_events`); one of them may LEAD it — the one the person agreed on
// by `next`, the matter's button and its reminder; the others stand beside it (`event`). States: open — ahead, or waiting for an hour · now — its minute came, nobody said
// yet what became of it · done · replaced — another one took its place (`next` names it) · cancelled. A check of the code is nobody's event: only the matter's hour.
// 🔒 The version before reads the matter by `tg_nodes.next_step` / `next_entry` and by the planned rows of `tg_thread_events`: they stay, a COPY of the
// events written by the engine alone, so «Вернуть» brings back code and not a broken base. What an older hand wrote meanwhile is taken in (`takeIn`).
import { isCheck } from '../projects/clock.mjs'
import { passed } from '../cron/pen.mjs'
import { nodeOf } from '../projects/threads.mjs'
import { tell } from './hand.mjs'
import { settleActions } from './actions.mjs'
import { settleForks } from './forks.mjs'
import { settleQuestions } from './questions.mjs'

/** @typedef {Awaited<ReturnType<Parameters<Parameters<typeof import('./hand.mjs').tell>[3]>[0]['event']>>} Event */
/** What is only to be decided («кого позвать»): an event with no hour, closed by the person's words. */
export const DECIDE = 'decide'
/** Whom to call to it (core step 1011-11): a decision too, but the people are offered — only those the person's own records name (`guests.mjs`). */
export const INVITE = 'invite'
export const MIND = new Set([DECIDE, INVITE])
export const LIVE = new Set(['open', 'now'])
const CLOSED = new Set(['done', 'cancelled'])
const STATE_OF = { planned: 'open', active: 'now', done: 'done' }
const DONE_WORDS = /^(выполнено|done)(?=[\s:.,—-]|$)/i
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const marks = (n) => Array.from({ length: n }, () => '?').join(', ')

/** What the calendar's entry says of its event — kept with the event, so one that waits for an hour does not lose it. */
export const ofEntry = (s) => ({ entry: s.id, mode: s.event === 'agent-task' ? 'work' : 'nudge', words: s.message ?? null, what: s.what ?? null, minutes: s.minutes ?? null, wait: s.wait ?? null, place: s.place ?? null })
/** The event that leads the matter, or null. */
export const leadOf = (events) => events.findLast((e) => e.lead && LIVE.has(e.state)) ?? null
/** The last one that led under this name, whatever became of it. */
export const lastLead = (events, title) => events.findLast((e) => e.lead && e.title === title) ?? null
export const eventById = (events, id) => events.find((e) => e.id === id) ?? null
export const eventOfEntry = (events, entry) => events.findLast((e) => e.entry === entry) ?? null

/** The nearest event of a matter: the first of its live ones that is still ahead by the calendar; one with no hour never is. */
export function nearestOf(events, plan, now = new Date()) {
  const at = new Map(plan.schedules.map((s) => [s.id, s]))
  return events.filter((e) => LIVE.has(e.state) && e.entry && at.get(e.entry)?.enabled !== false && at.has(e.entry) && !passed(at.get(e.entry), now))
    .sort((a, b) => { const [x, y] = [a, b].map((e) => `${at.get(e.entry).start} ${at.get(e.entry).time}`); return x < y ? -1 : x > y ? 1 : 0 })[0] ?? null
}

/** An event ends. `next` — the one that took its place. */
export const endEvent = (h, ev, state, next = null) => { if (ev && LIVE.has(ev.state)) h.eventIs(ev, { state, ended_at: h.at, ...(next ? { next } : {}) }) }

/**
 * The matter's leading event and the hour that holds the matter — the one writer of `next_step` / `next_entry`. `step` — its words, null — none leads; `entry` — its entry of
 * `h.plan` (a check holds the matter, and the event waits for its own hour), null — no hour at all, left out — the hour stays as it was; `end` — what became of the one
 * that led before when nothing takes its place.
 */
export async function lead(h, file, { step, entry, end = 'cancelled' }) {
  const words = clean(step, 300) || null, own = entry && !isCheck(entry) ? entry : null, title = words ?? (own ? clean(own.name, 300) : null)
  const was = leadOf(await h.events(file.id))
  if (!title) endEvent(h, was, end)
  else if (was?.title === title) { if (own) h.eventIs(was, { ...ofEntry(own), state: 'open' }) }
  else if (own || !(lastLead(await h.events(file.id), title)?.state === 'done')) { // a check beside the words of what is done already makes no new event of it
    const ev = await h.event(file, { lead: true, title, ...(own ? ofEntry(own) : {}) })
    endEvent(h, was, 'replaced', ev.id)
  }
  h.matterIs(file, { next_step: words, ...(entry === undefined ? {} : { next_entry: entry?.id ?? null }) })
}

const bornAt = (s, fallback) => { const t = Date.parse(String(s?.saidAt ?? '')); return Number.isFinite(t) ? Math.floor(t / 1000) : fallback }

/** The matter is closed: what was still ahead does not happen, what had its minute is over with it. */
export async function closeEvents(h, file, state) {
  const at = new Map(h.plan.schedules.map((s) => [s.id, s]))
  for (const ev of await h.events(file.id)) if (LIVE.has(ev.state)) endEvent(h, ev, state === 'done' && (ev.state === 'now' || (at.has(ev.entry) && passed(at.get(ev.entry), h.now))) ? 'done' : 'cancelled')
}

/**
 * What an older hand wrote is taken in: the matters born before the events, and whatever the version before did after a «Вернуть». The copy it wrote (the matter's
 * next step, a planned row and its status, the calendar's entry) wins over an event that says another thing. Nothing differs — nothing is written.
 * @param {{ sql: import('./hand.mjs').Sql, plan: { schedules: Record<string, any>[] } } & Record<string, any>} h @param {Record<string, any>[]} files
 */
export async function takeIn(h, files) {
  if (!files.length) return 0
  await h.load(files)
  const byEntry = new Map(h.plan.schedules.map((s) => [s.id, s])), mine = new Map(files.map((f) => [f.id, []])), rows = new Map(files.map((f) => [f.id, []]))
  for (const s of h.plan.schedules) mine.get(s.thread)?.push(s)
  for (let i = 0; i < files.length; i += 400) {
    const ids = files.slice(i, i + 400).map((f) => f.id)
    for (const r of await h.sql(`SELECT id, thread, at, kind, substr(text, 1, 300) AS text, status, entry, source FROM tg_thread_events WHERE thread IN (${marks(ids.length)}) ORDER BY at, rowid`, ids)) rows.get(r.thread).push(r)
  }
  let took = 0
  for (const file of files) {
    const events = await h.events(file.id), first = !events.length, closed = CLOSED.has(file.state), before = h.count()
    const steps = new Set(mine.get(file.id).map((s) => s.step).filter(Boolean))
    // a repeating one is done for its day alone, never for good; an hour moved by a press is no end of it (v0.3.330 wrote its entry into that record)
    const saidDone = (s) => s.repeat === 'once' && rows.get(file.id).some((r) => r.kind !== 'reminder' && (r.entry === s.id ? DONE_WORDS.test(r.text) || !String(r.source ?? '').includes('"channel":"day"')
      : passed(s, h.now) && r.at * 1000 >= Date.parse(`${s.start}T${s.time}`) && DONE_WORDS.test(r.text)))
    const over = (s) => (file.state === 'done' && s && passed(s, h.now) ? 'done' : 'cancelled')
    for (const r of rows.get(file.id)) { // the planned rows, and the done ones an entry still names
      const had = eventById(events, r.id), s = byEntry.get(r.entry) ?? null
      if (!had && r.status === 'done' && !steps.has(r.id)) continue
      const state = closed && r.status !== 'done' ? over(s) : STATE_OF[r.status] ?? 'open'
      if (!had) await h.event(file, { id: r.id, title: r.text, state, created_at: r.at, ...(s ? ofEntry(s) : {}), ended_at: LIVE.has(state) ? null : h.at })
      else if (LIVE.has(had.state) !== LIVE.has(state) || (had.state !== state && STATE_OF[r.status] === state && LIVE.has(state))) h.eventIs(had, { state, ended_at: LIVE.has(state) ? null : h.at })
    }
    const copy = byEntry.get(file.next_entry) ?? null, own = copy && !isCheck(copy) && !copy.step ? copy : null, title = clean(file.next_step, 300) || clean(own?.name, 300) || null
    const was = leadOf(events), told = own && saidDone(own), known = title ? lastLead(events, title) : null
    if (closed) endEvent(h, was, over(byEntry.get(was?.entry)))
    else if (!title) endEvent(h, was, was && byEntry.has(was.entry) && saidDone(byEntry.get(was.entry)) ? 'done' : 'cancelled')
    else if (was?.title === title) { if (own && (was.entry !== own.id || (was.state === 'now' && !passed(own, h.now)))) h.eventIs(was, { ...ofEntry(own), state: 'open' }); if (told && was.entry === own.id) endEvent(h, was, 'done') }
    else if (!was && known && !LIVE.has(known.state) && (!own || known.entry === own.id)) { /* it ended here already, only the copy of its words is left */ }
    else {
      const ev = await h.event(file, { created_at: bornAt(own, h.at), lead: true, title, state: told ? 'done' : own && passed(own, h.now) && own.repeat === 'once' ? 'now' : 'open', ...(own ? ofEntry(own) : {}), ...(told ? { ended_at: h.at } : {}) })
      endEvent(h, was, 'replaced', ev.id)
    }
    // the first time: the hours behind are its history — what was done and what gave way to another
    if (first) for (const s of mine.get(file.id)) {
      if (s.step || isCheck(s) || s.id === own?.id || (events.some((e) => e.entry === s.id))) continue
      const state = saidDone(s) || (closed && file.state === 'done' && passed(s, h.now)) ? 'done' : closed ? 'cancelled' : 'replaced'
      await h.event(file, { lead: true, title: clean(s.name, 300) || clean(file.title, 300), state, ...ofEntry(s), created_at: bornAt(s, h.at), ended_at: h.at })
    }
    if (h.count() !== before) took += 1
  }
  return took
}

/**
 * Something happened in one matter: its older words are taken in first, then `decide(h, file)` — `file` null when there is no such matter.
 * @template T @param {import('./hand.mjs').Sql} sql @param {string} dir @param {{ id?: string, kind: string, matter: string, data?: Record<string, unknown>, now?: Date }} fact
 * @param {(h: any, file: Record<string, any> | null) => Promise<T> | T} decide
 */
export const inMatter = (sql, dir, fact, decide) => tell(sql, dir, fact, async (h) => {
  const file = await h.file(fact.matter)
  if (file) await takeIn(h, [file])
  const out = await decide(h, file)
  if (file) { await settleForks(h, file); await settleActions(h, file); await settleQuestions(h, file) }
  return out
})

/** The element's minute, once the calendar changed or the server began: every matter's older words taken in at once. → how many matters */
export const takeInAll = (sql, dir, now = new Date()) => tell(sql, dir, { kind: 'taken-in', now }, async (h) => takeIn(h, (await sql("SELECT * FROM tg_nodes WHERE kind = 'file'", [])).map(nodeOf)))
