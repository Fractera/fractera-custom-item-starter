// Samples of the calendar's pen (core step 1036-3): whose hour an entry keeps, what stands in the file and what the element reads, who may move it, and what the entries of before become. A real file in a folder of
// its own; the zone of the process is turned as the server's minute clock turns it. Run: node lib/cron/pen.test.mjs
import { confirmClock, personDir } from './test-person.mjs'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, beforeEach, test } from 'node:test'
import { setClock, zoneNow } from '../clock.mjs'
import { dueAs } from '../day/leave.mjs'
import { occursOn } from './occurs.mjs'
import { distanceOf, lineOf, moveEntry, newEntry, passed, readSchedule, saveSchedule, scheduleFileOf } from './pen.mjs'
import { BEFORE, zonesOnce } from './zoned.mjs'

const VL = 'Asia/Vladivostok', NY = 'America/New_York', MAD = 'Europe/Madrid'
const dir = mkdtempSync(join(tmpdir(), 'pen-test-')), now = new Date('2026-12-29T12:00:00Z'), ctx = { events: ['node-notice'], now }, said = (more) => ({ event: 'node-notice', name: 'Позвонить', repeat: 'once', ...more })
after(() => rmSync(dir, { recursive: true, force: true }))
/** The person says where they are (null — nobody confirmed it), and the minute of the server hears it. */
const live = (tz, machine = MAD) => { process.env.TZ = machine; process.env.TZ_GIVEN = machine; confirmClock(personDir, tz); setClock() }
const inFile = () => JSON.parse(readFileSync(scheduleFileOf(dir), 'utf8'))
const keep = (...schedules) => saveSchedule(dir, { repeatsPaused: false, schedules })
beforeEach(() => { live(VL); mkdirSync(join(dir, 'data'), { recursive: true }); keep(); rmSync(join(dir, 'data', BEFORE), { force: true }) })

test('an hour is kept as it was said, with the zone they confirmed; a flight changes what is read, never what is kept', () => {
  const s = newEntry({ schedules: [] }, said({ time: '14:00', start: '2026-12-30' }), ctx)
  assert.deepEqual([s.start, s.time, s.tz, s.said], ['2026-12-30', '14:00', VL, undefined])
  keep(s)
  const file = readFileSync(scheduleFileOf(dir), 'utf8')
  live(NY)
  const [there] = readSchedule(dir).schedules
  assert.deepEqual([there.start, there.time, there.said.time], ['2026-12-29', '23:00', '14:00'])
  assert.match(lineOf(there), /2026-12-29 23:00 \(said as 2026-12-30 14:00 by Asia\/Vladivostok\)/)
  assert.equal(dueAs(there, new Date('2026-12-30T04:00:00Z')), 'time')
  assert.equal(dueAs(there, new Date('2026-12-30T19:00:00Z')), null, 'negative: 14:00 of New York')
  keep(there)
  assert.equal(readFileSync(scheduleFileOf(dir), 'utf8'), file, 'read and saved in another country — the file is the same to a letter')
})

test('nobody confirmed the clock: an hour is refused with what to do, a distance, a place and the code\'s own are taken', () => {
  live(null)
  const one = (more) => newEntry({ schedules: [] }, said(more), ctx)
  assert.throws(() => one({ time: '14:00', start: '2026-12-30' }), (e) => e.code === 'clock' && /npm run clock -- ask/.test(e.message))
  assert.throws(() => moveEntry({ ...one({ time: '10:00', start: '2026-12-30', ours: true }) }, { time: '14:00', start: '2026-12-30' }, now), { code: 'clock' })
  const two = one({ at: now.getTime() + distanceOf('2h') })
  assert.deepEqual([two.at, two.start, two.time, two.tz], ['2026-12-29T14:00:00.000Z', '2026-12-29', '15:00', MAD], 'the moment, and the wall of the machine beside it')
  assert.equal(one({ time: '10:00', start: '2027-01-05', of: 'Лондон', tz: 'Europe/London' }).time, '11:00')
  assert.equal('tz' in one({ time: '10:00', start: '2026-12-30', ours: true }), false)
})

test('«2h», «90m», «1h30m»; not a word, nothing, four days', () => {
  assert.deepEqual(['2h', '90m', '1h30m', '72h'].map(distanceOf), [7_200_000, 5_400_000, 5_400_000, 259_200_000])
  assert.deepEqual(['', null, '0m', 'soon', '96h', '2'].map(distanceOf), [null, null, null, null, null, null])
})

