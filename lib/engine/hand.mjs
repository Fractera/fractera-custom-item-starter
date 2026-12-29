// THE ENGINE'S HAND (core step 1011-2; Roma, 2026-12-24, Telegram 4151: «стабильную автономную проактивную архитектуру»). Every change of an event, of a
// matter's state and of its hour goes through `tell`: 1) what follows is DECIDED on the calendar and the tables as they are at this very moment, nobody else
// writing (`lock.mjs`); 2) the fact and all its deeds are kept by ONE insert — before it nothing happened, after it everything will; 3) the deeds are done, and
// each may be done twice: a whole entry put under its id, a row under its id, a field set to a value counted already. The power off in the middle — the next one who
// takes the hand, the element's minute at the latest, finishes what is owed before anything new. 🔒 The data door takes one statement a call and has no transaction:
// this order is what stands in its place. ✗ Before it: the calendar first, the tables second, «roll back when they refuse» in 28 places — a stop between left an hour
// without its matter.
// A decider changes `h.plan` freely (the difference is what is kept) and says the rest by `h.*`; it throws — nothing is kept and nothing is done.
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { eraseTalk, saveMessage, settleChat } from '../chat/store.mjs'
import { newId, nodeOf, recordRow } from '../projects/threads.mjs'
import { withHand } from './lock.mjs'

/** @typedef {(text: string, params?: unknown[]) => Promise<Record<string, any>[]>} Sql */
const TRIES = 5
const unixOf = (d) => Math.floor(d.getTime() / 1000)
const marks = (n) => Array.from({ length: n }, () => '?').join(', ')
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
/** A row of tg_events → the event. */
export const eventRow = (r) => { if (!r) return null; let place = null; try { place = r.place ? JSON.parse(r.place) : null } catch { /* a broken place is no place */ } return { ...r, lead: Boolean(r.lead), fixed: Boolean(r.fixed), place } }
/** A row of tg_questions → the question. */
export const questionRow = (r) => { if (!r) return null; const read = (v, no) => { try { return JSON.parse(v ?? 'null') ?? no } catch { return no } }; return { ...r, about: read(r.about, null), buttons: read(r.buttons, []) } }
/** A row of tg_actions → the action. */
export const actionRow = (r) => { if (!r) return null; const read = (v) => { try { return JSON.parse(v ?? 'null') } catch { return null } }; return { ...r, input: read(r.input) ?? {}, result: read(r.result) } }
const cell = (v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v !== null && typeof v === 'object' ? JSON.stringify(v) : v)

const TABLES = { events: 'tg_events', records: 'tg_thread_events', matters: 'tg_nodes', near: 'tg_place_reminders', places: 'tg_event_places', asks: 'tg_day_asks', questions: 'tg_questions', facts: 'tg_facts', actions: 'tg_actions', people: 'tg_people', addresses: 'tg_addresses', forks: 'tg_forks', sides: 'tg_sides' }

/** A row of a branch with its side → the branch: `open` by the talk, `offer` — what they offer. */
const branchRow = (r) => { let offer = null; try { offer = JSON.parse(r.offer ?? 'null') } catch { /* a broken offer is none */ } return { ...r, offer, open: r.state === 'open' } }
/** Every branch of a matter's talk with its side. */
export async function readBranches(sql, matter) {
  await ensureChatTables(sql)
  return (await sql('SELECT s.fork, s.address, s.party, s.offer, s.wrote, s.refused, s.told, s.visit, b.id, b.title, b.parent, b.state, b.reason FROM chat_branches b LEFT JOIN tg_sides s ON s.id = b.id WHERE b.chat_id = ? ORDER BY b.at, b.rowid', [matter])).map(branchRow)
}

/** These only grow: a plain record may come into the matter between the decision and the deed. */
const RISES = new Set(['last_event', 'updated_at'])

