// Samples of «Выполнено» on a day's screen and of the day in the phone's minutes (core steps 1006-2, 1006-4; npm run test:projects): a real
// calendar file and SQLite. Negative controls: a check, an entry of no matter, a second press, a closed matter change nothing. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { newEntry, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { armCheck } from '../projects/birth.mjs'
import { planNext, planStep } from '../projects/clock.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setState } from '../projects/threads.mjs'
import { dayOf } from './day.mjs'
import { dayDone } from './done.mjs'
import { zoneNow } from '../clock.mjs'
import { turnsOf } from '../clock-page.mjs'
import { wallBy } from '../clock-wall.mjs'
import { dotsOf, factsOf, inMinutes, nextAfter, openAt, ownAt, runsAt, stopBefore, stopsOf } from './shown.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const pad = (n) => String(n).padStart(2, '0')
// the presses carry the real time, as in life: the day is today, the minutes stand around now
const NOW = new Date(); NOW.setHours(12, 0, 0, 0)
const ISO = `${NOW.getFullYear()}-${pad(NOW.getMonth() + 1)}-${pad(NOW.getDate())}`
const WALL = wallBy(turnsOf(zoneNow())), SPAN = WALL.spanOf(ISO), minute = (at) => WALL.minuteIn(at, SPAN)
const MORNING = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 0, 1)

async function world(title = 'Анализы') {
  const dir = mkdtempSync(join(tmpdir(), 'day-done-')); dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql)
  const { id } = await addThread(sql, { project: 'health/analizy', title, text: title })
  const next = async (time, more = {}) => {
    const plan = readSchedule(dir)
    const r = await planNext(plan, await getNode(sql, id), { step: 'Забрать анализы', at: { start: ISO, time }, ...more }, { events: EVENTS, now: MORNING })
    saveSchedule(dir, plan); await setNext(sql, id, { step: 'Забрать анализы', entry: r.entry.id })
    return r.entry.id
  }
  return { dir, sql, id, next, press: (entry) => dayDone(sql, dir, { entry, from: SPAN.from, lang: 'ru', now: NOW }),
    rows: async () => (await dayOf(sql, readSchedule(dir), { ...SPAN, now: Math.floor(NOW.getTime() / 1000) })).matters.map((m) => [m.title, m.done]),
    doneAt: async () => (await dayOf(sql, readSchedule(dir), { ...SPAN, now: Math.floor(NOW.getTime() / 1000) })).matters.map((m) => m.doneAt),
    words: async () => (await listEvents(sql, id)).filter((e) => e.kind === 'decided').map((e) => e.text) }
}

test('a next step still ahead: closed at once, the day keeps it as done, its minute will not fire, the matter holds its check; a second press says so', async () => {
  const w = await world()
  const entry = await w.next('18:00', { minutes: 40 })
  assert.deepEqual(await w.press(entry), { ok: true, did: 'next', title: 'Анализы' })
  assert.deepEqual([await w.rows(), await w.words()], [[['Забрать анализы', true]], ['Выполнено: Забрать анализы']])
  const plan = readSchedule(w.dir)
  const file = await getNode(w.sql, w.id)
  assert.equal(plan.schedules.find((s) => s.id === entry).enabled, false)
  assert.ok(Number.isInteger(plan.schedules.find((s) => s.id === file.next_entry).check), 'a matter that is not closed holds a time')
  assert.deepEqual(await w.press(entry), { ok: true, did: null, why: 'done', title: 'Анализы' })
  assert.equal((await w.words()).length, 1)
})

test('a next step whose minute came: the reminder\'s own rule; a step on its own clock: done and off', async () => {
  const w = await world()
  assert.equal((await w.press(await w.next('09:30'))).did, 'next')
  assert.deepEqual(await w.rows(), [['Забрать анализы', true]])
  const s = await world()
  const plan = readSchedule(s.dir)
  const st = await planStep(plan, await getNode(s.sql, s.id), { text: 'Сдать кровь', at: { start: ISO, time: '15:00' } }, { events: EVENTS, now: MORNING })
  saveSchedule(s.dir, plan); await addEvent(s.sql, { thread: s.id, kind: 'said', text: 'Сдать кровь', id: st.stepId, status: 'planned', entry: st.entry.id })
  assert.equal((await s.press(st.entry.id)).did, 'step')
  assert.deepEqual(await s.rows(), [['Сдать кровь', true]])
})

test('a repeating one: this day only — once, and the repetition goes on', async () => {
  const w = await world('Зарядка')
  const entry = await w.next('08:00', { repeat: 'daily' })
  assert.deepEqual([(await w.press(entry)).did, (await w.press(entry)).why], ['today', 'done'])
  assert.deepEqual(await w.rows(), [['Забрать анализы', true]])
  assert.equal(readSchedule(w.dir).schedules.find((s) => s.id === entry).enabled, true)
})

