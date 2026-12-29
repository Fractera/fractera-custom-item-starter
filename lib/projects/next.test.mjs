// Samples of the next contact's two buttons (node step 917-8; npm run test:projects): a real SQLite in memory and a real calendar file in a
// temporary element folder — «Другое время» moves the file's own entry in place, keeping its words and mode, or gives way to a new entry
// after a fired one; «Не напоминать» switches every entry off and leaves the file quiet; each press is written as a decided step, which
// answers an unanswered reminder. Negative controls: a minute behind, a closed file and a missing one change nothing. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import { zoneNow } from '../clock.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { isQuiet, planCheck, planNext } from './clock.mjs'
import { closeFile, minuteOf, moveNext, NextRefused, OLD_QUIET, quietFile, quietWords, stateWords } from './next.mjs'
import { sqlOnFile } from './store.mjs'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setState } from './threads.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'telegram-message', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

/** A temporary element folder with its catalog and an empty calendar, a database in memory and one open file. */
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'next-test-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  // the matter was born on Saturday; the steps written by the presses carry the real time, as they do in life
  const { id } = await addThread(sql, { project: 'home/repairs', title: 'Починить сломанный ящик', text: 'Оторвалась стенка ящика', at: unix(SAT) })
  return { dir, sql, id }
}
const unix = (d) => Math.floor(d.getTime() / 1000)
const newest = async (sql, id) => (await listEvents(sql, id))[0]

// Sunday 2026-12-06 11:00 on this computer's clock; the check was set on Saturday for Monday 10:00
const SAT = new Date(2026, 11, 5, 20, 0)
const NOW = new Date(2026, 11, 6, 11, 0)

test('«Другое время» moves the file\'s own unfired entry in place: the same id, its words and mode, the new minute; the press is a decided step', async () => {
  const { dir, sql, id } = await world()
  const plan = readSchedule(dir)
  const r = await planNext(plan, await getNode(sql, id), { step: 'Спрошу: купил уголки и саморезы?', at: { start: '2026-12-07', time: '10:00' }, mode: 'work', say: 'Купил уголки?' }, { events: EVENTS, now: SAT })
  saveSchedule(dir, plan)
  await setNext(sql, id, { step: 'Спрошу: купил уголки и саморезы?', entry: r.entry.id })
  const to = new Date(2026, 11, 8, 18, 30)
  const m = await moveNext(sql, dir, id, unix(to), 'Другое время: вт, 8 дек., 18:30', NOW)
  assert.equal(m.moved, true)
  const [s] = readSchedule(dir).schedules
  assert.equal(s.id, r.entry.id, 'the entry keeps its id')
  assert.deepEqual([s.start, s.time], ['2026-12-08', '18:30'])
  assert.equal(s.event, 'agent-task', 'the mode stays')
  assert.equal(s.message, 'Купил уголки?', 'the words stay')
  assert.equal(s.saidAt, NOW.toISOString())
  const file = await getNode(sql, id)
  assert.equal(file.next_entry, r.entry.id)
  assert.equal(file.next_step, 'Спрошу: купил уголки и саморезы?')
  const last = await newest(sql, id)
  assert.equal(last.kind, 'decided')
  assert.equal(last.text, 'Другое время: вт, 8 дек., 18:30')
})

test('«Другое время» after a fired reminder: a new entry of the same next step and mode, the old one stays as history; the reminder is answered', async () => {
  const { dir, sql, id } = await world()
  const plan = readSchedule(dir)
  const r = await planNext(plan, await getNode(sql, id), { step: 'Спрошу, как продвигается', at: { start: '2026-12-06', time: '10:00' }, mode: 'nudge' }, { events: EVENTS, now: SAT })
  saveSchedule(dir, plan)
  await setNext(sql, id, { step: 'Спрошу, как продвигается', entry: r.entry.id })
  await addEvent(sql, { thread: id, kind: 'reminder', text: 'Как продвигается «Починить сломанный ящик»?', at: unix(NOW) - 3600 })
  assert.equal((await newest(sql, id)).kind, 'reminder', 'control: before the press the newest event is the unanswered reminder')
  const m = await moveNext(sql, dir, id, unix(new Date(2026, 11, 7, 9, 15)), 'Другое время: пн, 7 дек., 09:15', NOW)
  assert.equal(m.moved, false)
  const schedules = readSchedule(dir).schedules
  assert.equal(schedules.length, 2, 'the fired entry stays as history')
  const fresh = schedules.find((s) => s.id === m.entry.id)
  assert.notEqual(fresh.id, r.entry.id)
  assert.deepEqual([fresh.start, fresh.time, fresh.event, fresh.thread], ['2026-12-07', '09:15', 'node-notice', id])
  assert.equal((await getNode(sql, id)).next_entry, fresh.id)
  assert.equal((await newest(sql, id)).kind, 'decided', 'the press answers the reminder — the file is no longer late')
})

test('«Другое время» on a file with no next step words: a check at the person\'s minute', async () => {
  const { dir, sql, id } = await world()
  const m = await moveNext(sql, dir, id, unix(new Date(2026, 11, 9, 10, 0)), '', NOW)
  const [s] = readSchedule(dir).schedules
  assert.equal(s.id, m.entry.id)
  assert.equal(s.check, 0, 'a check entry')
  assert.equal((await getNode(sql, id)).next_entry, s.id)
  assert.equal((await newest(sql, id)).kind, 'said', 'no words — no step written')
})