test('what is refused: a day that is not, a place without its zone, a zone nobody knows, a distance that repeats, a minute behind', () => {
  const bad = (more, why) => assert.throws(() => newEntry({ schedules: [] }, said(more), ctx), why)
  bad({ time: '14:00', start: '2027-02-30' }, /--start/)
  bad({ time: '14:00', start: '2027-01-05', of: 'Лондон' }, /takes both/)
  bad({ time: '14:00', start: '2027-01-05', tz: 'Europe/London' }, /takes both/)
  bad({ time: '14:00', start: '2027-01-05', of: 'Марс', tz: 'Mars/Base' }, /no zone/)
  bad({ at: now.getTime() + 60_000, repeat: 'daily' }, /one time/)
  bad({ time: '21:00', start: '2026-12-29' }, /already passed on the person's clock/) // 22:00 in Vladivostok, though the machine shows 13:00
  assert.equal(passed(newEntry({ schedules: [] }, said({ time: '22:30', start: '2026-12-29' }), ctx), now), false)
})

test('an hour of London every Monday evening: on today\'s wall it is Tuesday, and the day is asked by the days of London', () => {
  const s = newEntry({ schedules: [] }, said({ time: '20:00', start: '2027-01-04', repeat: 'weekly', of: 'Лондон', tz: 'Europe/London' }), ctx)
  assert.deepEqual([s.start, s.time], ['2027-01-05', '06:00'])
  assert.deepEqual([new Date(2027, 0, 5), new Date(2027, 0, 4)].map((d) => occursOn(s, d)), [true, false])
  assert.match(lineOf(s), /2027-01-05 06:00 \(20:00 of 2027-01-04 in «Лондон», Europe\/London\)/)
  keep(s)
  assert.deepEqual([inFile().schedules[0].start, inFile().schedules[0].time, inFile().schedules[0].tz, 'said' in inFile().schedules[0]], ['2027-01-04', '20:00', 'Europe/London', false])
})

test('moved by words, by a press, back to a day with no hour: the zone of the former place never stays', () => {
  const born = () => { live(VL); const s = newEntry({ schedules: [] }, said({ time: '14:00', start: '2026-12-30' }), ctx); keep(s); live(NY); return readSchedule(dir) }
  const after_ = (when) => { const plan = born(); moveEntry(plan.schedules[0], when, now); saveSchedule(dir, plan); return inFile().schedules[0] }
  const words = after_({ start: '2026-12-31', time: '09:00' })
  assert.deepEqual([words.start, words.time, words.tz, 'at' in words, 'said' in words], ['2026-12-31', '09:00', NY, false, false])
  const press = after_({ start: 'any', time: 'any', at: '2026-12-31T14:00:00.000Z' })
  assert.deepEqual([press.start, press.time, press.tz, press.at], ['2026-12-31', '09:00', NY, '2026-12-31T14:00:00.000Z'])
  const day = after_({ start: '2026-12-31', time: '10:00', ours: true })
  assert.deepEqual([day.start, day.time, 'tz' in day, 'at' in day], ['2026-12-31', '10:00', false, false])
})

test('moved to an hour of a place, and from then on by the clock of that place; moved again on their wall, it stays the place\'s', () => {
  live(MAD)
  const s = newEntry({ schedules: [] }, said({ time: '14:00', start: '2026-12-30' }), ctx)
  assert.equal(moveEntry(s, { start: '2027-01-05', time: '10:00', of: 'Лондон', tz: 'Europe/London' }, now), s)
  assert.deepEqual([s.start, s.time, s.tz, s.of, s.said.time, s.said.tz], ['2027-01-05', '11:00', MAD, 'Лондон', '10:00', 'Europe/London'])
  keep(s)
  assert.deepEqual([inFile().schedules[0].time, inFile().schedules[0].tz, 'said' in inFile().schedules[0]], ['10:00', 'Europe/London', false])
  live(VL)
  const plan = readSchedule(dir)
  assert.deepEqual([plan.schedules[0].start, plan.schedules[0].time], ['2027-01-05', '20:00'], 'the same moment on another wall')
  moveEntry(plan.schedules[0], { start: '2027-01-05', time: '21:00' }, now)
  saveSchedule(dir, plan)
  assert.deepEqual([inFile().schedules[0].time, inFile().schedules[0].tz, inFile().schedules[0].of], ['11:00', 'Europe/London', 'Лондон'])
  const press = newEntry({ schedules: [] }, { ...said({}), at: now.getTime() + 3_600_000 }, ctx) // an entry that was a moment becomes an hour of a place
  moveEntry(press, { start: '2027-01-05', time: '10:00', of: 'Лондон', tz: 'Europe/London' }, now)
  assert.deepEqual(['at' in press, press.time], [false, '20:00'])
  assert.throws(() => moveEntry(press, { start: '2027-01-05', time: '10:00', of: 'Лондон', tz: 'Mars/Base' }, now), /no zone/)
})

test('an entry nobody can read is left as it is, and the others are read', () => {
  writeFileSync(scheduleFileOf(dir), JSON.stringify({ schedules: [{ id: 'x', time: '14:00', start: '2026-12-30', repeat: 'once', tz: 'Mars/Base' }, null, { id: 'y', time: '14:00', start: '2026-12-30', repeat: 'once', tz: NY }] }))
  const plan = readSchedule(dir)
  assert.deepEqual([plan.schedules[0].tz, plan.schedules[1], plan.schedules[2].time], ['Mars/Base', null, '05:00'])
  saveSchedule(dir, plan)
  assert.equal(inFile().schedules.length, 3)
})

// ── the entries of before ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const OLD = [
  { id: 'matter', time: '05:00', repeat: 'once', start: '2026-12-30', enabled: true, thread: 'm1', event: 'node-notice' }, // 14:00 of Vladivostok, turned into Madrid's by the router
  { id: 'daily', time: '23:00', repeat: 'weekdays', start: '2026-12-20', enabled: true, thread: 'm2', event: 'node-notice' }, // 08:00 there, a Monday; a Sunday evening in Madrid
  { id: 'plain', time: '16:00', repeat: 'once', start: '2026-12-30', enabled: true, event: 'node-notice' }, // as it was said
  { id: 'check', time: '10:00', repeat: 'once', start: '2026-12-30', enabled: true, thread: 'm3', check: 0, event: 'node-notice' }, // the code's own hour
  { id: 'gone', time: '05:00', repeat: 'once', start: '2026-12-01', enabled: true, thread: 'm1', event: 'node-notice' },
]
test('the calendar of before: a matter\'s hour keeps its moment, a plain one is theirs, the code\'s follows them; once, with a copy beside it', async () => {
  writeFileSync(scheduleFileOf(dir), JSON.stringify({ repeatsPaused: false, schedules: OLD }))
  live(null)
  assert.equal(await zonesOnce(dir, { now }), null, 'nobody confirmed the clock: nothing changes')
  assert.equal(existsSync(join(dir, 'data', BEFORE)), false)
  live(VL)
  assert.deepEqual(await zonesOnce(dir, { now }), { at: now.toISOString(), was: MAD, ahead: 3 })
  assert.deepEqual(inFile().schedules.map((s) => [s.id, s.start, s.time, s.tz]), [['matter', '2026-12-30', '05:00', MAD], ['daily', '2026-12-21', '08:00', VL], ['plain', '2026-12-30', '16:00', VL], ['check', '2026-12-30', '10:00', undefined], ['gone', '2026-12-01', '05:00', MAD]])
  assert.deepEqual(readSchedule(dir).schedules.slice(0, 3).map((s) => `${s.start} ${s.time}`), ['2026-12-30 14:00', '2026-12-21 08:00', '2026-12-30 16:00'], 'on their wall')
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'data', BEFORE), 'utf8')).schedules, OLD)
  assert.equal(await zonesOnce(dir, { now }), null, 'never twice')
  assert.equal(zoneNow(), VL)
})
test('a computer at home, one clock: the hours stay to a letter and only get the name of their zone', async () => {
  writeFileSync(scheduleFileOf(dir), JSON.stringify({ repeatsPaused: false, schedules: OLD }))
  live('Europe/Paris')
  assert.equal((await zonesOnce(dir, { now })).ahead, 0)
  assert.deepEqual(inFile().schedules.map((s) => [s.start, s.time]), OLD.map((s) => [s.start, s.time]))
  assert.equal(existsSync(join(dir, 'data', BEFORE)), false)
})
