// Samples of the roads of a day (core step 1006-6; npm run test:projects): what goes to the engine and what comes back, the thread at a minute.
// Negative controls: no title, name of a place or id leaves this element; a day with nowhere to go asks nobody; a silent engine is no road, never
// a guess of ours; a matter closed before its minute is not driven to; what is behind does not say «you will not make it». Exit code 1 on a miss.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIXED_MINUTES } from '../maps/road-ends.mjs'
import { routeOf, stopBefore, stopsOf } from './shown.mjs'
import { threadOf } from './thread.mjs'
import { waysOf, zoneOf } from './ways.mjs'

const FROM = Date.parse('2026-12-23T00:00:00Z') / 1000
const at = (h, m = 0) => FROM + h * 3600 + m * 60
const HOME = { lat: 28.0925, lon: -16.7335 }
const PLACES = { clinic: [28.0607, -16.7306], shop: [28.0436, -16.6075], port: [28.2436, -16.8413] }
const row = (id, place, from, to, more = {}) => ({ id, title: `Secret ${id}`, place: place ? { id: `own-${place}`, name: 'Hidden name', lat: PLACES[place][0], lon: PLACES[place][1] } : null, from, to, itself: false, done: false, movedTo: null, ...more })
const DAY = [row('tests', 'clinic', at(9, 30), at(10)), row('call', null, at(9, 40), at(9, 50)), row('shelf', 'shop', at(10, 30), at(10, 50)), row('boat', 'port', at(11, 20), at(13))]
const Q = { from: FROM, now: at(9, 41), zone: 'Atlantic/Canary', home: HOME, road: { by: 'car', spare: 10, count: 'streets' } }

/** The engine's own answer to a day, as it came on 2026-12-23 (its minutes; the lines are cut). */
function engine(asked, { source = 'map', refusal } = {}) {
  const trip = (a, b, minutes, leaveBy, spare, short, state) => ({ kind: 'trip', between: [a, b], by: 'car', minutes, source, buffer: 10, leaveBy, spare, short, state, ...(refusal ? { refusal } : {}) })
  return {
    day: async (body) => {
      asked.push(['day', body])
      const stop = (id) => ({ kind: 'stop', id, atOnce: [] })
      return { ok: true, thread: [{ kind: 'start' }, trip(null, '0', 8, '2026-12-23T09:12:00+00:00', null, 0, 'fits'), stop('0'), trip('0', '1', 14, '2026-12-23T10:06:00+00:00', 16, 0, 'fits'), stop('1'), trip('1', '2', 35, '2026-12-23T10:35:00+00:00', -5, 15, 'late'), stop('2'), trip('2', null, 26, null, null, 0, 'fits'), { kind: 'end' }] }
    },
    roads: async (body) => { asked.push(['road', body]); return { ok: true, legs: body.points.slice(1).map((p, i) => (i === 3 ? { ok: false } : { ok: true, line: [[body.points[i].lon, body.points[i].lat], [p.lon, p.lat]] })) } },
  }
}

test('a day goes out as points and hours, and comes back as roads in our seconds', async () => {
  const asked = []
  const w = await waysOf(DAY, Q, engine(asked))
  assert.deepEqual(asked[0][1].matters, [
    { id: '0', place: { lat: 28.0607, lon: -16.7306 }, from: '2026-12-23T09:30:00.000Z', to: '2026-12-23T10:00:00.000Z' }, { id: '1', place: { lat: 28.0436, lon: -16.6075 }, from: '2026-12-23T10:30:00.000Z', to: '2026-12-23T10:50:00.000Z' },
    { id: '2', place: { lat: 28.2436, lon: -16.8413 }, from: '2026-12-23T11:20:00.000Z', to: '2026-12-23T13:00:00.000Z' }])
  assert.doesNotMatch(JSON.stringify(asked), /Secret|Hidden|own-|tests|shelf|boat/)
  assert.deepEqual([asked[0][1].date, asked[0][1].road, asked[0][1].buffer, asked[0][1].start], ['2026-12-23', 'map', 10, HOME])
  assert.deepEqual(w.stops, ['tests', 'shelf', 'boat'])
  assert.deepEqual(w.trips.map((t) => [t.from, t.to, t.minutes, t.leave, t.slack, t.short, t.state, t.rough, Boolean(t.line)]), [
    [null, 'tests', 8, at(9, 12), null, 0, 'fits', false, true], ['tests', 'shelf', 14, at(10, 6), 6, 0, 'fits', false, true],
    ['shelf', 'boat', 35, at(10, 35), -15, 15, 'late', false, true], ['boat', null, 26, null, null, 0, 'fits', false, false]])
})

