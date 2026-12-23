// Core step 993-9 (Roma 3426, 3440): the place question — asked once per kind, saved as the person's place and as the event's own place
// (beating the track — he may write from a gas station), declined for good. A real SQLite in memory; a negative control in every case.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addThread, ensureTables } from './threads.mjs'
import { sqlOnFile } from './store.mjs'
import { addPoint, placesOfEvents } from './places.mjs'
import { keepReply } from './telegram.mjs'
import { addMyPlace, askPlace, changeMyPlace, declineAsk, dropMyPlace, getAsk, getMyPlace, isAskId, listMyPlaces, ownOldPlaces, savePlace, usePlace } from './my-places.mjs'
import { FAR_SAVED_M, findSaved, nearSaved, NEAR_SAVED_M } from './geo.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const GAS = { lat: 28.0900, lon: -16.7200 }
const SHOP = { lat: 28.1214237, lon: -16.7462106 } // a public shop of Adeje, its point as OpenStreetMap gives it
const ROMA = { who: '42', alone: false }
const YULIA = { who: '43', alone: false }

test('ask → save: the person\'s place and the event\'s own place, which beats the track point of the moment of writing', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  await addPoint(sql, { ...GAS, at: 3_000_000 + 30 })
  assert.equal((await placesOfEvents(sql, [{ id: t.event, at: 3_000_000 }])).get(t.event).source, 'track', 'before: the gas station')
  const a = await askPlace(sql, { thread: t.id, kind: 'Строительный магазин' })
  assert.ok(isAskId(a.id))
  assert.equal((await getAsk(sql, a.id)).title, 'Ящик')
  const s = await savePlace(sql, { ask: a.id, name: 'Leroy Merlin Adeje', ...SHOP, source: 'map' })
  assert.equal(s.state, 'saved')
  const p = (await placesOfEvents(sql, [{ id: t.event, at: 3_000_000 }])).get(t.event)
  assert.deepEqual([p.name, p.lat, p.source], ['Leroy Merlin Adeje', SHOP.lat, 'my-place-map'])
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

test('993-9 (Roma 3452): a place already kept nearby is taken — no duplicate; the nearby list is the saved ones within 2 km, nearest first', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  const a = await askPlace(sql, { thread: t.id, kind: 'строительный магазин' })
  await savePlace(sql, { ask: a.id, name: 'Leroy Merlin Adeje', ...SHOP, source: 'map' })
  const t2 = await addThread(sql, { project: 'home/renovation', title: 'Полка', text: 'купил кронштейны', at: 3_100_000 })
  const b = await askPlace(sql, { thread: t2.id, kind: 'хозяйственный' })
  const mine = await listMyPlaces(sql)
  const gas = { lat: SHOP.lat + 0.004, lon: SHOP.lon }   // ≈ 445 m north — the gas station near the store
  const near = nearSaved(mine, gas)
  assert.deepEqual(near.map((p) => p.name), ['Leroy Merlin Adeje'])
  assert.ok(near[0].m > 400 && near[0].m < 500, String(near[0].m))
  assert.deepEqual(nearSaved(mine, { lat: 28.3, lon: -16.5 }), [], 'negative: 30 km away — nothing nearby')
  assert.deepEqual(nearSaved(mine, null), [])
  assert.equal(NEAR_SAVED_M, 2000)
  const u = await usePlace(sql, { ask: b.id, place: mine[0].id })
  assert.equal(u.state, 'saved')
  assert.equal((await listMyPlaces(sql)).length, 1, 'no duplicate written')
  const p = (await placesOfEvents(sql, [{ id: t2.event, at: 3_100_000 }])).get(t2.event)
  assert.deepEqual([p.name, p.source], ['Leroy Merlin Adeje', 'my-place'])
  await assert.rejects(usePlace(sql, { ask: (await askPlace(sql, { thread: t2.id, kind: 'рынок' })).id, place: 'nope' }), /no such place/)
})

test('993-9 (Roma 3458): the circle grows to 10 km and no further; the search finds a place of theirs at any distance', () => {
  const home = { lat: 28.1214, lon: -16.7462 }
  const places = [
    { id: 'a', name: 'Leroy Merlin Adeje', lat: 28.1250, lon: -16.7462 },
    { id: 'b', name: 'Порт Лос-Кристианос', lat: 28.0500, lon: -16.7180 },
    { id: 'c', name: 'Дом мамы', lat: 55.7558, lon: 37.6173 },
  ]
  assert.deepEqual(nearSaved(places, home, NEAR_SAVED_M).map((p) => p.id), ['a'])
  assert.deepEqual(nearSaved(places, home, FAR_SAVED_M).map((p) => p.id), ['a', 'b'], '≈ 8 km joins at 10 km')
  assert.equal(FAR_SAVED_M, 10000)
  assert.deepEqual(findSaved(places, 'мам', home).map((p) => p.id), ['c'], 'Moscow from Tenerife — found by its name')
  assert.ok(findSaved(places, 'мам', home)[0].m > 4_000_000)
  assert.deepEqual(findSaved(places, 'LEROY adeje', null).map((p) => p.id), ['a'], 'every word, any case, no point')
  assert.deepEqual(findSaved(places, '   ', home), [], 'negative: an empty query finds nothing')
  assert.deepEqual(findSaved(places, 'аэропорт', home), [], 'negative: no such place')
})

