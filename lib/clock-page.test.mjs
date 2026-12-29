// 1036-5: a page counts no zone: what it draws from the turns is what the server counts by the zone itself.
import assert from 'node:assert/strict'
import test from 'node:test'
import { pageClock, turnsOf } from './clock-page.mjs'
import { dayOn, monthLater, monthOn, sayDay, wallBy } from './clock-wall.mjs'
import { momentAt, wallAt } from './cron/moment.cjs'
import table from './zones.json' with { type: 'json' }

const NOW = Date.parse('2026-12-29T17:00:00Z'), DAY = 86_400_000
const zones = Object.keys(table.names)

test('every zone of the planet: the wall, the day and the midnight of a page are the server\'s, on ordinary days and around every change of the clock', () => {
  let changes = 0
  for (const tz of zones) {
    const turns = turnsOf(tz, NOW), w = wallBy(turns), about = turns.slice(1).flatMap(([at]) => [at - 60_000, at, at + 60_000, at - DAY / 2, at + DAY / 2])
    changes += turns.length - 1
    for (const ms of [NOW, NOW - 200 * DAY, NOW + 200 * DAY, NOW - 700 * DAY, NOW + 700 * DAY, ...about]) {
      const real = wallAt(ms, tz)
      assert.deepEqual({ start: w.dayAt(ms), time: w.timeAt(ms) }, real, `${tz} ${new Date(ms).toISOString()}`)
      assert.equal(w.momentOf(real.start), momentAt(real.start, '00:00', tz), `${tz}: the midnight of ${real.start}`)
      assert.equal(w.momentOf(real.start, real.time), momentAt(real.start, real.time, tz), `${tz}: ${real.start} ${real.time}`)
    }
  }
  assert.ok(changes > 700, `${changes} changes of the clock looked at`)
})
test('the hour that does not exist and the hour that comes twice, in their own places', () => {
  const madrid = wallBy(turnsOf('Europe/Madrid', NOW)), beirut = wallBy(turnsOf('Asia/Beirut', NOW))
  assert.equal(new Date(madrid.momentOf('2027-03-28', '02:30')).toISOString(), '2027-03-28T01:00:00.000Z', 'jumped over: the first minute that is there')
  assert.equal(new Date(madrid.momentOf('2027-10-31', '02:30')).toISOString(), '2027-10-31T00:30:00.000Z', 'twice: the first')
  assert.equal(beirut.timeAt(beirut.momentOf('2027-03-28')), '01:00', 'a day that begins at one o\'clock')
  assert.deepEqual([madrid.spanOf('2027-03-28'), madrid.spanOf('2027-10-31')].map((s) => (s.to - s.from) / 3600), [23, 25])
})
test('a day in its minutes, the span of the dots, the words of a moment and of a day', () => {
  const w = wallBy(turnsOf('Asia/Vladivostok', NOW)), day = w.dayAt(NOW), s = w.spanOf(day)
  assert.equal(day, '2026-12-30', 'five in the evening of Greenwich is tomorrow there')
  assert.deepEqual([s.from - 1, s.from, NOW / 1000, s.to - 60, s.to].map((at) => w.minuteIn(at, s)), [0, 0, 180, 1439, 1440])
  assert.deepEqual(w.monthsOf(day), { from: w.momentOf('2026-11-01') / 1000, to: w.momentOf('2027-03-01') / 1000 })
  assert.deepEqual([monthOn('2026-01-31', -1), monthOn('2026-12-05', 3), dayOn('2026-12-31', 1), dayOn('2027-03-01', -1)], ['2025-12-01', '2027-03-01', '2027-01-01', '2027-02-28'])
  assert.deepEqual(['2026-12-29', '2026-12-31', '2027-01-31', '2028-01-31', '2027-03-31', '2027-02-28'].map(monthLater), ['2027-01-29', '2027-01-31', '2027-02-28', '2028-02-29', '2027-04-30', '2027-03-28'], 'a month that has no such date ends with its last')
  assert.equal(w.say(NOW, 'ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), '30 декабря в 03:00')
  assert.equal(sayDay('2027-01-02', 'ru', { weekday: 'long', day: 'numeric', month: 'long' }), 'суббота, 2 января')
})
test('beyond what it was told a page goes on by the nearest wall; told nothing, by Greenwich; and the server\'s own zone is the page\'s', () => {
  const w = wallBy(turnsOf('Europe/Madrid', NOW)), none = wallBy([])
  assert.deepEqual([w.offAt(NOW - 9 * 366 * DAY), w.offAt(NOW + 9 * 366 * DAY)], [60, 60])
  assert.equal(none.timeAt(NOW), '17:00'); assert.equal(none.momentOf('2026-12-29', '17:00'), NOW)
  const { tz, turns } = pageClock(NOW)
  assert.equal(turns, turnsOf(tz, NOW), 'counted once a day')
  assert.ok(JSON.stringify(turns).length < 400)
})
