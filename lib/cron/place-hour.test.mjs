// node lib/cron/place-hour.test.mjs — whose hour is it: theirs or the place's (core step 1036-7). Any machine clock: no zone of this computer is read here.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cityAbroad, clockInWords, hourBy, placeHour, settleHour, zoneAt, zoneOfPlace } from './place-hour.mjs'
import { momentOf, onWall } from './moment.cjs'

const now = Date.parse('2026-12-29T13:00:00Z')
const MAD = 'Europe/Madrid', LON = 'Europe/London', LIS = 'Europe/Lisbon', VL = 'Asia/Vladivostok', NY = 'America/New_York', CAN = 'Atlantic/Canary'
const P = {
  london: { name: 'офис Джона', lat: 51.5074, lon: -0.1278 }, madrid: { name: 'студия', lat: 40.4168, lon: -3.7038 }, adeje: { name: 'Hospiten Sur', lat: 28.0587, lon: -16.7311 },
  badajoz: { name: 'Badajoz', lat: 38.8794, lon: -6.9707 }, elvas: { name: 'Elvas', lat: 38.8810, lon: -7.1628 }, irun: { name: 'Irun', lat: 43.3390, lon: -1.7894 }, hendaye: { name: 'Hendaye', lat: 43.3590, lon: -1.7740 },
}
const by = (q) => hourBy({ zone: MAD, lang: 'ru', now, ...q })

