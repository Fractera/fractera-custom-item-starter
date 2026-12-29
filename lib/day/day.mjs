// A DAY OF THE PERSON, GATHERED BY CODE (core step 1006-2; Roma, 2026-12-23, Telegram 3955 to three pictures: «Да это то что нужно»). One
// reader for «План», «Дела», the home's three tiles and «Карта дня»: what the calendar holds for this day — the next steps and the planned
// steps of open matters, the calendar's own entries, an agent's run going on now — with its place, its minutes and whether it is done. The
// calendar stays the one truth of time (`data/cron.json`), the matters stay in their tables; nothing is written here, no model.
// A day is a span of seconds, `from` … `to`: the midnights of its person's wall, as the page counts them (`lib/clock-wall.mjs`); a day of 23 hours or of 25 needs no rule here.
import { zoneNow } from '../clock.mjs'
import { onDay } from '../cron/moment.cjs'
import { isOff, ymd } from '../cron/occurs.mjs'
import { isCheck } from '../projects/clock.mjs'
import { ALONE, listMyPlaces } from '../projects/my-places.mjs'
import { nodesOf } from '../projects/threads.mjs'
import { ASSUMED_MINUTES, placeOfEntry } from '../projects/where.mjs'
import { usualOf } from './kinds.mjs'

/** An agent's own work with no minutes said, and how far ahead of now a run going on is drawn. */
export const ITSELF_MINUTES = 10
const RUN_AHEAD = 5 * 60
const DAY = 86_400
/** What the code (`reminder-done.mjs`) and the agent (skill `proactivity`) write when a next step is done. */
const DONE_WORDS = /^(выполнено|done)(?=[\s:.,—-]|$)/i

const itselfOf = (s) => s.event === 'agent-task'
/** How long an entry takes, in minutes: as the person said, else as such things usually do (1009: a boat trip is not half an hour). */
export const lastsOf = (s) => s.minutes ?? (itselfOf(s) ? ITSELF_MINUTES : usualOf(s.what) ?? ASSUMED_MINUTES)

/** The first minute of an entry, unix seconds. */
export const firstAt = (s) => { const [y, mo, d] = s.start.split('-').map(Number); const [h, mi] = s.time.split(':').map(Number); return Math.floor(new Date(y, mo - 1, d, h, mi).getTime() / 1000) }

/** The moments an entry fires within a span (unix seconds, the end not in it), counted day by day of the person's wall (`moment.cjs`). */
export function momentsOf(s, from, to) {
  const zone = zoneNow(), out = [], first = new Date(from * 1000)
  for (let d = new Date(first.getFullYear(), first.getMonth(), first.getDate()); d.getTime() < to * 1000; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    if (s.repeat === 'once' && ymd(d) !== s.start) continue
    const at = onDay(s, ymd(d), zone), one = at === null ? null : Math.floor(at / 1000)
    if (one !== null && one >= from && one < to) out.push(one)
  }
  return out
}

const inChunks = async (ids, ask) => { const out = []; for (let i = 0; i < ids.length; i += 400) out.push(...await ask(ids.slice(i, i + 400))); return out }
const marks = (n) => Array.from({ length: n }, () => '?').join(', ')
const filesOf = async (sql, ids) => (await inChunks(ids, async (part) => (await nodesOf(sql, part)).values())).filter((n) => n.kind === 'file')

/**
 * The day. @param {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} sql
 * @param {{ schedules: Record<string, any>[], repeatsPaused?: boolean }} plan
 * @param {{ from: number, to: number, now: number, person?: { who: string | null, alone: boolean }, runs?: { chat: string, since: number }[], mark?: ((s: Record<string, any>) => string | null) | null }} q
 *   `runs` — the matters whose agents work at this minute (`lib/matters/dispatch.mjs` runningNow); `mark` — how a screen says by whose clock an entry lives (1036-5, `tg/_libs/mark.ts`): its words stand on the row
 * → { matters, timeless } — `matters` by their minute: { id, entry, step, file, project, matter, title, text, from, to, assumed, itself, done,
 *   doneAt (when it was closed), movedTo (it was to be then and stands at another minute now), place, what (its kind of activity, 1009), wait (how many of its minutes are a queue
 *   before it), fixed (it repeats: its hour is not of this day alone) }; `timeless` — of this day with no minute: the ones a day was named for (minutes, place, what, wait), and the matters whose check comes this day (`check` — the code asks about them, nobody planned them)
 */
