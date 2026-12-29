// Samples of the door reminder-done (node step 989-11; `npm run test:reminder-done`): «✅ Выполнено» by the entry's kind, a reminder
// settled in words, the follow's peek that writes nothing, and the refusals. A real SQLite in memory, the calendar in a temp folder.
// Exit code 1 on any miss.
import '../../../lib/cron/test-person.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { handle } from './reminder-done.mjs'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext } from '../../../lib/projects/threads.mjs'
import { planCheck, planNext, planStep } from '../../../lib/projects/clock.mjs'
import { newEntry, parseAt, readSchedule, saveSchedule, scheduleFileOf } from '../../../lib/cron/pen.mjs'
import { sqlOnFile } from '../../../lib/projects/store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'telegram-message', 'agent-task']
const NODE = { kind: 'node' }
const nowS = () => Math.floor(Date.now() / 1000)
// every minute is relative to the real clock (a fixed date turns red on a later day — the release runs these 3 days ahead)
const minute = (days, hhmm) => {
  const d = new Date(Date.now() + days * 86_400_000)
  const p = (n) => String(n).padStart(2, '0')
  return parseAt(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${hhmm}`)
}

/** A fresh element: its tables, its calendar, one matter «Забрать Аву и Лео» with a planned step at 15:30, one with a next step and one
 *  with a code's check. Every event of the set-up is moved 100 s into the past; `since` — 50 s ago, the moment the reminders came. */
async function element() {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  const dir = mkdtempSync(path.join(tmpdir(), 'reminder-done-'))
  const plan = readSchedule(dir)
  // written three days ago; the reminders fired two days ago — their entries are history now
  const ctx = { events: EVENTS, now: new Date(Date.now() - 3 * 86_400_000) }
  const kids = await addThread(sql, { project: 'family/school', title: 'Забрать Аву и Лео', text: 'Школа в Хайбери, ворота закрывают в 15:40' })
  const st = await planStep(plan, await getNode(sql, kids.id), { text: 'Пора забрать Аву и Лео', at: minute(-2, '15:30') }, ctx)
  // the same step also holds a minute ahead — «Выполнено» must switch it off
  const later = newEntry(plan, { event: 'node-notice', name: 'Пора забрать Аву и Лео', time: '15:30', start: minute(5, '15:30').start, repeat: 'once', project: 'family/school', thread: kids.id, step: st.stepId }, ctx)
  plan.schedules.push(later)
  await addEvent(sql, { id: st.stepId, thread: kids.id, kind: 'sent', text: 'Пора забрать Аву и Лео', status: 'planned', entry: st.entry.id })
  const tap = await addThread(sql, { project: 'home/repairs', title: 'Заменить главный кран воды', text: 'Кран течёт' })
  const nx = await planNext(plan, await getNode(sql, tap.id), { step: 'Позвонить сантехнику', at: minute(-2, '13:00') }, ctx)
  await setNext(sql, tap.id, { step: 'Позвонить сантехнику', entry: nx.entry.id })
  const box = await addThread(sql, { project: 'home/repairs', title: 'Ремонт выдвижного ящика', text: 'Ящик сломался' })
  const ck = planCheck(plan, box, { at: minute(-2, '10:00'), check: 0 }, ctx)
  await setNext(sql, box.id, { entry: ck.entry.id })
  saveSchedule(dir, plan)
  await sql('UPDATE tg_thread_events SET at = ?', [nowS() - 100])
  return { sql, dir, since: nowS() - 50, kids: kids.id, step: st.stepId, stepEntry: st.entry.id, laterEntry: later.id, tap: tap.id, nextEntry: nx.entry.id, box: box.id, checkEntry: ck.entry.id }
}
const call = (e, input, caller = NODE) => handle(input, caller, { sql: e.sql, dir: e.dir, lang: 'ru' })

test('a planned step: «Выполнено» marks the step done and switches off what of it can still fire', async () => {
  const e = await element()
  const r = await call(e, { entry: e.stepEntry, since: e.since })
  assert.equal(r.status, 200)
  assert.deepEqual(r.body, { ok: true, did: 'step', title: 'Забрать Аву и Лео' })
  assert.equal((await listEvents(e.sql, e.kids)).find((x) => x.id === e.step).status, 'done')
  const cal = readSchedule(e.dir).schedules
  assert.equal(cal.find((s) => s.id === e.laterEntry).enabled, false, 'the minute ahead of the done step is off')
  assert.notEqual(cal.find((s) => s.id === e.stepEntry).enabled, false, 'the fired minute stays as history')
  // a second tap: settled — nothing more is written
  const again = await call(e, { entry: e.stepEntry, since: e.since })
  assert.deepEqual(again.body, { ok: true, did: null, why: 'done', title: 'Забрать Аву и Лео' })
})

test('the file\'s next step: a decided step «Выполнено: …», no next step; the time stays the clock\'s', async () => {
  const e = await element()
  const r = await call(e, { entry: e.nextEntry, since: e.since })
  assert.deepEqual(r.body, { ok: true, did: 'next', title: 'Заменить главный кран воды' })
  const file = await getNode(e.sql, e.tap)
  assert.equal(file.next_step, null)
  assert.equal(file.next_entry, e.nextEntry, 'the entry stays — the safety line arms the next check (914)')
  const decided = (await listEvents(e.sql, e.tap)).filter((x) => x.kind === 'decided')
  assert.equal(decided.length, 1, 'one decided step')
  assert.match(decided[0].text, /^Выполнено: Позвонить сантехнику/)
  assert.equal(decided[0].status, 'done')
})

test('a check of the code: «Выполнено» on «Как продвигается…?» closes the matter and its clock', async () => {
  const e = await element()
  // the safety line re-armed the next check after the minute (914) — closing the matter must switch it off
  const plan = readSchedule(e.dir)
  const next = planCheck(plan, await getNode(e.sql, e.box), { at: minute(1, '10:00'), check: 1 }, { events: EVENTS })
  saveSchedule(e.dir, plan)
  await setNext(e.sql, e.box, { entry: next.entry.id })
  const r = await call(e, { entry: e.checkEntry, since: e.since })
  assert.deepEqual(r.body, { ok: true, did: 'file', title: 'Ремонт выдвижного ящика' })
  assert.equal((await getNode(e.sql, e.box)).state, 'done')
  assert.equal(readSchedule(e.dir).schedules.find((s) => s.id === next.entry.id).enabled, false, 'the re-armed check is off')
})

test('settled in words: a step said after the reminder → answered; a time named after it → moved; the code\'s own check → still due', async () => {
  const e = await element()
  await addEvent(e.sql, { thread: e.kids, kind: 'said', text: 'Клэр: я уже еду за детьми', status: 'done' })
  const plan = readSchedule(e.dir)
  const moved = await planNext(plan, await getNode(e.sql, e.tap), { step: 'Позвонить сантехнику завтра', at: minute(1, '09:00') }, { events: EVENTS })
  saveSchedule(e.dir, plan)
  await setNext(e.sql, e.tap, { step: 'Позвонить сантехнику завтра', entry: moved.entry.id })
  // NEGATIVE control: the safety line re-arms the box's check after its minute — the clock's own doing never settles the reminder
  const plan2 = readSchedule(e.dir)
  const box = await getNode(e.sql, e.box)
  const rearm = planCheck(plan2, box, { at: minute(1, '10:00'), check: 1 }, { events: EVENTS })
  saveSchedule(e.dir, plan2)
  await setNext(e.sql, e.box, { entry: rearm.entry.id })
  const before = readFileSync(scheduleFileOf(e.dir), 'utf8')
  const rows = (await e.sql('SELECT COUNT(*) AS n FROM tg_thread_events'))[0].n
  const r = await call(e, { peek: [{ entry: e.stepEntry, since: e.since }, { entry: e.nextEntry, since: e.since }, { entry: e.checkEntry, since: e.since }, { entry: 'gone-entry', since: e.since }] })
  assert.equal(r.status, 200)
  assert.deepEqual(r.body.peek, [
    { entry: e.stepEntry, due: false, why: 'answered' },
    { entry: e.nextEntry, due: false, why: 'moved' },
    { entry: e.checkEntry, due: true, why: null },
    { entry: 'gone-entry', due: false, why: 'gone' },
  ])
  // the peek writes nothing — the calendar byte for byte, the timeline row for row
  assert.equal(readFileSync(scheduleFileOf(e.dir), 'utf8'), before)
  assert.equal((await e.sql('SELECT COUNT(*) AS n FROM tg_thread_events'))[0].n, rows)
})

test('989-12: the tap is the person\'s word — words in the file or «не напоминай» never swallow it; a time named after it gives way', async () => {
  const e = await element()
  // answered: Claire wrote in the matter after the reminder — her tap still marks the step done
  await addEvent(e.sql, { thread: e.kids, kind: 'said', text: 'Клэр: я уже еду за детьми', status: 'done' })
  const a = await call(e, { entry: e.stepEntry, since: e.since })
  assert.deepEqual(a.body, { ok: true, did: 'step', title: 'Забрать Аву и Лео' })
  assert.equal((await listEvents(e.sql, e.kids)).find((x) => x.id === e.step).status, 'done')
  // quiet: «не напоминай про кран» — waiting, no next entry; the tap still records the step done
  await e.sql("UPDATE tg_nodes SET state = 'waiting', next_entry = NULL WHERE id = ?", [e.tap])
  const q = await call(e, { entry: e.nextEntry, since: e.since })
  assert.deepEqual(q.body, { ok: true, did: 'next', title: 'Заменить главный кран воды' })
  // NEGATIVE control — moved: a time named after the reminder is the newer word: nothing is written, the named minute stays
  const plan = readSchedule(e.dir)
  const named = await planNext(plan, await getNode(e.sql, e.box), { step: 'Купить новый ящик', at: minute(1, '09:00') }, { events: EVENTS })
  saveSchedule(e.dir, plan)
  await setNext(e.sql, e.box, { step: 'Купить новый ящик', entry: named.entry.id })
  const before = readFileSync(scheduleFileOf(e.dir), 'utf8')
  const m = await call(e, { entry: e.checkEntry, since: e.since })
  assert.deepEqual(m.body, { ok: true, did: null, why: 'moved', title: 'Ремонт выдвижного ящика' })
  assert.notEqual((await getNode(e.sql, e.box)).state, 'done')
  assert.equal(readFileSync(scheduleFileOf(e.dir), 'utf8'), before)
})

test('NEGATIVE: a neighbour, no `since`, a bad or unknown entry, a long peek, no body → refused, nothing written', async () => {
  const e = await element()
  const before = readFileSync(scheduleFileOf(e.dir), 'utf8')
  assert.equal((await call(e, { entry: e.stepEntry, since: e.since }, { kind: 'element', id: 'shop' })).status, 403)
  assert.equal((await call(e, { entry: e.stepEntry })).status, 400)
  assert.equal((await call(e, { entry: 'X; DROP', since: e.since })).status, 400)
  assert.equal((await call(e, { entry: 'no-such-entry', since: e.since })).status, 404)
  assert.equal((await call(e, { peek: Array.from({ length: 9 }, () => ({ entry: e.stepEntry, since: e.since })) })).status, 400)
  assert.equal((await call(e, { peek: [] })).status, 400)
  assert.equal((await call(e, null)).status, 400)
  assert.equal(readFileSync(scheduleFileOf(e.dir), 'utf8'), before)
  assert.equal((await listEvents(e.sql, e.kids)).find((x) => x.id === e.step).status, 'planned')
})

process.on('exit', (code) => console.log(code ? '===TEST_REMINDER_DONE_FAILED===' : '===TEST_REMINDER_DONE_OK==='))
