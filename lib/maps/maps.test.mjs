// The person's street maps, the cabin's half (core step 996, part 1; npm run test:maps): the list, the two presses, the engine that sleeps, the one
// message «загружена». A real SQLite in memory, a fake engine; no network, no Telegram.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { neighbourDoor } from '../neighbour.mjs'
import { areaOf, dropMap, heardReady, mapsKept, mapsNow, orderMap, withEyes } from './areas.mjs'
import { askAreas, askPicture, awayOf } from './engine.mjs'
import { loadButton, mapsMessage, sizeWords, whyWords } from './words.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
// the server's own hand (server.ts): one statement at a time — a list that also made its tables answered 500 on the bench while this file was green
const fresh = async () => {
  const db = new Database(':memory:')
  await ensureTables(sqlOnFile(db))
  return async (text, params = []) => (/^\s*(select|with|pragma)\b/i.test(text) ? db.prepare(text).all(...params) : (db.prepare(text).run(...params), []))
}
const TENERIFE = { id: 'r1159102853', kind: 'island', name: 'Тенерифе', country: '', box: [-16.9253, 27.9872, -16.0992, 28.596], state: 'none', percent: 0, why: null, size: { bytes: 25961464, memory: 250000000, minutes: null, date: '2026-12-22' } }
/** An engine in memory with the live door's own answers (read 2026-12-22 on Geochron's door). */
function engine() {
  const held = new Map()
  const e = { held, calls: [], off: null, refuse: null }
  e.ask = async (action, input) => {
    e.calls.push(action)
    if (e.off) return { ok: false, reason: 'away', away: e.off }
    if (action === 'order') {
      if (e.refuse) return { ok: false, reason: e.refuse }
      held.set(input.area, { id: input.area, name: 'Тенерифе', box: TENERIFE.box, state: 'loading', percent: 0, why: null, bytes: 25961464, date: null, yours: true })
      return { ok: true, area: held.get(input.area) }
    }
    if (action === 'release') { const had = held.delete(input.area); return had ? { ok: true } : { ok: false, reason: 'no-area' } }
    return { ok: true, areas: [...held.values()] }
  }
  return e
}

test('an order enters the list by the press, its percent and its end come from the engine; whose press it was never reaches the screen', async () => {
  const sql = await fresh(), e = engine()
  assert.deepEqual((await mapsNow(sql, e)).areas, [])
  assert.deepEqual(e.calls, [], 'an empty list wakes nobody')
  const r = await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, e)
  assert.deepEqual([r.ok, r.area.state, r.area.kind, r.area.bytes], [true, 'loading', 'island', 25961464])
  Object.assign(e.held.get(TENERIFE.id), { percent: 43 })
  const [a] = (await mapsNow(sql, e)).areas
  assert.deepEqual([a.name, a.state, a.percent], ['Тенерифе', 'loading', 43])
  assert.ok(!('by' in a) && !('told' in a) && !('at' in a), JSON.stringify(a))
  assert.deepEqual((await mapsKept(sql)).map((x) => x.percent), [43], 'the kept list follows')
})

test('«загружена» is told once, to whoever pressed, and only when it reached them; a failure is told too', async () => {
  const sql = await fresh(), e = engine()
  await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, e)
  assert.deepEqual(await heardReady(sql, async () => true, e), [], 'negative: still loading — nothing to tell')
  Object.assign(e.held.get(TENERIFE.id), { state: 'ready', percent: 100, date: '2026-12-22' })
  assert.deepEqual(await heardReady(sql, async () => false, e), [], 'Telegram refused — not told yet')
  const heard = []
  assert.deepEqual(await heardReady(sql, async (a) => { heard.push([a.by, a.name, a.state, a.date]); return true }, e), [TENERIFE.id])
  assert.deepEqual(heard, [['42', 'Тенерифе', 'ready', '2026-12-22']])
  assert.deepEqual(await heardReady(sql, async () => { throw new Error('twice') }, e), [], 'negative: never twice')
  const bad = await fresh(), f = engine()
  await orderMap(bad, { area: areaOf(TENERIFE), by: 42 }, f)
  Object.assign(f.held.get(TENERIFE.id), { state: 'failed', why: 'network' })
  const why = []
  await heardReady(bad, async (a) => { why.push([a.state, a.why]); return true }, f)
  assert.deepEqual(why, [['failed', 'network']])
})