test('996-2 (Roma 3741, 3743): in a «Личный Штаб» of two each sees their own places and the ones opened to all; two homes are two homes', async () => {
  const sql = await fresh()
  const home = await addMyPlace(sql, { person: ROMA, name: 'Дом', ...SHOP, kind: 'home', address: 'Las Nieves, Adeje' })
  const london = await addMyPlace(sql, { person: ROMA, name: 'Дом в Лондоне', lat: 51.55, lon: -0.1, kind: 'home' })
  await addMyPlace(sql, { person: YULIA, name: 'Дом Юли', ...GAS, kind: 'home' })
  assert.deepEqual((await listMyPlaces(sql, ROMA)).map((p) => [p.name, p.kind, p.mine]).sort(), [['Дом', 'home', true], ['Дом в Лондоне', 'home', true]].sort())
  assert.deepEqual((await listMyPlaces(sql, YULIA)).map((p) => p.name), ['Дом Юли'], 'negative: his homes are not hers to see')
  assert.equal(await getMyPlace(sql, home.id, YULIA), null, 'negative: not by its id either')
  await changeMyPlace(sql, { person: ROMA, id: home.id, shared: true })
  const seen = (await listMyPlaces(sql, YULIA)).find((p) => p.id === home.id)
  assert.deepEqual([seen.name, seen.mine, seen.shared, seen.address], ['Дом', false, true, 'Las Nieves, Adeje'], 'opened by him — seen by her')
  await assert.rejects(changeMyPlace(sql, { person: YULIA, id: home.id, name: 'Мой дом' }), /not your place/, 'negative: seen, never changed')
  await assert.rejects(dropMyPlace(sql, { person: YULIA, id: home.id }), /not your place/)
  await assert.rejects(dropMyPlace(sql, { person: YULIA, id: london.id }), /no such place/, 'negative: what she cannot see does not exist for her')
  assert.equal((await listMyPlaces(sql, ROMA)).length, 2)
})

test('996-2: a place changes only by what was brought; dropped — it leaves with its card, and an event keeps its own point', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  const a = await askPlace(sql, { thread: t.id, kind: 'магазин', person: ROMA })
  await savePlace(sql, { ask: a.id, name: 'Leroy Merlin', ...SHOP, source: 'map', address: 'Las Nieves, Adeje', person: ROMA })
  const [p] = await listMyPlaces(sql, ROMA)
  assert.deepEqual([p.kind, p.address, p.source], ['other', 'Las Nieves, Adeje', 'map'])
  const c = await changeMyPlace(sql, { person: ROMA, id: p.id, kind: 'work' })
  assert.deepEqual([c.name, c.kind, c.address, c.lat], ['Leroy Merlin', 'work', 'Las Nieves, Adeje', SHOP.lat])
  const moved = await changeMyPlace(sql, { person: ROMA, id: p.id, ...GAS, address: null })
  assert.deepEqual([moved.lat, moved.address, moved.kind], [GAS.lat, null, 'work'])
  await assert.rejects(changeMyPlace(sql, { person: ROMA, id: p.id, lat: 95, lon: 0 }), /not a point/)
  await assert.rejects(changeMyPlace(sql, { person: ROMA, id: p.id, name: '  ' }), /needs its name/)
  await dropMyPlace(sql, { person: ROMA, id: p.id })
  assert.equal((await listMyPlaces(sql, ROMA)).length, 0)
  assert.equal((await sql('SELECT COUNT(*) AS n FROM tg_place_cards', []))[0].n, 0)
  assert.equal((await placesOfEvents(sql, [{ id: t.event, at: 3_000_000 }])).get(t.event).lat, SHOP.lat, 'the step remembers where it was')
})

test('996-2: a place kept before anybody was asked whose it is — theirs who was asked about it, or the one person here; never guessed for two', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Ящик', text: 'купил уголки', at: 3_000_000 })
  const old = (id, name) => sql("INSERT INTO tg_my_places (id, name, lat, lon, source, at) VALUES (?, ?, 28.1, -16.7, 'map', 5)", [id, name])
  await old('old1', 'Магазин')
  await old('old2', 'Никто не знает')
  const a = await askPlace(sql, { thread: t.id, kind: 'строительный магазин', person: YULIA })
  await keepReply(sql, { files: [t.id], chat: '43', messageId: 7, text: 'Добавить магазин?', rows: [], ask: a.id })
  await sql("UPDATE tg_place_asks SET state = 'saved', place = 'old1', done_at = 6 WHERE id = ?", [a.id])
  assert.equal((await listMyPlaces(sql, ROMA)).length, 2, 'before: nobody is named — everybody sees them, as it was')
  assert.equal(await ownOldPlaces(sql, ROMA), 1)
  assert.deepEqual((await listMyPlaces(sql, ROMA)).map((p) => p.name), ['Никто не знает'], 'the question went to Yulia: the shop is hers')
  assert.deepEqual((await listMyPlaces(sql, YULIA)).map((p) => p.name).sort(), ['Магазин', 'Никто не знает'])
  assert.equal(await ownOldPlaces(sql, { who: '42', alone: true }), 1, 'one person here — the rest is theirs')
  assert.equal(await ownOldPlaces(sql, { who: '42', alone: true }), 0, 'once')
})

test('996-2: the question is kept from a person by their own place of that name, never by someone else\'s', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Зал', text: 'сходил в зал', at: 3_000_000 })
  await addMyPlace(sql, { person: YULIA, name: 'Спортзал', ...GAS })
  assert.equal(await askPlace(sql, { thread: t.id, kind: 'спортзал', person: YULIA }), null)
  assert.ok(await askPlace(sql, { thread: t.id, kind: 'спортзал', person: ROMA }), 'negative: he is asked, and hears nothing of hers')
})