test('how the person counts a road is said in the engine’s words', async () => {
  const said = async (road, more) => { const asked = []; const w = await waysOf(DAY, { ...Q, road: { ...Q.road, ...road } }, engine(asked, more)); return [asked[0][1].road, asked[0][1].buffer, asked.length, w.trips[1].rough, w.trips[1].line?.length ?? 0, w.why] }
  assert.deepEqual(await said({ count: 'fixed' }, { source: 'sent' }), [FIXED_MINUTES, 0, 1, false, 0, null])
  assert.deepEqual(await said({ count: 'line' }, { source: 'straight' }), ['straight', 10, 1, true, 2, null])
  assert.deepEqual(await said({}, { source: 'rough', refusal: { reason: 'no-area' } }), ['map', 10, 1, true, 2, 'no-area'])
})

test('NEGATIVE: nowhere to go asks nobody; a silent engine is no road; no home — no road out of it', async () => {
  const asked = []
  assert.deepEqual([(await waysOf([DAY[1], { ...DAY[0], itself: true }], Q, engine(asked))).stops, asked.length], [[], 0])
  const none = async (answer) => waysOf(DAY, Q, { ...engine([]), day: async () => answer })
  assert.deepEqual([await none({ ok: false, reason: 'away', away: 'none' }), await none({ ok: false, reason: 'away', away: 'silent' }), await none({ ok: true })], [{ ok: false, away: 'none' }, { ok: false, away: 'silent' }, { ok: false, away: 'silent' }])
  const b = []
  await waysOf(DAY, { ...Q, home: null }, { ...engine(b), roads: async () => ({ ok: false }) })
  assert.equal('start' in b[0][1] || 'end' in b[0][1], false)
})

test('a matter closed before its minute is not driven to; a moved one was driven to and has no number', async () => {
  const asked = []
  await waysOf([{ ...DAY[0], movedTo: at(33) }, DAY[1], { ...DAY[2], done: true }, DAY[3]], Q, engine(asked))
  assert.equal(asked[0][1].matters.length, 2)
  const rows = [{ ...DAY[0], movedTo: 1, point: {} }, { ...DAY[2], done: true, point: {} }, { ...DAY[3], point: {} }]
  assert.deepEqual([routeOf(rows, at(9, 41)).map((m) => m.id), stopsOf(rows, at(9, 41)).map((m) => m.id), stopBefore(rows, rows[2], at(9, 41)).id, stopsOf(rows).map((m) => m.id)], [['tests', 'boat'], ['boat'], 'tests', ['shelf', 'boat']])
})

test('forty stops go in two roads, none of them lost', async () => {
  const asked = []
  const many = Array.from({ length: 40 }, (_, i) => row(`n${i}`, 'clinic', at(6, i * 20), at(6, i * 20 + 5)))
  const io = engine(asked)
  io.day = async (b) => ({ ok: true, thread: b.matters.flatMap((m, i) => [...(i ? [{ kind: 'trip', between: [String(i - 1), m.id], minutes: 1, source: 'map', buffer: 10, spare: 15, short: 0, state: 'fits', leaveBy: m.from }] : []), { kind: 'stop', id: m.id }]) })
  const w = await waysOf(many, { ...Q, home: null }, io)
  assert.deepEqual([w.trips.length, asked.map(([, b]) => b.points.length)], [39, [25, 16]])
})

test('the zone of the phone, else of this computer', () => {
  assert.equal(zoneOf('Europe/Madrid'), 'Europe/Madrid')
  assert.equal(zoneOf('no/such'), Intl.DateTimeFormat().resolvedOptions().timeZone)
})

