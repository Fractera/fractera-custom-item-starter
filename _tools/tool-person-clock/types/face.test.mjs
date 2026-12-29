// The counting of the person's clock (core step 1036-4). The moment is the one of the agreed drawings: Tuesday, 29 December 2026, 14:24:31 in Madrid, 23:24:31 in Vladivostok. Run in three zones: none of it may ask the machine.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { faceOf, hourOf, momentOf, offShown, partedBy } from './face.mjs'

const NOW = Date.UTC(2026, 11, 29, 13, 24, 31), MIN = 60_000, H = 60 * MIN

test('the face of the drawings: Madrid\'s hour, then Vladivostok\'s; other languages keep their own order of the date', () => {
  assert.deepEqual(faceOf(NOW, 60, 'ru'), { day: '29 декабря, вторник', time: '14:24', seconds: '31' })
  assert.deepEqual(faceOf(NOW + 21_000, 600, 'ru'), { day: '29 декабря, вторник', time: '23:24', seconds: '52' })
  assert.equal(faceOf(NOW, 60, 'en').day, 'Tuesday, December 29')
})
test('the day turns over on the wall that is shown, east and west of Greenwich', () => {
  assert.deepEqual([faceOf(NOW + 40 * MIN, 600, 'ru').day, faceOf(NOW + 40 * MIN, 60, 'ru').day], ['30 декабря, среда', '29 декабря, вторник'])
  assert.deepEqual([hourOf(NOW, -570), hourOf(NOW, 345), hourOf(NOW, -660), hourOf(NOW, 840)], ['03:54', '19:09', '02:24', '03:24'])
})
test('the moment runs on from the answer, not from the clock of the phone', () => {
  assert.equal(momentOf({ at: NOW, came: 1200 }, 1200), NOW)
  assert.equal(momentOf({ at: NOW, came: 1200 }, 1200 + 1500), NOW + 1500)
})
test('an hour set by hand is the hour they see; a clock that runs wrong is not another place', () => {
  assert.equal(offShown(60, 9 * H + 40_000), 600, 'a phone of Madrid turned by hand to the hour of Vladivostok')
  assert.equal(offShown(600, -9 * H - 90_000), 60)
  assert.deepEqual([offShown(60, 0), offShown(60, 7 * MIN), offShown(60, -12 * MIN), offShown(330, 2_000)], [60, 60, 60, 330])
  assert.equal(offShown(60, 4.5 * H), 330, 'India is half an hour apart from its neighbours')
})
test('how far two clocks have parted', () => {
  assert.deepEqual([partedBy(7 * MIN), partedBy(-7.4 * MIN), partedBy(90_000), partedBy(3 * H + 5 * MIN), partedBy(-2 * H)], [{ hours: 0, minutes: 7 }, { hours: 0, minutes: 7 }, { hours: 0, minutes: 2 }, { hours: 3, minutes: 5 }, { hours: 2, minutes: 0 }])
})
