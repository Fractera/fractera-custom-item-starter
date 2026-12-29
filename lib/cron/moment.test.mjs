// `node --test lib/node/moment.test.mjs` — the moment of a calendar entry (core step 1036-3). Every row of the table «The rules of time» of the plan
// stands here; the moments are written out by hand, in Greenwich's hours, so that nothing is proven by the code it proves.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
const { clash, dayOn, dueNow, fits, isDay, kept, momentAt, momentOf, nextOf, onDay, onWall, pin, wallAt } = createRequire(import.meta.url)('./moment.cjs')

const VL = 'Asia/Vladivostok', NY = 'America/New_York', MAD = 'Europe/Madrid', LON = 'Europe/London', KIR = 'Pacific/Kiritimati', NIU = 'Pacific/Niue'
const z = (s) => Date.parse(`${s}Z`)
const once = (start, time, more = {}) => ({ id: 'x', event: 'node-notice', time, repeat: 'once', start, enabled: true, ...more })
const same = (e, zone) => assert.equal(JSON.stringify(kept(onWall(e, zone, z('2026-12-29T12:00')))), JSON.stringify(e))

test('the wall of a zone, a half hour and another day too', () => {
  const at = z('2026-12-29T13:24')
  assert.deepEqual(wallAt(at, VL), { start: '2026-12-29', time: '23:24' })
  assert.deepEqual(wallAt(at, 'Asia/Kolkata'), { start: '2026-12-29', time: '18:54' })
  assert.deepEqual(wallAt(at, KIR), { start: '2026-12-30', time: '03:24' })
  assert.deepEqual(wallAt(z('2026-12-29T00:00'), 'UTC'), { start: '2026-12-29', time: '00:00' }) // midnight is 00, never 24
})

test('the hour of a zone → the moment; the two nights the clocks change', () => {
  assert.equal(momentAt('2026-12-30', '14:00', VL), z('2026-12-30T04:00'))
  assert.equal(momentAt('2026-12-30', '14:00', 'Asia/Kolkata'), z('2026-12-30T08:30'))
  assert.equal(momentAt('2027-03-28', '02:30', MAD), z('2027-03-28T01:00')) // not there: 03:00 of summer
  assert.equal(momentAt('2027-03-28', '12:00', MAD), z('2027-03-28T10:00'))
  assert.equal(momentAt('2027-10-31', '02:30', MAD), z('2027-10-31T00:30')) // twice: the first
  assert.equal(momentAt('2027-10-31', '03:30', MAD), z('2027-10-31T02:30'))
  assert.equal(momentAt('2027-04-04', '01:45', 'Australia/Lord_Howe'), z('2027-04-03T14:45')) // half an hour is given back there: 01:45 comes twice, the first
  assert.equal(momentAt('2027-04-04', '02:15', 'Australia/Lord_Howe'), z('2027-04-03T15:45'))
  assert.equal(momentAt('2011-12-30', '10:00', 'Pacific/Apia'), z('2011-12-30T10:00')) // a whole day that never was
  assert.equal(momentAt('2027-03-27', '23:30', 'America/Nuuk'), z('2027-03-28T01:00')) // the jump goes over midnight: 00:00 of the 28th
})

test('whose wall an entry goes by, named once: its own zone, the wall of today for what repeats, the machine\'s for an hour with no zone', () => {
  const at = (e, clock) => momentOf(pin(e, clock), NY), daily = { ...once('2026-12-30', '08:00'), repeat: 'daily' }, known = { zone: VL, bare: MAD }, untold = { zone: null, bare: MAD }
  assert.equal(at(once('2026-12-30', '14:00', { tz: VL }), known), z('2026-12-30T04:00')); assert.equal(at(once('2026-12-30', '14:00'), known), z('2026-12-30T13:00'))
  const next = (e, clock) => nextOf(pin(e, clock), NY, z('2026-12-29T12:00'))
  assert.equal(next({ ...daily, tz: LON }, known), z('2026-12-29T22:00')); assert.equal(next({ ...daily, tz: LON }, untold), z('2026-12-30T08:00')); assert.equal(next(daily, known), z('2026-12-30T07:00'))
  assert.equal(next({ ...daily, tz: LON, of: 'Лондон' }, known), z('2026-12-30T08:00'), 'of a place — by the place')
  const said = { ...once('2026-12-30', '14:00', { tz: VL }), at: '2026-12-30T01:00:00.000Z' }; assert.equal(pin(said, known), said)
})

