// Samples of «Выполнено» on a day's screen and of the day in the phone's minutes (core steps 1006-2, 1006-4; npm run test:projects): a real
// calendar file and SQLite. Negative controls: a check, an entry of no matter, a second press, a closed matter change nothing. Exit code 1 on a miss.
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
import { factsOf, inMinutes, minuteIn, spanOf } from './shown.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const pad = (n) => String(n).padStart(2, '0')
// the presses carry the real time, as in life: the day is today, the minutes stand around now
const NOW = new Date(); NOW.setHours(12, 0, 0, 0)
const ISO = `${NOW.getFullYear()}-${pad(NOW.getMonth() + 1)}-${pad(NOW.getDate())}`
const SPAN = spanOf(ISO)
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
    const r = await planNext(sql, plan, id, { step: 'Забрать анализы', at: { start: ISO, time }, ...more }, { events: EVENTS, now: MORNING })
    saveSchedule(dir, plan); await setNext(sql, id, { step: 'Забрать анализы', entry: r.entry.id })
    return r.entry.id
  }
  return { dir, sql, id, next, press: (entry) => dayDone(sql, dir, { entry, from: SPAN.from, lang: 'ru', now: NOW }),
    rows: async () => (await dayOf(sql, readSchedule(dir), { ...SPAN, now: Math.floor(NOW.getTime() / 1000) })).matters.map((m) => [m.title, m.done]),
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
  const st = await planStep(s.sql, plan, s.id, { text: 'Сдать кровь', at: { start: ISO, time: '15:00' } }, { events: EVENTS, now: MORNING })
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
  assert.deepEqual([minuteIn(SPAN.from - 60, SPAN), minuteIn(at(9, 30), SPAN), minuteIn(SPAN.to + 60, SPAN)], [0, 570, 1440])
  const rows = [{ from: SPAN.from - 1800, to: at(1), done: true }, { from: at(9, 30), to: at(10), place: { name: 'x' } }, { from: at(23, 50), to: SPAN.to + 600, itself: true }, { from: at(8), to: at(8, 30), movedTo: SPAN.to }]
  assert.deepEqual(inMinutes(rows, SPAN).map((r) => [r.from, r.to]), [[0, 60], [570, 600], [1430, 1440], [480, 510]])
  assert.deepEqual(factsOf(rows, at(9, 40)), { own: 2, done: 1, next: at(9, 30), all: 4, places: 1 })
  assert.equal(factsOf([], at(9)).next, null)
})