// the same day in its minutes, as the phone has it
const T = (h, m = 0) => h * 60 + m
const phone = (more = {}) => [
  { id: 'land', from: T(8, 30), to: T(11, 40), itself: true }, { id: 'tests', from: T(9, 30), to: T(10), point: {}, ...more.tests }, { id: 'call', from: T(9, 40), to: T(9, 50) }, { id: 'lesson', from: T(10, 6), to: T(10, 18) },
  { id: 'shelf', from: T(10, 30), to: T(10, 50), point: {} }, { id: 'boat', from: T(11, 20), to: T(13), point: {} }, { id: 'phone', from: T(17, 30), to: T(17, 40) }]
const WAYS = { stops: ['tests', 'shelf', 'boat'], trips: [
  { from: null, to: 'tests', minutes: 8, leave: T(9, 12), slack: null, short: 0, state: 'fits', rough: false }, { from: 'tests', to: 'shelf', minutes: 14, leave: T(10, 6), slack: 6, short: 0, state: 'fits', rough: false },
  { from: 'shelf', to: 'boat', minutes: 35, leave: T(10, 35), slack: -15, short: 15, state: 'late', rough: false }, { from: 'boat', to: null, minutes: 26, leave: null, slack: null, short: 0, state: 'fits', rough: false }] }
const shape = (t) => ({ rows: t.rows.map((r) => [r.stop.id, r.state, r.on, r.beside.map((m) => m.id).join(), r.trip && [r.trip.state, r.trip.on, r.trip.beside.map((m) => m.id).join()]]), start: t.start?.state, next: t.next && [t.next.from?.id ?? null, t.next.to?.id ?? null, t.next.leave], tight: t.tight?.to?.id, verdict: t.verdict, off: t.off.map((m) => m.id) })

test('the thread at 09:41: here now, two more beside, the lesson on the road, the boat is late', () => {
  assert.deepEqual(shape(threadOf(phone(), WAYS, T(9, 41))), {
    rows: [['tests', 'ahead', true, 'land,call', ['ahead', false, 'lesson']], ['shelf', 'ahead', false, '', ['late', false, '']], ['boat', 'late', false, '', ['ahead', false, '']]],
    start: 'done', next: ['tests', 'shelf', T(10, 6)], tight: 'boat', verdict: 'late', off: ['phone'] })
})

test('the clock goes on: on the road, then behind; the way home begins when the last one ends', () => {
  const road = threadOf(phone(), WAYS, T(10, 12))
  assert.deepEqual([road.rows[0].state, road.rows[0].trip.on, road.next.to.id], ['done', true, 'shelf'])
  const late = threadOf(phone(), WAYS, T(12))
  assert.deepEqual([late.rows.map((r) => r.state), late.verdict, late.next.to, late.next.leave], [['done', 'done', 'ahead'], null, null, T(13)])
  const over = threadOf(phone(), WAYS, 1441)
  assert.deepEqual([over.rows.map((r) => r.state), over.next, over.verdict], [['done', 'done', 'done'], null, null])
})

test('a run of hours stands once: beside what goes on now, never under the road that is behind', () => {
  const where = (now) => {
    const t = threadOf(phone(), WAYS, now)
    const of = (x, name) => (x?.beside.some((m) => m.id === 'land') ? [name] : [])
    return [...of(t.start, 'home'), ...t.rows.flatMap((r) => [...of(r, r.stop.id), ...of(r.trip, `after ${r.stop.id}`)])].join()
  }
  assert.deepEqual([-1, T(9, 41), T(10, 3), T(10, 40), T(10, 55), T(11, 30), 1441].map(where), ['home', 'tests', 'after tests', 'shelf', 'after shelf', 'boat', 'home'])
})

test('a day ahead: nothing is now, the first road is the one to set off for; the tightest is told when all fits', () => {
  const fits = { ...WAYS, trips: WAYS.trips.map((t) => (t.state === 'late' ? { ...t, slack: 2, short: 0, state: 'fits' } : t)) }
  const t = threadOf(phone(), fits, -1)
  assert.deepEqual([t.rows.map((r) => r.on), t.next.leave, t.verdict, t.tight.to.id], [[false, false, false], T(9, 12), 'fits', 'boat'])
  const thin = threadOf(phone(), { ...WAYS, trips: WAYS.trips.map((x) => (x.state === 'late' ? { ...x, slack: -4, short: 4, state: 'thin' } : x)) }, -1)
  assert.deepEqual([thin.verdict, thin.rows[2].state, thin.rows[1].trip.state], ['thin', 'ahead', 'thin'])
})