/** What a decider sees and says. Everything it reads through `h` already holds what it has said before. */
async function draftOf(sql, dir, now) {
  const plan = readSchedule(dir), was = JSON.stringify(plan), before = new Map(plan.schedules.map((s) => [s.id, JSON.stringify(s)])), at = unixOf(now)
  let erase = null
  const rows = [], sets = new Map(), nodes = new Map(), events = new Map(), questions = new Map(), actions = new Map(), forks = new Map(), branches = new Map(), says = [], later = new Set()
  const set = (table, id, patch) => { const key = `${table} ${id}`; sets.set(key, { table, id, set: { ...sets.get(key)?.set, ...patch } }) }
  const h = {
    sql, dir, now, at, plan,
    /** The matter as it is with what was said here; null — none, or a folder. */
    async file(id) {
      if (!nodes.has(id)) nodes.set(id, nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [String(id ?? '')]))[0]))
      const n = nodes.get(id)
      return n?.kind === 'file' ? n : null
    },
    /** A matter is born inside this fact, under an id known before it (core step 1011-6): the same fact twice bears one. → it */
    async bear({ id, project, title }) {
      const had = await h.file(id)
      if (had) return had
      const row = { id, project, parent: null, kind: 'file', title: String(title).replace(/\s+/g, ' ').trim().slice(0, 200), state: 'open', summary: '', created_at: at, updated_at: at, last_event: at }
      nodes.set(id, nodeOf(row))
      rows.push({ table: 'matters', row })
      return nodes.get(id)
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
    /** The questions of a matter that stand open — live objects, as its events. */
    async questions(matter) {
      if (!questions.has(matter)) questions.set(matter, (await sql("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open' ORDER BY created_at, rowid", [matter])).map(questionRow))
      return questions.get(matter).filter((q) => q.state === 'open')
    },
    /** What was answered in this matter already, the oldest first — with what is answered in this very fact. */
    async answers(matter) {
      const kept = (await sql("SELECT * FROM tg_questions WHERE matter = ? AND state = 'answered' ORDER BY created_at, rowid", [matter])).map(questionRow)
      await h.questions(matter)
      return [...kept, ...questions.get(matter).filter((q) => q.state === 'answered' && !kept.some((k) => k.id === q.id))]
    },
    async question(file, q) {
      await h.questions(file.id)
      const row = { id: newId(), matter: file.id, about: null, buttons: [], state: 'open', answer: null, entry: null, show_at: at, shown: 0, live: 0, tidy: 0, created_at: at, done_at: null, ...q }
      questions.get(file.id).push(row)
      rows.push({ table: 'questions', row })
      return row
    },
    /** What is done in the events of this matter — live objects, as its events. */
    async actions(matter) {
      if (!actions.has(matter)) actions.set(matter, (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [matter])).map(actionRow))
      return actions.get(matter)
    },
    async action(file, a) {
      const row = { id: newId(), matter: file.id, branch: null, event: null, tool: 'person', input: {}, gives: 'none', state: 'ready', allowed: null, round: 0, fails: 0, look_at: null, until: null, result: null, why: null, created_at: at, updated_at: at, ended_at: null, ...a }
      ;(await h.actions(file.id)).push(row)
      rows.push({ table: 'actions', row })
      return row
    },
    actionIs(a, patch) { const p = { ...patch, updated_at: at }; Object.assign(a, p); set('actions', a.id, p) },
    /** Where this matter goes several ways, the oldest first — live objects. */
    async forks(matter) {
      if (!forks.has(matter)) forks.set(matter, await sql('SELECT * FROM tg_forks WHERE matter = ? ORDER BY created_at, rowid', [matter]))
      return forks.get(matter)
    },
    async fork(file, f) {
      const row = { id: newId(), matter: file.id, branch: null, event: null, action: null, finish: 'one', state: 'open', chosen: null, why: null, created_at: at, updated_at: at, ...f }
      ;(await h.forks(file.id)).push(row)
      rows.push({ table: 'forks', row })
      return row
    },
    forkIs(f, patch) { const p = { ...patch, updated_at: at }; Object.assign(f, p); set('forks', f.id, p) },
    /** Every branch of this matter's talk, at any depth, with its side where the engine opened it — live objects. */
    async branches(matter) {
      if (!branches.has(matter)) {
        branches.set(matter, await readBranches(sql, matter))
      }
      return branches.get(matter)
    },
    /** New branches of one fork, opened by one message of the feed they stand in. → them */
    async branchesOpen(file, fork, text, list) {
      const all = await h.branches(file.id), out = []
      for (const { title, parties = [], ...side } of list) {
        const row = { id: newId(), matter: file.id, fork: fork.id, address: null, party: null, offer: null, wrote: false, refused: false, told: null, visit: null, created_at: at, updated_at: at, ...side }
        rows.push({ table: 'sides', row })
        out.push({ ...row, title: String(title).slice(0, 120), parties: parties.map((p) => String(p).slice(0, 80)).slice(0, 12), parent: fork.branch, state: 'open', open: true, reason: null })
      }
      all.push(...out)
      h.message(file, { text, branch: fork.branch, data: out.map((b) => ({ type: 'data-branch', data: { id: b.id, title: b.title, parties: b.parties, parent: b.parent } })) })
      return out
    },
    sideIs(b, patch) { const p = { ...patch, updated_at: at }; Object.assign(b, p); set('sides', b.id, p) },
    /** The branch is closed or opened again — a message of its own in it, as by the person's hand. */
    branchIs(file, b, state, why = null) {
      if (b.state === state) return
      Object.assign(b, { state, open: state === 'open', reason: why })
      h.message(file, { branch: b.id, data: [{ type: 'data-branch-state', data: { branch: b.id, state, reason: why ? String(why).slice(0, 400) : null } }] })
    },
    /** A line of the matter's talk; `party` — an outside person's words, relayed; `person` — their own words, said in the general chat: `{ tg, msg }`. */
    message(file, { text = '', branch = null, party = null, person = null, data = [] }) {
      says.push({ chat: file.id, message: { id: newId(), role: party || person ? 'user' : 'assistant', parts: [...(text ? [{ type: 'text', text: String(text).slice(0, 4000) }] : []), ...data],
        metadata: { at: now.getTime() + says.length, ...(person?.msg ? { feedMsg: person.msg } : {}), via: party ? 'relay' : person ? 'telegram' : 'node', author: person ? `person:telegram${person.tg ? `-${person.tg}` : ''}` : party ? `party:${String(party).replace(/\s+/g, ' ').slice(0, 80)}` : 'node', ...(branch ? { branch } : {}) } } })
    },
    /** Something that must be thought over after this fact: a fact of its own, kept with it. */
    later(file, { id = newId(), kind, data = {} }) { rows.push({ table: 'facts', row: { id, matter: file.id, kind, data, at } }); later.add(file.id) },
    thinking: (matter) => later.has(matter),
    questionIs(q, patch) { Object.assign(q, patch); set('questions', q.id, patch) },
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
    /** A matter goes whole, or what is still owed for one that went (`erase.mjs`): { matter, words, debt, owes }. */
    erase(what) { erase = what },
    /** How much was said so far. */
    count: () => rows.length + sets.size + says.length + (erase ? 1 : 0),
    /** core step 1016 (Roma, Telegram 4778): whose questions this fact answers — the matters it closed, cancelled or made quiet, and those that got another hour or a place. Read from what is said here, so whichever road
     *  led to it — a key, words, a minute's button, an agent's command — none can forget it. The code's own check and the hour of a question are nobody's deed. */
    settled() {
      const out = new Map(), put = (matter, did, to = null) => out.set(matter, { matter, at: now.getTime(), did, ...(to ? { to } : {}) })
      for (const { table, row } of rows) if (table === 'near' && row.kind === 'plan' && row.thread) put(row.thread, 'moved')
      for (const s of plan.schedules) {
        const had = before.has(s.id) ? JSON.parse(before.get(s.id)) : null
        if (!s.thread || s.ask || Number.isInteger(s.check) || s.enabled === false || (had && had.start === s.start && had.time === s.time)) continue
        const [y, m, d] = s.start.split('-').map(Number), [hh, mi] = s.time.split(':').map(Number)
        put(s.thread, 'moved', s.timeless ? null : new Date(y, m - 1, d, hh, mi).getTime())
      }
      for (const { table, id, set: is } of sets.values()) {
        if (table !== 'matters' || !is.state) continue
        const did = { done: 'closed', cancelled: 'cancelled' }[is.state] ?? (is.state === 'waiting' && is.next_entry === null ? 'quiet' : null)
        if (did) put(id, did)
      }
      return [...out.values()]
    },
    /** All of it as it will be kept, or null — nothing changed. */
    deeds() {
      const put = plan.schedules.filter((s) => before.get(s.id) !== JSON.stringify(s)), left = new Set(plan.schedules.map((s) => s.id))
      const drop = [...before.keys()].filter((id) => !left.has(id)), calendar = JSON.stringify(plan) === was ? null : { put, drop }, settled = h.settled()
      return calendar || rows.length || sets.size || says.length || erase ? { ...(calendar ? { calendar } : {}), rows, sets: [...sets.values()], ...(says.length ? { says } : {}), ...(settled.length ? { settled } : {}), ...(erase ? { erase } : {}) } : null
    },
  }
  return h
}

