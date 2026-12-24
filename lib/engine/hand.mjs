// THE ENGINE'S HAND (core step 1011-2; Roma, 2026-12-24, Telegram 4151: «стабильную автономную проактивную архитектуру»). Every change of an event, of a
// matter's state and of its hour goes through `tell`: 1) what follows is DECIDED on the calendar and the tables as they are at this very moment, nobody else
// writing (`lock.mjs`); 2) the fact and all its deeds are kept by ONE insert — before it nothing happened, after it everything will; 3) the deeds are done, and
// each may be done twice: a whole entry put under its id, a row under its id, a field set to a value counted already. The power off in the middle — the next one who
// takes the hand, the element's minute at the latest, finishes what is owed before anything new. 🔒 The data door takes one statement a call and has no transaction:
// this order is what stands in its place. ✗ Before it: the calendar first, the tables second, «roll back when they refuse» in 28 places — a stop between left an hour
// without its matter.
// A decider changes `h.plan` freely (the difference is what is kept) and says the rest by `h.*`; it throws — nothing is kept and nothing is done.
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { newId, nodeOf, recordRow } from '../projects/threads.mjs'
import { withHand } from './lock.mjs'

/** @typedef {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} Sql */
const TRIES = 5
const unixOf = (d) => Math.floor(d.getTime() / 1000)
const marks = (n) => Array.from({ length: n }, () => '?').join(', ')
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
/** A row of tg_events → the event. */
export const eventRow = (r) => { if (!r) return null; let place = null; try { place = r.place ? JSON.parse(r.place) : null } catch { /* a broken place is no place */ } return { ...r, lead: Boolean(r.lead), fixed: Boolean(r.fixed), place } }
const cell = (v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v)

const TABLES = { events: 'tg_events', records: 'tg_thread_events', matters: 'tg_nodes', near: 'tg_place_reminders', places: 'tg_event_places', asks: 'tg_day_asks' }

/** These only grow: a plain record may come into the matter between the decision and the deed. */
const RISES = new Set(['last_event', 'updated_at'])

/** What a decider sees and says. Everything it reads through `h` already holds what it has said before. */
async function draftOf(sql, dir, now) {
  const plan = readSchedule(dir), was = JSON.stringify(plan), before = new Map(plan.schedules.map((s) => [s.id, JSON.stringify(s)])), at = unixOf(now)
  const rows = [], sets = new Map(), nodes = new Map(), events = new Map()
  const set = (table, id, patch) => { const key = `${table} ${id}`; sets.set(key, { table, id, set: { ...sets.get(key)?.set, ...patch } }) }
  const h = {
    sql, dir, now, at, plan,
    /** The matter as it is with what was said here; null — none, or a folder. */
    async file(id) {
      if (!nodes.has(id)) nodes.set(id, nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [String(id ?? '')]))[0]))
      const n = nodes.get(id)
      return n?.kind === 'file' ? n : null
    },
    /** Its events, the oldest first — live objects: `eventIs` changes them in place. */
    async events(matter) {
      if (!events.has(matter)) events.set(matter, (await sql('SELECT * FROM tg_events WHERE matter = ? ORDER BY created_at, rowid', [matter])).map(eventRow))
      return events.get(matter)
    },
    /** Many matters read at once, so that a look over all of them is two questions and not two for each. */
    async load(files) {
      const fresh = files.filter((f) => !events.has(f.id)).map((f) => f.id)
      for (const f of files) { if (!nodes.has(f.id)) nodes.set(f.id, f); if (!events.has(f.id)) events.set(f.id, []) }
      for (let i = 0; i < fresh.length; i += 400) {
        const ids = fresh.slice(i, i + 400)
        for (const r of await sql(`SELECT * FROM tg_events WHERE matter IN (${marks(ids.length)}) ORDER BY created_at, rowid`, ids)) events.get(r.matter).push(eventRow(r))
      }
    },
    /** A new event of this matter. → it */
    async event(file, e) {
      const row = { id: e.id ?? newId(), matter: file.id, branch: null, lead: false, state: 'open', entry: null, mode: null, words: null, what: null, minutes: null, wait: null, place: null, fixed: false, next: null, created_at: at, updated_at: at, ended_at: null, ...e, title: String(e.title).slice(0, 300) }
      const list = await h.events(file.id)
      const had = list.find((x) => x.id === row.id)
      if (had) return had
      list.push(row)
      rows.push({ table: 'events', row })
      return row
    },
    eventIs(ev, patch) {
      const p = Object.fromEntries(Object.entries(patch).filter(([k, v]) => !same(ev[k] ?? null, v ?? null)))
      if (!Object.keys(p).length) return
      Object.assign(p, { updated_at: at })
      Object.assign(ev, p)
      set('events', ev.id, p)
    },
    /** One line of the matter's history (or a planned one, the copy of an event the screens read); the matter's card moves with it. → its id */
    async record(file, input) {
      const row = await recordRow(sql, file.id, input, input.at ?? at)
      rows.push({ table: 'records', row })
      await h.touch(file, row.at)
      return row.id
    },
    /** A planned row moves with its event. */
    async mark(file, id, patch) { set('records', id, patch); await h.touch(file, at) },
    matterIs(file, patch) {
      const p = { ...patch, updated_at: Math.max(at, file.updated_at + 1) }
      Object.assign(file, p)
      set('matters', file.id, p)
    },
    /** Something came into the matter: it and the folders above it stand by this moment in the lists. */
    async touch(file, when) {
      h.matterIs(file, { last_event: Math.max(file.last_event ?? 0, when) })
      for (let id = file.parent, i = 0; id && i < 32; i++) {
        if (!nodes.has(id)) nodes.set(id, nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [id]))[0]))
        const f = nodes.get(id)
        if (!f) break
        if (f.last_event < when) { f.last_event = when; set('matters', f.id, { last_event: when }) }
        id = f.parent
      }
    },
    /** A row beside these — a reminder by place, where a record happened. */
    also(table, row) { rows.push({ table, row }) },
    alsoIs(table, id, patch) { set(table, id, patch) },
    /** How much was said so far. */
    count: () => rows.length + sets.size,
    /** All of it as it will be kept, or null — nothing changed. */
    deeds() {
      const put = plan.schedules.filter((s) => before.get(s.id) !== JSON.stringify(s)), left = new Set(plan.schedules.map((s) => s.id))
      const drop = [...before.keys()].filter((id) => !left.has(id)), calendar = JSON.stringify(plan) === was ? null : { put, drop }
      return calendar || rows.length || sets.size ? { ...(calendar ? { calendar } : {}), rows, sets: [...sets.values()] } : null
    },
  }
  return h
}