test('«завтра в 14:00», said in Vladivostok, read anywhere', () => {
  const e = once('2026-12-30', '14:00', { tz: VL }), at = z('2026-12-30T04:00')
  for (const zone of [VL, NY, MAD, KIR]) { assert.equal(momentOf(e, zone), at); same(e, zone) }
  assert.equal(dueNow(e, at, NY), true)
  assert.equal(dueNow(e, at + 60_000, NY), false)
  assert.equal(dueNow(e, momentAt('2026-12-30', '14:00', NY), NY), false) // 14:00 of New York is not it
  const w = onWall(e, NY)
  assert.deepEqual([w.start, w.time, w.tz, w.said], ['2026-12-29', '23:00', NY, { start: '2026-12-30', time: '14:00', tz: VL, shown: '2026-12-29 23:00' }])
  assert.equal(onWall(e, VL), e) // nothing to say: the same object
  assert.equal(onDay(e, '2026-12-29', NY), at)
  assert.equal(onDay(e, '2026-12-30', NY), null)
})

test('«через два часа» is the moment itself', () => {
  const e = once('2026-12-30', '00:00', { at: '2026-12-29T14:00:00.000Z', tz: VL }), at = z('2026-12-29T14:00')
  for (const zone of [VL, NY, MAD]) { assert.equal(momentOf(e, zone), at); same(e, zone) }
  assert.deepEqual([onWall(e, NY).start, onWall(e, NY).time], ['2026-12-29', '09:00'])
  // the second 02:30 of that night is another moment than the hour alone says
  const twice = once('2027-10-31', '02:30', { at: '2027-10-31T01:30:00.000Z', tz: MAD })
  assert.equal(momentOf(twice, MAD), z('2027-10-31T01:30'))
  assert.equal(dueNow(twice, z('2027-10-31T00:30'), MAD), false)
})

test('«каждый день в 08:00» goes by the wall of today', () => {
  const e = once('2026-12-30', '08:00', { repeat: 'daily', tz: VL })
  assert.equal(onWall(e, NY), e)
  assert.equal(dueNow(e, z('2026-12-30T22:00'), VL), true)
  assert.equal(dueNow(e, z('2026-12-31T13:00'), NY), true)
  assert.equal(dueNow(e, z('2026-12-30T22:00'), NY), false)
  assert.equal(nextOf(e, NY, z('2026-12-30T13:00')), z('2026-12-30T13:00')) // this very minute counts
  assert.equal(nextOf(e, NY, z('2026-12-30T13:01')), z('2026-12-31T13:00'))
  const night = once('2027-03-27', '02:30', { repeat: 'daily' })
  assert.equal(dueNow(night, z('2027-03-28T01:00'), MAD), true) // the hour that is not there rings at the first one that is
  assert.deepEqual([z('2027-10-31T00:30'), z('2027-10-31T01:30')].map((m) => dueNow(night, m, MAD)), [true, false])
  assert.equal(dueNow(once('2027-03-01', '23:30', { repeat: 'daily' }), z('2027-03-28T01:00'), 'America/Nuuk'), true)
})

test('an hour of a place: once, and every Monday wherever they are', () => {
  const one = once('2027-01-05', '10:00', { tz: LON, of: 'Лондон' })
  assert.equal(momentOf(one, VL), z('2027-01-05T10:00'))
  same(one, VL)
  const e = once('2027-01-04', '20:00', { repeat: 'weekly', tz: LON, of: 'Лондон' }) // Monday evening there, Tuesday morning in Vladivostok
  assert.equal(dueNow(e, z('2027-01-04T20:00'), VL), true)
  assert.equal(dueNow(e, momentAt('2027-01-04', '20:00', VL), VL), false)
  assert.equal(onDay(e, '2027-01-05', VL), z('2027-01-04T20:00'))
  assert.equal(onDay(e, '2027-01-04', VL), null)
  const w = onWall(e, VL, z('2027-01-06T00:00'))
  assert.deepEqual([w.start, w.time, w.said.start, w.said.time], ['2027-01-12', '06:00', '2027-01-04', '20:00'])
  assert.deepEqual([onWall(e, VL, z('2027-07-01T00:00')).time, onWall(e, VL, z('2027-07-01T00:00')).start], ['05:00', '2027-07-06']) // London's summer, no summer there
  same(e, VL)
  // 25 hours apart: the evening of the 2nd on Niue is the night of the 4th on Kiritimati
  assert.equal(onDay(once('2027-01-01', '23:30', { repeat: 'daily', tz: NIU, of: 'Ниуэ' }), '2027-01-04', KIR), z('2027-01-03T10:30'))
})