/** Every table a matter stands in, by the column that names it. A new table of the element with a matter's id is a line here: `erase.test.mjs` reads the schema and refuses one that is forgotten. */
export const OF_MATTER = { tg_events: 'matter', tg_questions: 'matter', tg_actions: 'matter', tg_forks: 'matter', tg_sides: 'matter', tg_thread_events: 'thread', tg_event_media: 'thread', tg_event_places: 'thread', tg_place_reminders: 'thread', tg_place_asks: 'thread', tg_node_covers: 'node', tg_matter_drafts: 'file', tg_facts: 'matter' }
/** A matter's rows go. First of all the debt of what lives outside is written down, last of all the matter itself: a stop between finds everything again. */
async function eraseRows(sql, { matter, words = [], debt, owes }) {
  const at = unixOf(new Date())
  if (owes) await sql('INSERT INTO tg_mirror (key, value, at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [debt, JSON.stringify(owes), at])
  await sql('DELETE FROM tg_artifact_media WHERE artifact IN (SELECT id FROM tg_artifacts WHERE thread = ?)', [matter])
  for (const t of ['tg_artifact_pages', 'tg_artifact_articles']) await sql(`DELETE FROM ${t} WHERE artifact IN (SELECT id FROM tg_artifacts WHERE thread = ?)`, [matter])
  await sql('DELETE FROM tg_artifacts WHERE thread = ?', [matter])
  for (const [t, by] of Object.entries(OF_MATTER)) await sql(`DELETE FROM ${t} WHERE ${by} = ?`, [matter])
  await ensureChatTables(sql)
  await eraseTalk(sql, { chat: matter, words })
  // facts of no matter keep what followed from them: done, their deeds are never read again, and this matter's words stand in some with no id beside them (✗ 24 December, on the bench: its title in what a question had «shown»)
  await sql("UPDATE tg_facts SET deeds = '{}' WHERE state = 'done' AND matter IS NULL AND deeds IS NOT NULL", [])
  await sql("UPDATE tg_facts SET deeds = '{}', answer = NULL WHERE state = 'done' AND (deeds LIKE ? OR answer LIKE ?)", [`%${matter}%`, `%${matter}%`])
  await sql('DELETE FROM tg_day_asks WHERE data LIKE ? OR key LIKE ?', [`%${matter}%`, `%${matter}%`])
  await sql('DELETE FROM tg_nodes WHERE id = ?', [matter])
  if (!owes) await sql('DELETE FROM tg_mirror WHERE key = ?', [debt])
}

/** The deeds done — once or again, the end is the same. */
async function act(sql, dir, { calendar, rows = [], sets = [], says = [], settled = [], erase = null }) {
  if (erase) await eraseRows(sql, erase)
  if (calendar) {
    const plan = readSchedule(dir), gone = new Set(calendar.drop), was = JSON.stringify(plan), at = new Map(plan.schedules.map((s, i) => [s.id, i]))
    for (const s of calendar.put) if (at.has(s.id)) plan.schedules[at.get(s.id)] = s; else plan.schedules.push(s)
    plan.schedules = plan.schedules.filter((s) => !gone.has(s.id))
    if (JSON.stringify(plan) !== was) saveSchedule(dir, plan)
  }
  for (const { table, row } of rows) { const keys = Object.keys(row); await sql(`INSERT OR IGNORE INTO ${TABLES[table]} (${keys.join(', ')}) VALUES (${marks(keys.length)})`, keys.map((k) => cell(row[k]))) }
  for (const { table, id, set } of sets) { const keys = Object.keys(set); await sql(`UPDATE ${TABLES[table]} SET ${keys.map((k) => (table === 'matters' && RISES.has(k) ? `${k} = MAX(${k}, ?)` : `${k} = ?`)).join(', ')} WHERE id = ?`, [...keys.map((k) => cell(set[k])), id]) }
  // the talk has one door (`lib/chat/store.mjs`): a message under its own id, the same one twice is one, and the branches' index is written after it again
  if (says.length) { await ensureChatTables(sql); for (const { chat, message } of says) await saveMessage(sql, chat, message) }
  for (const s of settled) await settleChat(sql, s.matter, s)
}

/** Done; the deeds of an erasing are forgotten with it — they were the last place that knew the matter's id. */
const DONE = "UPDATE tg_facts SET state = 'done', deeds = CASE WHEN kind IN ('erase', 'swept') THEN '{}' ELSE deeds END WHERE id = ?"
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
    await sql(DONE, [f.id])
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
    return conclude(sql, dir, now, decide, { kind, always: Boolean(id), keep: (fact, deeds, answer) => sql('INSERT INTO tg_facts (id, matter, kind, data, at, deeds, answer) VALUES (?, ?, ?, ?, ?, ?, ?)', [fact, matter, kind, JSON.stringify(data), unixOf(now), deeds, id ? answer : null]), fact: id ?? newId() })
  })
}