export async function dayOf(sql, plan, { from, to, now, person = ALONE, runs = [], mark = null }) {
  const hits = plan.schedules.flatMap((s) => momentsOf(s, from - DAY, to).filter((at) => at + lastsOf(s) * 60 > from).map((at) => ({ s, at })))
  const ids = [...new Set([...hits.map((h) => h.s.thread), ...runs.map((r) => r.chat)].filter(Boolean))]
  const files = new Map((await filesOf(sql, ids)).map((n) => [n.id, n]))
  const stepIds = [...new Set(hits.map((h) => h.s.step).filter(Boolean))]
  const steps = new Map((await inChunks(stepIds, (part) => sql(`SELECT id, thread, status FROM tg_thread_events WHERE id IN (${marks(part.length)})`, part))).map((e) => [e.id, e]))
  const said = (await inChunks([...files.keys()], (part) => sql(`SELECT thread, entry, text, at, source FROM tg_thread_events WHERE kind != 'reminder' AND at >= ? AND thread IN (${marks(part.length)})`, [from - DAY, ...part])))
    // an hour moved by a press is no end of the matter: v0.3.330 wrote its entry into that record, and such a matter stood in its day as done
    .filter((e) => DONE_WORDS.test(e.text) || !String(e.source ?? '').includes('"channel":"day"'))
  // 1011-2: what became of an event stands on its own row; the words of the history speak for the ones nobody has taken in yet
  const ended = new Map((await inChunks([...files.keys()], (part) => sql(`SELECT entry, ended_at FROM tg_events WHERE state = 'done' AND entry IS NOT NULL AND matter IN (${marks(part.length)})`, part))).map((e) => [e.entry, e.ended_at ?? null]))
  const places = hits.some((h) => h.s.place) ? await listMyPlaces(sql, person) : []
  /** Done as a next step: closed by the button (the event names the entry), or in words after its minute came. */
  const closed = (s, at) => (s.repeat === 'once' && ended.has(s.id)) || said.some((e) => e.thread === s.thread && (s.repeat === 'once' ? e.entry === s.id || (e.at >= at && DONE_WORDS.test(e.text)) : e.entry === s.id && e.at >= from && e.at < to))
  /** When it was closed, unix seconds; null — nobody wrote it down. */
  const closedAt = (s, at) => ended.get(s.id) ?? said.filter((e) => e.thread === s.thread && DONE_WORDS.test(e.text) && (e.entry === s.id ? s.repeat === 'once' || (e.at >= from && e.at < to) : s.repeat === 'once' && e.at >= at)).at(-1)?.at ?? null
  const nextOf = (file) => plan.schedules.find((x) => x.id === file?.next_entry) ?? null

  const matters = []
  const timeless = []
  for (const { s, at } of hits) {
    const off = isOff(plan, s)
    const file = s.thread ? files.get(s.thread) : null
    if (s.thread && (!file || file.state === 'cancelled')) continue
    const step = s.step ? steps.get(s.step) : null
    if (s.step && step?.thread !== s.thread) continue
    const done = Boolean(file) && (file.state === 'done' || step?.status === 'done' || (!s.step && closed(s, at)))
    if (off) {
      // switched off before its minute: it stands in the day only as done — closed since this day began. In a day still ahead — only what a tick closed by itself while its matter goes on: a finger may have
      // slipped, and a thing that left without a line could not be found again (✗ Roma, 24 December 2026, Telegram 4345)
      const late = file?.state === 'done' && !s.step ? file.last_event >= from : done
      if (!done || !late || s.repeat !== 'once' || (from > now && !(file?.state !== 'done' && ended.has(s.id))) || isCheck(s)) continue
    } else if (file && !s.step && file.next_entry !== s.id && (s.repeat !== 'once' || at > now)) continue // the file has another next step: its minute will not fire
    if (isCheck(s) && (file?.next_entry !== s.id || done)) continue
    const row = { id: s.id, entry: s.id, step: s.step ?? null, file: file?.id ?? null, project: file?.project ?? s.project ?? null, matter: file?.title ?? null, title: s.name, done, ...(done ? { doneAt: closedAt(s, at) } : {}) }
    if (isCheck(s) || s.timeless) { if (at >= from) timeless.push(isCheck(s) ? { ...row, title: file.title, check: true } : { ...row, minutes: s.minutes ?? null, place: placeOfEntry(s, places), what: s.what ?? null, wait: s.wait ?? null, fixed: s.repeat !== 'once' }); continue }
    const next = done || !file || s.step || s.repeat !== 'once' || at > now ? null : nextOf(file)
    const movedTo = next && next.id !== s.id && !isCheck(next) && Date.parse(String(next.saidAt ?? '')) / 1000 >= at ? firstAt(next) : null
    matters.push({ ...row, movedTo, text: s.message && s.message !== s.name ? s.message : null, from: at, to: at + lastsOf(s) * 60, assumed: s.minutes === undefined, itself: itselfOf(s), place: placeOfEntry(s, places), what: s.what ?? null, wait: s.wait ?? null, fixed: s.repeat !== 'once', ...(mark ? { mark: mark(s) } : {}) })
  }
  for (const run of now >= from && now < to ? runs : []) {
    const busy = files.get(run.chat)
    if (!busy) continue
    const mine = matters.find((m) => m.file === busy.id && m.itself && m.from <= now && !m.done)
    if (mine) Object.assign(mine, { running: true, to: Math.max(mine.to, now + RUN_AHEAD) })
    else matters.push({ id: `run-${busy.id}`, entry: null, step: null, file: busy.id, project: busy.project, matter: busy.title, title: busy.title, done: false, movedTo: null, text: null, from: Math.min(run.since, now), to: now + RUN_AHEAD, assumed: true, itself: true, running: true, place: null })
  }
  return { matters: matters.sort((a, b) => a.from - b.from || a.to - b.to), timeless }
}