test('a neighbour loaded it before — ready at the press: the person sees it at once, no message to the chat', async () => {
  const sql = await fresh(), e = engine()
  const ask = async (action, input) => { const r = await e.ask(action, input); if (action === 'order') Object.assign(e.held.get(input.area), { state: 'ready', percent: 100 }); return r.ok && action === 'order' ? { ok: true, area: e.held.get(input.area) } : r }
  assert.equal((await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, { ask })).area.state, 'ready')
  assert.deepEqual(await heardReady(sql, async () => { throw new Error('no message') }, { ask }), [])
})

test('NEGATIVE: the engine refuses, sleeps or is gone — nothing enters or leaves the list, and the kept rows stay', async () => {
  const sql = await fresh(), e = engine()
  e.refuse = 'too-big'
  assert.deepEqual(await orderMap(sql, { area: areaOf(TENERIFE) }, e), { ok: false, reason: 'too-big' })
  assert.deepEqual(await orderMap(sql, { area: null }, e), { ok: false, reason: 'no-area' })
  assert.deepEqual(await mapsKept(sql), [])
  e.refuse = null
  await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, e)
  e.off = 'silent'
  const now = await mapsNow(sql, e)
  assert.deepEqual([now.away, now.areas.length], ['silent', 1])
  assert.deepEqual(await dropMap(sql, TENERIFE.id, e), { ok: false, reason: 'away', away: 'silent' })
  assert.equal((await mapsKept(sql)).length, 1, 'a row never vanishes while its file stays there')
  e.off = null
  assert.deepEqual(await dropMap(sql, TENERIFE.id, e), { ok: true })
  assert.deepEqual([await mapsKept(sql), e.held.size], [[], 0])
  assert.deepEqual(await dropMap(sql, '../etc', e), { ok: false, reason: 'no-area' })
})

test('two at one time: a press while the engine is answering an older look — the stopped area never comes back, the new one stays; «загружена» once', async () => {
  const sql = await fresh(), e = engine()
  await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, e)
  const LONDON = { ...TENERIFE, id: 'c1159151577', kind: 'city', name: 'Лондон' }
  const late = { ask: async (action, input) => { const r = structuredClone(await e.ask(action, input)); await dropMap(sql, TENERIFE.id, e); await orderMap(sql, { area: areaOf(LONDON), by: 42 }, e); return r } }
  assert.deepEqual((await mapsNow(sql, late)).areas.map((a) => a.name), ['Лондон'], 'the look that began before the press')
  assert.deepEqual((await mapsKept(sql)).map((a) => [a.name, a.state]), [['Лондон', 'loading']])
  Object.assign(e.held.get(LONDON.id), { state: 'ready', percent: 100 })
  let heard = 0
  const tell = async () => { heard++; await new Promise((ok) => setTimeout(ok, 5)); return true }
  await Promise.all([heardReady(sql, tell, e), heardReady(sql, tell, e), mapsNow(sql, e)])
  assert.equal(heard, 1, 'the engine\'s call and the open screen in one second')
})

test('the engine lost our file — the row stays and says so; an order brings it back', async () => {
  const sql = await fresh(), e = engine()
  await orderMap(sql, { area: areaOf(TENERIFE), by: 42 }, e)
  e.held.clear()
  assert.deepEqual((await mapsNow(sql, e)).areas.map((a) => a.state), ['gone'])
  assert.equal((await orderMap(sql, { area: (await mapsKept(sql))[0], by: 42 }, e)).ok, true)
  assert.deepEqual((await mapsNow(sql, e)).areas.map((a) => a.state), ['loading'])
})

test('the picture looks where the person was last inside the area; a point elsewhere is not it', async () => {
  const sql = await fresh()
  const ready = { ...areaOf(TENERIFE), state: 'ready' }
  assert.equal((await withEyes(sql, [ready]))[0].eye, null)
  await sql("INSERT INTO tg_places (id, at, lat, lon, accuracy, source) VALUES ('p1', 10, 51.5, -0.12, 5, 'point'), ('p2', 5, 28.1227, -16.726, 5, 'point')")
  assert.deepEqual((await withEyes(sql, [ready]))[0].eye, { lat: 28.1227, lon: -16.726 }, 'London is newer, but not on the island')
  assert.ok(!('eye' in (await withEyes(sql, [{ ...ready, state: 'loading' }]))[0]))
})