/** What follows is decided, kept by one write (`keep`), then done. Inside the hand. */
async function conclude(sql, dir, now, decide, { fact, kind, always, keep }) {
  const h = await draftOf(sql, dir, now)
  const answer = await decide(h), deeds = h.deeds()
  if (!deeds && !always) return answer
  await keep(fact, JSON.stringify(deeds ?? {}), JSON.stringify(answer ?? {}))
  // from here on it HAS happened: a store that falls silent now only puts the end off, and the caller hears the truth
  try { await act(sql, dir, deeds ?? {}); await sql(DONE, [fact]) } catch (e) { console.error(`[engine] the fact ${fact} (${kind}) is kept and will be finished at the next minute: ${String(e?.message ?? e).slice(0, 200)}`) }
  return answer
}

// ── 1011-3: A FACT THAT MUST BE THOUGHT OVER. The thinking takes seconds or waits for hours (the account's limit), so it is never done in the hand: the fact is kept with nothing
// decided (`keepFact`), taken by one who thinks (`takeFact`: a lease, the facts of a matter in their order), and decided in the hand like any other (`settleFact`).
/** Longer than any thought lives: a process that died thinking gives its fact back. */
const LEASE = 120
/** Kept, nothing decided. The same id twice is one fact. → { id, again? } */
export const keepFact = (sql, dir, { id = newId(), kind, matter = null, data = {}, now = new Date() }) => withHand(dir, async () => {
  if ((await sql('SELECT id FROM tg_facts WHERE id = ?', [id]))[0]) return { id, again: true }
  await sql('INSERT INTO tg_facts (id, matter, kind, data, at) VALUES (?, ?, ?, ?, ?)', [id, matter, kind, JSON.stringify(data), unixOf(now)])
  return { id }
})
/** The oldest one that may be thought over now, leased to the caller; one that waits holds the later ones of its matter. → the fact or null */
export const takeFact = (sql, dir, now = new Date()) => withHand(dir, async () => {
  await finish(sql, dir)
  const at = unixOf(now), [f] = await sql(`SELECT * FROM tg_facts a WHERE state = 'new' AND deeds IS NULL AND (held IS NULL OR held <= ?) AND (lease IS NULL OR lease <= ?)
    AND NOT EXISTS (SELECT 1 FROM tg_facts b WHERE b.matter = a.matter AND b.state = 'new' AND b.deeds IS NULL AND b.rowid < a.rowid) ORDER BY at, rowid LIMIT 1`, [at, at])
  if (!f) return null
  await sql('UPDATE tg_facts SET lease = ? WHERE id = ?', [at + LEASE, f.id])
  return { ...f, data: JSON.parse(f.data), thought: f.thought ? JSON.parse(f.thought) : null }
})
/** What the model said is kept at once: a stop after it never asks, and never pays, again. */
export const keepThought = (sql, dir, id, thought) => withHand(dir, () => sql("UPDATE tg_facts SET thought = ? WHERE id = ? AND state = 'new'", [JSON.stringify(thought), id]))
/** It waits: the account's limit, a model that fell silent. `tries` counts the failures alone. */
export const holdFact = (sql, dir, id, { until, tries = 0, why }) => withHand(dir, () => sql("UPDATE tg_facts SET held = ?, lease = NULL, tries = ?, why = ? WHERE id = ? AND state = 'new'", [until, tries, String(why ?? '').slice(0, 300), id]))
/** What they waited for has come: they are thought over at the next turn, not at their minute. → how many */
export const freeFacts = (sql, dir, why) => withHand(dir, async () => {
  const [{ n }] = await sql("SELECT COUNT(*) AS n FROM tg_facts WHERE state = 'new' AND why = ?", [why])
  if (Number(n)) await sql("UPDATE tg_facts SET held = NULL WHERE state = 'new' AND why = ?", [why])
  return Number(n)
})
/** It is decided now, on what is there now. Somebody ended it meanwhile («стоп», another thinker) — null, nothing is done. */
export const settleFact = (sql, dir, f, decide, now = new Date()) => withHand(dir, async () => {
  await finish(sql, dir)
  const [row] = await sql('SELECT state, deeds FROM tg_facts WHERE id = ?', [f.id])
  if (row?.state !== 'new' || row.deeds) return null
  return conclude(sql, dir, now, decide, { fact: f.id, kind: f.kind, always: true, keep: (id, deeds, answer) => sql('UPDATE tg_facts SET deeds = ?, answer = ?, tries = 0 WHERE id = ?', [deeds, answer, id]) })
})