test('the zone of a point, offline; both sides of a border; no point and the open sea are no clock', () => {
  assert.deepEqual([P.london, P.madrid, P.adeje, { lat: 43.1155, lon: 131.8855 }, { lat: 40.71, lon: -74.0 }].map(zoneAt), [LON, MAD, CAN, VL, NY])
  assert.deepEqual([P.badajoz, P.elvas, P.irun, P.hendaye].map(zoneAt), [MAD, LIS, MAD, 'Europe/Paris'])
  assert.deepEqual([null, {}, { lat: 91, lon: 0 }, { lat: '', lon: '' }, { name: 'Лондон' }, { lat: 35, lon: -45 }].map(zoneAt), [null, null, null, null, null, null])
})
test('a place with a point is its point, whatever its name; a bare city is the city; a name of a thing is no city', () => {
  assert.equal(zoneOfPlace({ name: 'Лондон', lat: P.adeje.lat, lon: P.adeje.lon }), CAN) // a pub near home, found on the map
  assert.deepEqual(['Лондон', 'London', 'Нью Йорк', 'Нью-Йорк'].map((name) => zoneOfPlace({ name })), [LON, LON, NY, NY])
  assert.deepEqual(['ресторан Токио', 'лондонский чай', 'паб «Лондон»', '', undefined].map((name) => zoneOfPlace({ name })), [null, null, null, null, null])
})
test('a name that a nearer place wears too is taken for no city: Córdoba, Mérida, San Juan, Santiago of Spain', () => {
  assert.deepEqual(['Кордова', 'Мерида', 'Сан-Хуан', 'Ла-Риоха', 'Сантьяго', 'Cordoba', 'Merida'].map((name) => zoneOfPlace({ name })), Array(7).fill(null))
  assert.equal(zoneOfPlace({ name: 'Буэнос-Айрес' }), 'America/Argentina/Buenos_Aires')
  assert.deepEqual(clockInWords('в 10 по Кордове'), { unknown: 'по Кордове' })
  assert.deepEqual([cityAbroad('Лондон', MAD, now), cityAbroad('Лондон', CAN, now), cityAbroad('Париж', MAD, now), cityAbroad('Париж', null, now), cityAbroad('паб Лондон', MAD, now)], [LON, null, null, 'Europe/Paris', null])
})
test('the place\'s clock, only where it is another one within a year', () => {
  assert.deepEqual(by({ place: P.london }), { tz: LON, of: 'Лондон' })
  assert.deepEqual(by({ place: { name: 'Лондон' } }), { tz: LON, of: 'Лондон' })
  assert.deepEqual(by({ place: P.elvas }), { tz: LIS, of: 'Лиссабон' })
  assert.deepEqual([by({ place: P.badajoz }), by({ place: P.hendaye }), by({ place: P.madrid }), by({ place: { name: 'Париж' } }), by({ place: { name: 'у Марины' } }), by({})], [null, null, null, null, null, null])
  assert.deepEqual(by({ place: P.london, zone: CAN }), null, 'London and the Canaries are one clock the year round')
  assert.deepEqual(by({ place: P.london, zone: 'Africa/Lagos' }), { tz: LON, of: 'Лондон' }) // one hour apart in December, one hour in summer: two clocks
})
test('a zone somebody named goes first', () => {
  assert.deepEqual(by({ tz: NY }), { tz: NY, of: 'Нью-Йорк' })
  assert.deepEqual(by({ tz: LON, of: ' офис  Джона ', place: P.madrid }), { tz: LON, of: 'офис Джона' }) // a call from the studio, by London's clock
  assert.deepEqual(by({ tz: 'Europe/Paris' }), null, 'the same clock, once: it is their own hour')
  assert.deepEqual(by({ tz: LON, zone: LON, repeat: 'weekly' }), { tz: LON, of: 'Лондон' }, 'said in London, it stays London\'s after they fly')
  assert.deepEqual(by({ tz: LON, zone: LON }), null)
  for (const tz of ['Mars/Base', 'Лондон', 'Europe']) assert.throws(() => by({ tz }), /is no zone — a name as Europe\/London/)
  for (const tz of ['', null, undefined, '  ']) assert.equal(by({ tz }), null)
})
test('their own hour named beside a thing of another clock stays theirs for good', () => {
  assert.deepEqual(by({ tz: MAD, place: P.london }), { tz: MAD, of: 'Мадрид' })
  assert.deepEqual(by({ tz: MAD, place: { name: 'офис Джона' } }), { tz: MAD, of: 'Мадрид' }, 'nobody knows yet where it is: a point told later must not turn it')
  assert.deepEqual([by({ tz: MAD, place: P.badajoz }), by({ tz: MAD })], [null, null])
})
test('while nobody has confirmed their clock, a named zone alone is taken: the day beside an hour was counted by the machine', () => {
  assert.deepEqual(by({ zone: null, tz: MAD }), { tz: MAD, of: 'Мадрид' })
  for (const place of [P.madrid, P.london, { name: 'Лондон' }, { name: 'у Марины' }]) assert.equal(by({ zone: null, place }), null) // the pen asks whose hour it is
})
test('only an hour that was said: a press, a day with no minute and the code\'s own pass as they are', () => {
  const q = { place: P.london, zone: MAD, lang: 'ru', now }, said = { start: '2027-01-05', time: '10:00' }
  assert.deepEqual(placeHour(said, q), { ...said, tz: LON, of: 'Лондон' })
  for (const when of [{ ...said, at: '2027-01-05T09:00:00.000Z' }, { ...said, timeless: true }, { ...said, ours: true }, { ...said, of: 'Нью-Йорк', tz: NY }, null]) assert.equal(placeHour(when, q), when)
  assert.deepEqual(placeHour(said, { ...q, place: P.hendaye }), said)
})
test('his sentence: 5 January, 10:00, London, said in Madrid → 11:00 there; from every wall it is one moment', () => {
  const e = { repeat: 'once', start: '2027-01-05', time: '10:00', ...by({ place: { name: 'Лондон' } }) }
  assert.deepEqual([MAD, LON, VL].map((z) => { const s = onWall(e, z, now); return [s.start, s.time, momentOf(s, z)] }), [['2027-01-05', '11:00', 1799143200000], ['2027-01-05', '10:00', 1799143200000], ['2027-01-05', '20:00', 1799143200000]])
  // the negative control: the same words by the clock of the person would ring an hour early
  assert.equal(momentOf({ repeat: 'once', start: '2027-01-05', time: '10:00', tz: MAD }, MAD), 1799143200000 - 3_600_000)
})
test('a place that is known later: the words are read again by its clock, a press and a named hour never are', () => {
  const s = { repeat: 'once', start: '2027-01-05', time: '10:00', tz: MAD }, at = { now, lang: 'ru' }, moved = { start: '2027-01-05', time: '10:00', tz: LON, of: 'Лондон' }
  assert.deepEqual(settleHour(s, P.london, at), moved)
  assert.deepEqual(settleHour(onWall(s, VL, now), P.london, at), moved, 'the hour as it was said, not the one of today\'s wall')
  assert.deepEqual(settleHour({ ...s, repeat: 'weekly' }, P.london, at), moved)
  for (const other of [{ at: '2027-01-05T09:00:00.000Z' }, { of: 'Мадрид' }, { timeless: true }, { check: 0 }, { tz: undefined }]) assert.equal(settleHour({ ...s, ...other }, P.london, at), null)
  assert.deepEqual([settleHour(s, P.hendaye, at), settleHour(s, { name: 'у Марины' }, at), settleHour(s, null, at), settleHour(null, P.london, at)], [null, null, null, null])
  assert.equal(settleHour({ repeat: 'once', start: '2026-12-29', time: '10:00', tz: NY }, P.london, at), null, '10:00 of today is behind in London: a reminder is not lost by a point on a map')
})
test('a clock named in their own words beside an hour', () => {
  const says = { 'созвон в 20:00 по Нью-Йорку': NY, 'в 20:00 по нью йорку': NY, 'завтра в 10 по Лондону': LON, 'в 10 утра по Лондону созвон': LON, 'в 9 по московскому времени': 'Europe/Moscow', 'в 18:00 мск': 'Europe/Moscow', '18.30 по мск': 'Europe/Moscow',
    'в 15:00 по лондонскому времени': LON, 'в 15 по времени Лондона': LON, 'по времени Москвы в 10': 'Europe/Moscow', 'в 8 по токийскому времени': 'Asia/Tokyo', 'в 8 по парижскому времени': 'Europe/Paris', 'в 8 по рижскому времени': 'Europe/Riga', 'в 7 по иркутскому времени': 'Asia/Irkutsk',
    'at 10:00 London time': LON, 'at 8 New York time': NY, '20:00 by New York': NY, 'at 10:00 UTC': 'UTC', 'в 12 по Гринвичу': 'UTC' }
  for (const [text, tz] of Object.entries(says)) assert.deepEqual(clockInWords(text), { tz }, text)
  for (const text of ['в 10 по моему времени', 'в 10 по-моему времени нет, в 10 по нашему', 'at 10 my time']) assert.deepEqual(clockInWords(text), { own: true }, text)
  assert.deepEqual(clockInWords('в 10 по испанскому времени'), { unknown: 'по испанскому времени' })
  for (const text of ['забрать путеводитель по Лондону к 10', 'поговорить о Лондоне в 10', 'по моему в 10 приём', 'по-моему, в 10', 'лондонский чай к 10', 'в 10 по делам', 'ресторан «Токио» в 20:00', 'по дороге в 10', 'at 10 some time', 'в 10 по Роме', 'урок по английскому в 10', 'в 10 по английскому урок', '', null]) assert.equal(clockInWords(text), null, String(text))
})