test('1011-15: a closed row says when it was closed — a next step, a step on its own clock, a repeating one; an open one says nothing', async () => {
  const at = Math.floor(NOW.getTime() / 1000), near = (list) => list.map((t) => Number.isInteger(t) && Math.abs(t - at) < 86_400)
  const w = await world(), entry = await w.next('18:00')
  assert.deepEqual(await w.doneAt(), [undefined])
  await w.press(entry); assert.deepEqual(near(await w.doneAt()), [true])
  const s = await world(), plan = readSchedule(s.dir), st = await planStep(plan, await getNode(s.sql, s.id), { text: 'Сдать кровь', at: { start: ISO, time: '15:00' } }, { events: EVENTS, now: MORNING })
  saveSchedule(s.dir, plan); await addEvent(s.sql, { thread: s.id, kind: 'said', text: 'Сдать кровь', id: st.stepId, status: 'planned', entry: st.entry.id })
  await s.press(st.entry.id); assert.deepEqual(near(await s.doneAt()), [true])
  const r = await world('Зарядка'); await r.press(await r.next('08:00', { repeat: 'daily' })); assert.deepEqual(near(await r.doneAt()), [true])
})

test('negatives: a check, an entry of no matter, nothing at all — refused by name; a closed matter stays as it is', async () => {
  const w = await world()
  const check = await armCheck(w.sql, w.dir, await getNode(w.sql, w.id), NOW)
  await assert.rejects(w.press(check.id), (e) => e.code === 'check')
  const plan = readSchedule(w.dir); const own = newEntry(plan, { event: 'agent-task', name: 'Разбор', time: '20:00', start: ISO, repeat: 'once' }, { events: EVENTS, now: MORNING })
  plan.schedules.push(own); saveSchedule(w.dir, plan)
  await assert.rejects(w.press(own.id), (e) => e.code === 'no-entry')
  await assert.rejects(w.press('nothing'), (e) => e.code === 'no-entry')
  const entry = await w.next('18:00'); await setState(w.sql, w.id, 'done', 'готово')
  assert.deepEqual(await w.press(entry), { ok: true, did: null, why: 'done', title: 'Анализы' })
})

test('the phone\'s minutes: what began yesterday starts at zero, what ends tomorrow ends with the day; the tiles\' facts', () => {
  const at = (h, m = 0) => SPAN.from + Math.round((new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), h, m).getTime() / 1000 - SPAN.from))
  assert.deepEqual([minute(SPAN.from - 60), minute(at(9, 30)), minute(SPAN.to + 60)], [0, 570, 1440])
  const rows = [{ from: SPAN.from - 1800, to: at(1), done: true }, { from: at(9, 30), to: at(10), place: { name: 'x' } }, { from: at(23, 50), to: SPAN.to + 600, itself: true }, { from: at(8), to: at(8, 30), movedTo: SPAN.to }]
  assert.deepEqual(inMinutes(rows, minute).map((r) => [r.from, r.to]), [[0, 60], [570, 600], [1430, 1440], [480, 510]])
  const day = { matters: rows, timeless: [{ id: 'filter', done: false }, { id: 'asked', done: false, check: true }] }
  assert.deepEqual(factsOf(day, at(9, 40)), { own: 3, timed: 2, done: 1, itself: 1, next: { from: at(9, 30), to: at(10), on: true }, places: 1 })
  assert.equal(factsOf(day, at(9)).next.on, false)
  assert.deepEqual(factsOf({ matters: [], timeless: [] }, at(9)), { own: 0, timed: 0, done: 0, itself: 0, next: null, places: 0 })
})

test('the needle: the longest open matter needs the person, a closed one gives way, an agent\'s run and a moved one never; where a day opens', () => {
  const m = (id, from, to, more = {}) => ({ id, from, to, ...more })
  const rows = [m('review', 480, 490, { itself: true }), m('visit', 570, 600, { point: { lat: 1, lon: 1 } }), m('call', 575, 580), m('moved', 570, 700, { movedTo: 1 }), m('lunch', 750, 810, { point: { lat: 2, lon: 2 } }), m('same', 750, 760, { done: true })]
  assert.deepEqual([ownAt(rows, 576).id, ownAt(rows, 485), ownAt(rows, 650), ownAt(rows, 755).id], ['visit', null, null, 'lunch'])
  assert.equal(ownAt([m('a', 570, 600, { done: true }), m('b', 575, 580)], 577).id, 'b', 'the open one, though the closed one is longer')
  assert.equal(ownAt([m('a', 570, 600, { done: true })], 577).id, 'a', 'closed and alone — it stands, closed')
  assert.deepEqual([runsAt(rows[3], 600), runsAt(rows[1], 600), runsAt(rows[1], 570)], [false, false, true])
  assert.deepEqual([nextAfter(rows, 600).id, nextAfter(rows, 750)], ['lunch', null])
  assert.deepEqual([openAt(rows, 581), openAt(rows, null), openAt([rows[0]], null), openAt([], null)], [581, 570, 480, 540])
  assert.deepEqual(dotsOf(rows, (to) => to <= 600), [{ at: 570, past: true }, { at: 575, past: true }, { at: 750, past: false }])
  assert.deepEqual([stopsOf(rows).map((s) => s.id), stopBefore(rows, rows[4]).id, stopBefore(rows, rows[1])], [['visit', 'lunch'], 'visit', null])
})