// ── 1011-4: AN ACTION IS DONE OUTSIDE THE HAND — a tool answers in seconds or in hours. It is taken by a lease, as a thought is, and whatever the tool says comes back as a fact.
/** The oldest action a tool must begin, be asked about or stop now. A ready one becomes «starting» with the same write: from here on its words may have gone out. `may` — is its hour
 *  here. → the action or null */
export const takeAction = (sql, dir, now, may) => withHand(dir, async () => {
  await finish(sql, dir)
  const at = unixOf(now), plan = readSchedule(dir)
  const rows = await sql("SELECT * FROM tg_actions WHERE tool != 'person' AND (state IN ('ready', 'starting', 'running', 'stopping') OR (state = 'done' AND look_at IS NOT NULL)) AND (look_at IS NULL OR look_at <= ?) ORDER BY created_at, rowid", [at])
  for (const r of rows) {
    if (r.state === 'ready' && !may(eventRow((await sql('SELECT * FROM tg_events WHERE id = ?', [r.event]))[0]), plan)) continue
    const state = r.state === 'ready' ? 'starting' : r.state
    await sql('UPDATE tg_actions SET state = ?, look_at = ? WHERE id = ? AND state = ?', [state, at + LEASE, r.id, r.state])
    return actionRow({ ...r, state })
  }
  return null
})
/** Its tool is asked again at this moment; `fails` — how many times in a row it did not answer. A letter that is done is looked after for a while: an answer may come late. */
export const lookLater = (sql, dir, id, { until, fails = 0 }) => withHand(dir, () => sql("UPDATE tg_actions SET look_at = ?, fails = ? WHERE id = ? AND state IN ('starting', 'running', 'stopping', 'done')", [until, fails, id]))