test('NEGATIVE: no roads counted — the order stands without them; a road whose matter is gone from the day is not drawn', () => {
  const t = threadOf(phone(), null, T(9, 41))
  assert.deepEqual([t.rows.map((r) => [r.stop.id, r.trip]), t.start, t.next, t.verdict], [[['tests', null], ['shelf', null], ['boat', null]], null, null, null])
  assert.deepEqual(threadOf(phone().filter((m) => m.id !== 'shelf'), WAYS, T(9, 41)).rows.map((r) => [r.stop.id, Boolean(r.trip)]), [['tests', false], ['boat', true]])
})

test('a moved one keeps its place, quiet; the road goes on from it', () => {
  const t = threadOf(phone({ tests: { movedTo: 'завтра, 09:30' } }), WAYS, T(9, 41))
  assert.deepEqual([t.rows[0].state, t.rows[0].on, t.next.leave], ['moved', false, T(10, 6)])
})

test('a long gap is spent at home: the road home, what they do there, the road out again (core step 1009)', async () => {
  // the airport till noon, a call at two, the doctor at five — the engine's answer to `rest: true` as it came on 2026-12-24
  const rows = [row('anna', 'shop', at(11, 30), at(12)), row('call', null, at(14), at(14, 15)), row('doctor', 'clinic', at(17), at(17, 30))]
  const trip = (a, b, minutes, leaveBy, spare) => ({ kind: 'trip', between: [a, b], by: 'car', minutes, source: 'map', buffer: leaveBy ? 5 : null, leaveBy, spare, short: 0, state: 'fits' })
  const asked = [], home = { kind: 'stop', id: null, home: true, place: HOME, from: '2026-12-23T12:20:00+00:00', to: '2026-12-23T16:41:00+00:00' }
  const w = await waysOf(rows, { ...Q, now: at(8) }, {
    day: async (b) => { asked.push(b); return { ok: true, assumed: ['home'], thread: [{ kind: 'start' }, trip(null, '0', 22, '2026-12-23T11:00:00+00:00', null), { kind: 'stop', id: '0' }, trip('0', null, 20, null, null), home, trip(null, '1', 14, '2026-12-23T16:41:00+00:00', 266), { kind: 'stop', id: '1' }, trip('1', null, 12, null, null), { kind: 'end' }] } },
    roads: async () => ({ ok: false }),
  })
  assert.equal(asked[0].rest, true)
  assert.deepEqual(w.stops, ['anna', 'doctor'])
  assert.deepEqual(w.trips.map((t) => [t.from, t.to]), [[null, 'anna'], ['anna', null], [null, 'doctor'], ['doctor', null]])
  const min = (t) => (t === null ? null : (t - FROM) / 60), view = rows.map((m) => ({ ...m, point: m.place && { lat: m.place.lat, lon: m.place.lon }, from: min(m.from), to: min(m.to) }))
  const ways = { stops: w.stops, trips: w.trips.map((t) => ({ ...t, leave: min(t.leave) })) }
  const day = threadOf(view, ways, -1), [anna, doctor] = day.rows
  assert.deepEqual([anna.trip.to, anna.home.from, anna.home.to, anna.home.state, anna.home.beside.map((m) => m.id)], [null, 12 * 60 + 20, 16 * 60 + 41, 'ahead', ['call']])
  assert.deepEqual([anna.home.trip.to.id, doctor.home, day.off.length, day.verdict], ['doctor', null, 0, 'fits'])
  // at two they are at home; the next road is the one to the doctor
  const two = threadOf(view, ways, 14 * 60)
  assert.deepEqual([two.rows[0].home.on, two.next.to.id, two.next.leave], [true, 'doctor', 16 * 60 + 41])
})

test('NEGATIVE: with no home kept nobody is sent there', async () => {
  const asked = []
  await waysOf(DAY, { ...Q, home: null }, { day: async (b) => { asked.push(b); return { ok: true, thread: [] } }, roads: async () => ({ ok: false }) })
  assert.equal('rest' in asked[0], false)
})
