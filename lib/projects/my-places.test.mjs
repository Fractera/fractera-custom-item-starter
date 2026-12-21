// Core step 993-9 (Roma 3426, 3440): the place question — asked once per kind, saved as the person's place and as the event's own place
// (beating the track — he may write from a gas station), declined for good. A real SQLite in memory; a negative control in every case.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addThread, ensureTables } from './threads.mjs'
import { sqlOnFile } from './store.mjs'
import { addPoint, placesOfEvents } from './places.mjs'
import { askPlace, declineAsk, getAsk, isAskId, listMyPlaces, savePlace, stubPoint } from './my-places.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const GAS = { lat: 28.0900, lon: -16.7200 }

test('ask → save: the person\'s place and the event\'s own place, which beats the track point of the moment of writing', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  await addPoint(sql, { ...GAS, at: 3_000_000 + 30 })
  assert.equal((await placesOfEvents(sql, [{ id: t.event, at: 3_000_000 }])).get(t.event).source, 'track', 'before: the gas station')
  const a = await askPlace(sql, { thread: t.id, kind: 'Строительный магазин' })
  assert.ok(isAskId(a.id))
  assert.equal((await getAsk(sql, a.id)).title, 'Ящик')
  const s = await savePlace(sql, { ask: a.id, name: 'Leroy Merlin Adeje', ...stubPoint(), source: 'map' })
  assert.equal(s.state, 'saved')
  const p = (await placesOfEvents(sql, [{ id: t.event, at: 3_000_000 }])).get(t.event)
  assert.deepEqual([p.name, p.lat, p.source], ['Leroy Merlin Adeje', stubPoint().lat, 'my-place-map'])
  assert.equal((await listMyPlaces(sql)).length, 1)
  assert.equal((await savePlace(sql, { ask: a.id, name: 'x', ...GAS })).already, true, 'negative: a saved question saves nothing twice')
  assert.equal((await listMyPlaces(sql)).length, 1)
})

test('asked once: a kept name or the same words declined — no question; a waiting one is returned, not doubled', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  const a = await askPlace(sql, { thread: t.id, kind: 'строительный магазин' })
  assert.equal((await askPlace(sql, { thread: t.id, kind: 'Строительный  магазин' })).again, true, 'the same words wait — no second ask')
  await declineAsk(sql, a.id)
  assert.equal(await askPlace(sql, { thread: t.id, kind: 'строительный магазин' }), null, 'declined — never asked again')
  const b = await askPlace(sql, { thread: t.id, kind: 'спортзал' })
  await savePlace(sql, { ask: b.id, name: 'Спортзал', lat: 28.1, lon: -16.7, source: 'here' })
  assert.equal(await askPlace(sql, { thread: t.id, kind: 'спортзал' }), null, 'a place of that name is kept — no question')
})

test('negatives: no kind, no matter, a bad id, not a point', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  await assert.rejects(askPlace(sql, { thread: t.id, kind: '  ' }), /kind of place/)
  await assert.rejects(askPlace(sql, { thread: 'nothere', kind: 'магазин' }), /no event/)
  assert.equal(await getAsk(sql, '../x'), null)
  const a = await askPlace(sql, { thread: t.id, kind: 'магазин' })
  await assert.rejects(savePlace(sql, { ask: a.id, name: 'М', lat: 200, lon: 0 }), /not a point/)
  await assert.rejects(declineAsk(sql, 'zzzzzzzzzz'), /no such question/)
})