/** «Look now»: a tool says that the job of this key has ended. Whoever says it, only the tool itself is asked. → was there such an action at work */
export const lookNow = (sql, dir, key, now = new Date()) => withHand(dir, async () => {
  const [a] = await sql("SELECT id FROM tg_actions WHERE (state = 'running' OR (state = 'done' AND look_at IS NOT NULL)) AND (id = ? OR id || '-' || round = ?)", [key, key])
  if (a) await sql('UPDATE tg_actions SET look_at = ? WHERE id = ?', [unixOf(now), a.id])
  return Boolean(a)
})

// ── 1011-6: A QUESTION IS SHOWN ONCE — the command that heard the person and the server's minute may look at the same second.
const SHOWING = 60
/** The questions whose minute came and nobody saw yet, leased to the caller: one who died showing them gives them back in a minute. @param {{ live?: boolean }} [q] `live` — only those of a talk that goes on */
export const takeQuestions = (sql, dir, now = new Date(), { live = false } = {}) => withHand(dir, async () => {
  const at = unixOf(now), all = await sql(`SELECT * FROM tg_questions WHERE state IN ('open', 'news') AND shown = 0 AND show_at <= ?${live ? ' AND live = 1' : ''} ORDER BY created_at, rowid LIMIT 16`, [at])
  // the plans of one message are thought over side by side (1011-14): while one of them is on its way to the person, another matter's question waits, with its news
  const [going] = all.length ? await sql("SELECT matter FROM tg_questions WHERE state = 'open' AND live = 1 AND shown = 0 AND show_at > ? AND show_at <= ? LIMIT 1", [at, at + SHOWING]) : []
  const waits = new Set(going ? all.filter((r) => r.state === 'open' && r.live && r.matter !== going.matter).map((r) => r.matter) : []), rows = all.filter((r) => !waits.has(r.matter))
  if (rows.length) await sql(`UPDATE tg_questions SET show_at = ? WHERE shown = 0 AND id IN (${marks(rows.length)})`, [at + SHOWING, ...rows.map((r) => r.id)])
  return rows.map(questionRow)
})
/** One that was not shown after all may be shown from this moment on. */
export const giveQuestions = (sql, dir, ids, until) => withHand(dir, () => (ids.length ? sql(`UPDATE tg_questions SET show_at = ? WHERE shown = 0 AND id IN (${marks(ids.length)})`, [until, ...ids]) : []))

/** Did this fact happen already. */
export const happened = async (sql, id) => Boolean((await sql('SELECT id FROM tg_facts WHERE id = ?', [id]))[0])

/** The calendar alone, no matter in it: an entry of the element's own, the minute to set off. `change` gets the plan and changes it, with no await. → what it gave */
export const editCalendar = (dir, change) => withHand(dir, () => {
  const plan = readSchedule(dir), was = JSON.stringify(plan), out = change(plan)
  if (JSON.stringify(plan) !== was) saveSchedule(dir, plan)
  return out
})