/** What a screen draws of these matters beside their words: the freshest artifact and how many there are, the drawn cover.
 *  @returns {Promise<Map<string, { art: string | null, arts: number, cover: string | null }>>} by the matter's id */
export async function facesOf(sql, matters) {
  const ids = [...new Set(matters.filter(Boolean))]
  const out = new Map(ids.map((id) => [id, { art: null, arts: 0, cover: null }]))
  for (const a of await inChunks(ids, (part) => sql(`SELECT id, thread FROM tg_artifacts WHERE thread IN (${marks(part.length)}) ORDER BY updated_at DESC, id DESC`, part))) {
    const f = out.get(a.thread)
    f.art ??= a.id
    f.arts += 1
  }
  for (const c of await inChunks(ids, (part) => sql(`SELECT node, media FROM tg_node_covers WHERE media IS NOT NULL AND node IN (${marks(part.length)})`, part))) out.get(c.node).cover = c.media
  return out
}

/** The moments the person has something for within a span — the dots of the calendar: a check is nobody's plan, an agent's own work (every
 *  morning's review) would put a dot under every day. */
export async function plannedIn(sql, plan, { from, to }) {
  const live = plan.schedules.filter((s) => !isOff(plan, s) && !isCheck(s) && !itselfOf(s))
  const files = new Map((await filesOf(sql, [...new Set(live.map((s) => s.thread).filter(Boolean))])).map((n) => [n.id, n]))
  const holds = (s) => !s.thread || (files.has(s.thread) && files.get(s.thread).state !== 'cancelled')
  return [...new Set(live.filter(holds).flatMap((s) => momentsOf(s, from, to)))].sort((a, b) => a - b)
}