/** The deeds done — once or again, the end is the same. */
async function act(sql, dir, { calendar, rows = [], sets = [] }) {
  if (calendar) {
    const plan = readSchedule(dir), gone = new Set(calendar.drop), was = JSON.stringify(plan), at = new Map(plan.schedules.map((s, i) => [s.id, i]))
    for (const s of calendar.put) if (at.has(s.id)) plan.schedules[at.get(s.id)] = s; else plan.schedules.push(s)
    plan.schedules = plan.schedules.filter((s) => !gone.has(s.id))
    if (JSON.stringify(plan) !== was) saveSchedule(dir, plan)
  }
  for (const { table, row } of rows) { const keys = Object.keys(row); await sql(`INSERT OR IGNORE INTO ${TABLES[table]} (${keys.join(', ')}) VALUES (${marks(keys.length)})`, keys.map((k) => cell(row[k]))) }
  for (const { table, id, set } of sets) { const keys = Object.keys(set); await sql(`UPDATE ${TABLES[table]} SET ${keys.map((k) => (table === 'matters' && RISES.has(k) ? `${k} = MAX(${k}, ?)` : `${k} = ?`)).join(', ')} WHERE id = ?`, [...keys.map((k) => cell(set[k])), id]) }
}

/** What was kept and not finished — first of all, in its own order. One that fails again and again is set aside aloud: it must not hold every other. */
async function finish(sql, dir) {
  const owed = await sql("SELECT id, kind, deeds, tries FROM tg_facts WHERE state = 'new' AND deeds IS NOT NULL ORDER BY at, rowid", [])
  for (const f of owed) {
    try { await act(sql, dir, JSON.parse(f.deeds)) } catch (e) {
      const stuck = f.tries + 1 >= TRIES
      await sql('UPDATE tg_facts SET tries = ?, state = ?, why = ? WHERE id = ?', [f.tries + 1, stuck ? 'stuck' : 'new', String(e?.message ?? e).slice(0, 300), f.id])
      if (!stuck) throw e
      console.error(`[engine] the fact ${f.id} (${f.kind}) is set aside after ${TRIES} tries: ${String(e?.message ?? e).slice(0, 200)}`)
      continue
    }
    await sql("UPDATE tg_facts SET state = 'done' WHERE id = ?", [f.id])
  }
  return owed.length
}

/** The element's minute, a server's start: whatever a stop left half done is finished. → how many */
export const finishOwed = (sql, dir) => withHand(dir, () => finish(sql, dir))

/**
 * Something happened. `id` — a fact that may come twice (a press, a minute of the clock) names itself: the second time nothing is done and the first answer
 * comes back with `again: true`.
 * @template T
 * @param {Sql} sql @param {string} dir — the element's folder (its calendar)
 * @param {{ id?: string, kind: string, matter?: string | null, data?: Record<string, unknown>, now?: Date }} fact
 * @param {(h: Awaited<ReturnType<typeof draftOf>>) => Promise<T> | T} decide
 * @returns {Promise<T & { again?: true }>}
 */
export async function tell(sql, dir, { id, kind, matter = null, data = {}, now = new Date() }, decide) {
  return withHand(dir, async () => {
    await finish(sql, dir)
    if (id) {
      const had = (await sql('SELECT answer FROM tg_facts WHERE id = ?', [id]))[0]
      if (had) return { ...JSON.parse(had.answer ?? '{}'), again: true }
    }
    const h = await draftOf(sql, dir, now)
    const answer = await decide(h), deeds = h.deeds()
    if (!deeds && !id) return answer
    const fact = id ?? newId()
    await sql('INSERT INTO tg_facts (id, matter, kind, data, at, deeds, answer) VALUES (?, ?, ?, ?, ?, ?, ?)', [fact, matter, kind, JSON.stringify(data), unixOf(now), JSON.stringify(deeds ?? {}), id ? JSON.stringify(answer ?? {}) : null])
    // from here on it HAS happened: a store that falls silent now only puts the end off, and the caller hears the truth
    try { await act(sql, dir, deeds ?? {}); await sql("UPDATE tg_facts SET state = 'done' WHERE id = ?", [fact]) } catch (e) { console.error(`[engine] the fact ${fact} (${kind}) is kept and will be finished at the next minute: ${String(e?.message ?? e).slice(0, 200)}`) }
    return answer
  })
}

/** Did this fact happen already. */
export const happened = async (sql, id) => Boolean((await sql('SELECT id FROM tg_facts WHERE id = ?', [id]))[0])

/** The calendar alone, no matter in it: an entry of the element's own, the minute to set off. `change` gets the plan and changes it, with no await. → what it gave */
export const editCalendar = (dir, change) => withHand(dir, () => {
  const plan = readSchedule(dir), was = JSON.stringify(plan), out = change(plan)
  if (JSON.stringify(plan) !== was) saveSchedule(dir, plan)
  return out
})