test('the road to the engine: its own answers pass, a silent one is told apart from one this node does not have; the element is named by what it gives', async () => {
  const seen = []
  const fetchNeighbour = async (id, path, init) => { seen.push([id, path, JSON.parse(init.body)]); return new Response(JSON.stringify({ ok: false, reason: 'not-found' })) }
  assert.deepEqual(await askAreas('find', { text: 'Ывапролдж', lang: 'ru' }, { fetchNeighbour }), { ok: false, reason: 'not-found' })
  assert.deepEqual(seen, [['provides:areas', '/api/areas', { action: 'find', text: 'Ывапролдж', lang: 'ru' }]])
  assert.equal((await askAreas('state', {}, { fetchNeighbour: async () => { throw new Error('fetch failed') } })).away, 'silent')
  assert.equal((await askAreas('state', {}, { fetchNeighbour: async () => { throw new Error('the core gave no key for «provides:areas»: no element on this node gives «areas»') } })).away, 'none')
  assert.equal((await askAreas('state', {}, { fetchNeighbour: async () => new Response('<html>', { status: 502 }) })).away, 'silent')
  assert.equal(awayOf('The operation was aborted due to timeout'), 'silent')
  const asked = []
  const was = globalThis.fetch
  globalThis.fetch = async (url) => { asked.push(String(url)); return new Response(JSON.stringify({ ok: true, to: 's1f03', port: 24698, key: 'k' })) }
  try {
    const door = await neighbourDoor('provides:areas-test', { env: { SETTINGS_SECRET: 'own', ARCHITECT_URL: 'http://localhost:24680' } })
    assert.deepEqual([asked[0], door.id, door.url], ['http://localhost:24680/api/node/pair-key?provides=areas-test', 's1f03', 'http://127.0.0.1:24698'])
  } finally { globalThis.fetch = was }
})

test('a piece of the picture: only the engine\'s own kinds of address, the packing stays here, a refusal passes as it is', async () => {
  const seen = []
  const fetchNeighbour = async (id, path, init) => { seen.push([path, init.headers]); return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'application/x-protobuf', 'content-encoding': 'gzip', 'x-secret': 'no', etag: 'e1' } }) }
  const r = await askPicture('tiles/12/1857/1713', {}, { fetchNeighbour })
  assert.deepEqual([r.status, r.headers, r.body.byteLength], [200, { 'content-type': 'application/x-protobuf', etag: 'e1' }, 3])
  await askPicture('fonts/Noto Sans Regular/0-255.pbf', {}, { fetchNeighbour })
  await askPicture('file/r1159102853.pmtiles', { range: 'bytes=0-9' }, { fetchNeighbour })
  assert.deepEqual(seen, [['/api/picture/tiles/12/1857/1713', {}], ['/api/picture/fonts/Noto%20Sans%20Regular/0-255.pbf', {}], ['/api/picture/file/r1159102853.pmtiles', { range: 'bytes=0-9' }]])
  for (const bad of ['../areas', 'tiles/../../areas', 'areas', 'http://x', 'tiles/1?x=1']) assert.equal((await askPicture(bad, {}, { fetchNeighbour })).status, 404, bad)
  assert.equal(seen.length, 3, 'a wrong address never reaches the engine')
  assert.equal((await askPicture('style.json', {}, { fetchNeighbour: async () => { throw new Error('asleep') } })).status, 503)
})

test('the words: the weight, the message with its button, a reason nobody taught us, the button of an answer that needs a map', () => {
  assert.deepEqual([sizeWords(25961464, 'ru'), sizeWords(99218788, 'en'), sizeWords(10, 'ru'), sizeWords(null, 'ru')], ['26 МБ', '99 MB', 'меньше 1 МБ', null])
  const m = mapsMessage({ name: 'Тенерифе', state: 'ready', bytes: 25961464 }, 'ru')
  assert.deepEqual(m, { text: '🗺 Карта «Тенерифе» загружена, 26 МБ. Работает без интернета, прямо на твоём компьютере.', buttons: [{ label: '🗺 Открыть карты', href: '/ru/tg/maps' }] })
  assert.match(mapsMessage({ name: 'Лондон', state: 'failed', why: 'x-new-code' }, 'ru').text, /не загрузилась: что-то пошло не так/)
  assert.equal(whyWords('too-big', 'ru'), 'на компьютере не хватает места или памяти')
  assert.deepEqual(loadButton('ru', 'Коста Адехе'), { label: '🗺 Загрузить карту', href: '/ru/tg/maps?find=%D0%9A%D0%BE%D1%81%D1%82%D0%B0%20%D0%90%D0%B4%D0%B5%D1%85%D0%B5' })
})