test('no zone: the wall of today, as every entry of before', () => {
  const e = once('2026-12-30', '10:00')
  assert.equal(momentOf(e, VL), z('2026-12-30T00:00'))
  assert.equal(momentOf(e, MAD), z('2026-12-30T09:00'))
  assert.equal(onWall(e, VL), e)
  const gap = once('2027-03-28', '02:30') // shown at 03:00, kept as it was, no zone comes into the file
  assert.equal(onWall(gap, MAD).time, '03:00')
  assert.equal(JSON.stringify(kept(onWall(gap, MAD))), JSON.stringify(gap))
})

test('moved on the wall it was given on: the new hour, and nothing of the old one', () => {
  const moved = (e, zone, start, time) => kept({ ...onWall(e, zone), start, time })
  const hour = moved(once('2026-12-30', '14:00', { tz: VL }), NY, '2026-12-31', '09:00')
  assert.deepEqual([hour.start, hour.time, hour.tz, 'said' in hour], ['2026-12-31', '09:00', NY, false])
  const distance = moved(once('2026-12-30', '00:00', { at: '2026-12-29T14:00:00.000Z', tz: VL }), VL, '2026-12-31', '09:00')
  assert.deepEqual([distance.start, distance.time, distance.tz, 'at' in distance], ['2026-12-31', '09:00', VL, false])
  // a new moment given with its wall stays a moment
  const again = kept({ ...onWall(once('2026-12-30', '14:00', { tz: VL }), NY), at: '2026-12-31T14:00:00.000Z', start: '2026-12-31', time: '09:00' })
  assert.deepEqual([again.at, again.time, again.tz], ['2026-12-31T14:00:00.000Z', '09:00', NY])
  // the place keeps its own clock: 14:00 of Madrid is London's 13:00
  const place = moved(once('2027-01-05', '10:00', { tz: LON, of: 'Лондон' }), MAD, '2027-01-06', '14:00')
  assert.deepEqual([place.start, place.time, place.tz, place.of], ['2027-01-06', '13:00', LON, 'Лондон'])
})

test('a deed kept and done later, after the clock was changed, says the same moment', () => {
  const read = onWall(once('2026-12-30', '14:00', { tz: VL }), NY), again = JSON.parse(JSON.stringify(read)) // it stood in the table of facts
  for (const zone of [VL, NY, LON]) { assert.equal(momentOf(again, zone), z('2026-12-30T04:00')); assert.equal(momentOf(onWall(again, zone), zone), z('2026-12-30T04:00')) }
})

test('the days: what repeats, what ends, what is not there', () => {
  assert.equal(dayOn('2027-02-28', 1), '2027-03-01')
  assert.deepEqual(['2027-02-28', '2027-02-30', '2027-13-01', 'tomorrow'].map(isDay), [true, false, false, false])
  const on = (repeat, start, day, until) => fits({ repeat, start, until }, day)
  assert.equal(on('weekdays', '2027-01-01', '2027-01-02'), false) // a Saturday
  assert.equal(on('weekdays', '2027-01-01', '2027-01-04'), true)
  assert.equal(on('monthly', '2027-01-31', '2027-02-28'), false)
  assert.equal(on('yearly', '2024-02-29', '2028-02-29'), true)
  assert.equal(on('daily', '2027-01-01', '2027-01-09', '2027-01-08'), false)
  assert.equal(nextOf({ ...once('2024-02-29', '09:00'), repeat: 'yearly' }, MAD, z('2096-03-01T00:00')), z('2104-02-29T08:00')) // 2100 has none
  assert.equal(nextOf({ ...once('2026-12-01', '09:00'), repeat: 'daily', until: '2026-12-05' }, MAD, z('2026-12-29T00:00')), null)
  assert.equal(nextOf(once('2026-12-01', '09:00'), MAD, z('2026-12-29T00:00')), null)
})

test('two clocks in a year', () => {
  const now = z('2026-12-29T12:00')
  assert.equal(clash(MAD, 'Europe/Paris', now), false)
  assert.equal(clash('Asia/Kolkata', 'Asia/Calcutta', now), false)
  assert.equal(clash(MAD, 'Africa/Lagos', now), true) // one hour today, two in summer
  assert.equal(clash('Atlantic/Canary', LON, now), false)
  assert.equal(clash(MAD, VL, now), true)
})