test('«Не напоминать»: every entry of the file off, the file waits with no next entry — quiet; the press is its decided step', async () => {
  const { dir, sql, id } = await world()
  const plan = readSchedule(dir)
  const c = planCheck(plan, await getNode(sql, id), { at: { start: '2026-12-07', time: '10:00' }, check: 0 }, { events: EVENTS, now: SAT })
  saveSchedule(dir, plan)
  await setNext(sql, id, { entry: c.entry.id })
  const q = await quietFile(sql, dir, id, 'Больше не напоминать — до нового времени', SAT)
  assert.deepEqual(q.off, [c.entry.id])
  assert.equal(readSchedule(dir).schedules[0].enabled, false)
  const file = await getNode(sql, id)
  assert.equal(isQuiet(file), true)
  assert.equal(file.state, 'waiting')
  const last = await newest(sql, id)
  assert.deepEqual([last.kind, last.text], ['decided', 'Больше не напоминать — до нового времени'])
})

test('«Не напоминать» with no words keeps its step in the person\'s language (✗ 2026-12-22: English on a Russian row)', async () => {
  const ru = await world()
  await quietFile(ru.sql, ru.dir, ru.id, '', SAT, 'ru')
  assert.equal((await newest(ru.sql, ru.id)).text, quietWords('ru'))
  assert.match(quietWords('ru'), /^Без напоминаний/)
  const other = await world()
  await quietFile(other.sql, other.dir, other.id, '', SAT, 'de')
  assert.equal((await newest(other.sql, other.id)).text, quietWords('en'), 'a language without words gets English')
  assert.notEqual(quietWords('en'), OLD_QUIET, 'the old line is never written again')
  // negative: the person's own words are kept as they are, whatever the language
  const said = await world()
  await quietFile(said.sql, said.dir, said.id, 'не напоминай до весны', SAT, 'ru')
  assert.equal((await newest(said.sql, said.id)).text, 'не напоминай до весны')
})

test('a state with no words is said in the person\'s language; an unknown state or language never invents words', () => {
  assert.deepEqual(['open', 'waiting', 'done', 'cancelled'].map((s) => stateWords('ru', s)), ['в работе', 'ждёт ответа', 'готово', 'отменён'])
  assert.equal(stateWords('en-GB', 'done'), 'done')
  assert.equal(stateWords('de', 'cancelled'), 'cancelled', 'a language without words gets English')
  assert.equal(stateWords('ru', 'state: done'), '', 'negative: not a state — no words, setState keeps its own')
})

test('negative: a minute behind, a minute beyond two years, a closed file and a missing one change nothing', async () => {
  const { dir, sql, id } = await world()
  const plan = readSchedule(dir)
  const c = planCheck(plan, await getNode(sql, id), { at: { start: '2026-12-07', time: '10:00' }, check: 0 }, { events: EVENTS, now: SAT })
  saveSchedule(dir, plan)
  await setNext(sql, id, { entry: c.entry.id })
  const before = JSON.stringify(readSchedule(dir))
  const events = (await listEvents(sql, id)).length
  await assert.rejects(moveNext(sql, dir, id, unix(new Date(2026, 11, 6, 10, 59)), 'x', NOW), (e) => e instanceof NextRefused && e.code === 'past')
  await assert.rejects(moveNext(sql, dir, id, unix(new Date(2029, 0, 1, 10, 0)), 'x', NOW), (e) => e instanceof NextRefused && e.code === 'far')
  await assert.rejects(moveNext(sql, dir, 'nosuchfile0000', unix(new Date(2026, 11, 8, 10, 0)), 'x', NOW), (e) => e instanceof NextRefused && e.code === 'no-file')
  assert.equal(JSON.stringify(readSchedule(dir)), before, 'the calendar is as it was')
  assert.equal((await listEvents(sql, id)).length, events, 'no step was written')
  await setState(sql, id, 'done', 'Починил')
  await assert.rejects(moveNext(sql, dir, id, unix(new Date(2026, 11, 8, 10, 0)), 'x', NOW), (e) => e instanceof NextRefused && e.code === 'closed')
  await assert.rejects(quietFile(sql, dir, id, 'x'), (e) => e instanceof NextRefused && e.code === 'closed')
})

test('the minute of a press is the moment itself, its wall beside it (1036-3)', () => {
  const at = new Date(2026, 0, 2, 3, 4)
  assert.deepEqual(minuteOf(unix(at)), { at: at.toISOString(), start: '2026-01-02', time: '03:04', tz: zoneNow() })
})

test('990-2 «Закрыть»: the matter done — its entries off, state done, the press is its story\'s line; a closed or missing file refuses', async () => {
  const { dir, sql, id } = await world()
  const plan = readSchedule(dir)
  const c = planCheck(plan, await getNode(sql, id), { at: { start: '2026-12-07', time: '10:00' }, check: 0 }, { events: EVENTS, now: SAT })
  saveSchedule(dir, plan)
  await setNext(sql, id, { entry: c.entry.id })
  const r = await closeFile(sql, dir, id, 'Закрыто из утреннего разбора', SAT)
  assert.deepEqual(r.off, [c.entry.id])
  assert.equal(readSchedule(dir).schedules[0].enabled, false)
  const file = await getNode(sql, id)
  assert.equal(file.state, 'done')
  const last = await newest(sql, id)
  assert.deepEqual([last.kind, last.text], ['done', 'Закрыто из утреннего разбора'])
  // NEGATIVE: a second press, a missing file — refused, nothing written
  const events = (await listEvents(sql, id)).length
  await assert.rejects(closeFile(sql, dir, id, 'x', SAT), (e) => e instanceof NextRefused && e.code === 'closed')
  await assert.rejects(closeFile(sql, dir, 'nosuchfile0000', 'x', SAT), (e) => e instanceof NextRefused && e.code === 'no-file')
  assert.equal((await listEvents(sql, id)).length, events)
})
