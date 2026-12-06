// Samples of where every event happened (node step 917): the track, a step's own place, the nearest point in time, the first or last
// place of a matter, the distance. A real SQLite in memory; a negative control in every case.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addThread, addEvent, ensureTables } from './threads.mjs'
import { sqlOnFile } from './store.mjs'
import { addPoint, distanceM, markEventPlace, nearestInTime, placeMode, placeOfMatter, placesOfEvents, pointOf, setSetting, PLACE_WINDOW_S } from './places.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const MADRID = { lat: 40.4168, lon: -3.7038 }
const BARCELONA = { lat: 41.3874, lon: 2.1686 }

test('a point is a point: the ranges and the numbers; the distance Madrid → Barcelona ≈ 505 km', () => {
  assert.deepEqual(pointOf(40.4, -3.7), { lat: 40.4, lon: -3.7 })
  for (const [a, b] of [[91, 0], [0, 181], ['x', 1], [null, 1], ['', 2]]) assert.equal(pointOf(a, b), null, `${a},${b}`)
  const d = distanceM(MADRID, BARCELONA)
  assert.ok(d > 500_000 && d < 510_000, String(d))
  assert.equal(distanceM(MADRID, MADRID), 0)
})

test('an event is placed by the nearest point in time within the window; outside the window it has no place', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'Сломался ящик', at: 1_000_000 })
  const far = await addEvent(sql, { thread: t.id, kind: 'said', text: 'потом', at: 1_000_000 + PLACE_WINDOW_S + 7200 })
  await addPoint(sql, { ...MADRID, at: 1_000_000 + 600 })
  await addPoint(sql, { ...BARCELONA, at: 1_000_000 + 5000 })
  const places = await placesOfEvents(sql, [{ id: t.event, at: 1_000_000 }, { id: far.id, at: 1_000_000 + PLACE_WINDOW_S + 7200 }])
  assert.deepEqual({ lat: places.get(t.event).lat, source: places.get(t.event).source }, { lat: MADRID.lat, source: 'track' })
  assert.equal(places.get(far.id), undefined)
  assert.equal(nearestInTime([{ at: 0, lat: 1, lon: 1 }], PLACE_WINDOW_S + 1), null)
})

test("a step's own place wins over the track; a name alone takes the track's point; a mark replaces the earlier one", async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'marketing/seo', title: 'Встреча с Мишей', text: 'Миша предложил SEO', at: 2_000_000 })
  await addPoint(sql, { ...MADRID, at: 2_000_000 + 60 })
  await markEventPlace(sql, { event: t.event, name: 'кафе La Tapería' })
  let p = (await placesOfEvents(sql, [{ id: t.event, at: 2_000_000 }])).get(t.event)
  assert.deepEqual([p.name, p.lat, p.source], ['кафе La Tapería', MADRID.lat, 'said'])
  await markEventPlace(sql, { event: t.event, name: 'кафе La Tapería', ...BARCELONA })
  p = (await placesOfEvents(sql, [{ id: t.event, at: 2_000_000 }])).get(t.event)
  assert.deepEqual([p.lat, p.source], [BARCELONA.lat, 'mark'])
  await markEventPlace(sql, { event: t.event, ...MADRID, source: 'mark' })
  p = (await placesOfEvents(sql, [{ id: t.event, at: 2_000_000 }])).get(t.event)
  assert.deepEqual([p.name, p.lat], ['кафе La Tapería', MADRID.lat], 'a point marked later keeps the name said')
  await assert.rejects(markEventPlace(sql, { event: t.event }), /name, a point or both/)
  await assert.rejects(markEventPlace(sql, { event: 'nope', name: 'x' }), /no step/)
})

test("a matter's place for «Рядом» is its first or its last event with a point", () => {
  const events = [{ id: 'a', at: 1 }, { id: 'b', at: 2 }, { id: 'c', at: 3 }]
  const places = new Map([['a', { name: 'дом', lat: 1, lon: 1, source: 'track' }], ['b', { name: 'имя', lat: null, lon: null, source: 'said' }], ['c', { name: 'магазин', lat: 2, lon: 2, source: 'mark' }]])
  assert.equal(placeOfMatter(events, places, 'first').name, 'дом')
  assert.equal(placeOfMatter(events, places, 'last').name, 'магазин')
  assert.equal(placeOfMatter(events, new Map(), 'last'), null)
})

test('the mode: «press» until the person turns on «open»; anything else reads as the default', async () => {
  const sql = await fresh()
  assert.equal(await placeMode(sql), 'press')
  await setSetting(sql, 'places-mode', 'open')
  assert.equal(await placeMode(sql), 'open')
  await setSetting(sql, 'places-mode', 'always-track')
  assert.equal(await placeMode(sql), 'press')
})

test('a place into the chat: a venue with its name, a bare location without one', async () => {
  const { placeMessage } = await import('./telegram.mjs')
  assert.deepEqual(placeMessage({ chat: '1', name: 'кафе La Tapería', lat: 1, lon: 2 }), { method: 'sendVenue', body: { chat_id: '1', latitude: 1, longitude: 2, title: 'кафе La Tapería', address: 'кафе La Tapería' } })
  assert.deepEqual(placeMessage({ chat: '1', name: '  ', lat: 1, lon: 2 }), { method: 'sendLocation', body: { chat_id: '1', latitude: 1, longitude: 2 } })
})
