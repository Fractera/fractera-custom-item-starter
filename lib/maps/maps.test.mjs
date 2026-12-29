// The person's street maps, the cabin's half (core step 996, part 1; npm run test:maps): the list, the two presses, the engine that sleeps, the one
// message «загружена». A real SQLite in memory, a fake engine; no network, no Telegram.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { neighbourDoor } from '../neighbour.mjs'
import { areaOf, dropMap, heardReady, mapsKept, mapsNow, orderMap, withEyes } from './areas.mjs'
import { askAreas, askPicture, awayOf } from './engine.mjs'
import { placeByName, placesBy, questionOf } from './place.mjs'
import { countRoad, keepRoad, roadKept, straightMinutes } from './road.mjs'
import { ROAD_DEFAULT, usualTrip } from './road-ends.mjs'
import { loadButton, mapsMessage, sizeWords, whyWords } from './words.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { addPoint } from '../projects/places.mjs'
import { limit } from '../../scripts/proof-limit.mjs'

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

test('996-2: in an element of two the picture never looks where the other one was', async () => {
  const sql = await fresh()
  const ready = { ...areaOf(TENERIFE), state: 'ready' }
  await addPoint(sql, { lat: 28.1227, lon: -16.726, who: '43', at: 10 })
  await addPoint(sql, { lat: 28.0478, lon: -16.5789, who: '42', at: 5 })
  assert.deepEqual((await withEyes(sql, [ready], { who: '42', alone: false }))[0].eye, { lat: 28.0478, lon: -16.5789 }, 'her point is newer, and it is hers')
  assert.equal((await withEyes(sql, [ready], { who: null, alone: false }))[0].eye, null, 'nobody named — nobody\'s point')
  await addMyPlace(sql, { person: { who: '44', alone: false }, name: 'Дом', lat: 28.4, lon: -16.5, kind: 'home' })
  assert.deepEqual((await withEyes(sql, [ready], { who: '44', alone: false }))[0].eye, { lat: 28.4, lon: -16.5 }, 'no track of theirs — their own place')
})

test('996-2: words, a link among words and a tap become one question each; an answer becomes rows, a guess stays a guess', async () => {
  const near = { lat: 28.09, lon: -16.72 }
  assert.deepEqual(questionOf({ words: ' Leroy  Merlin ', near, lang: 'ru' }), { text: 'Leroy Merlin', near, lang: 'ru' })
  assert.deepEqual(questionOf({ words: 'Leroy Merlin https://maps.app.goo.gl/abc?g=1 ', near, lang: 'ru' }), { link: 'https://maps.app.goo.gl/abc?g=1', lang: 'ru' })
  assert.deepEqual(questionOf({ words: 'дом', point: near, lang: 'ru' }), { point: near, lang: 'ru' }, 'a tap is asked by its point, whatever is written in the field')
  assert.equal(questionOf({ words: ' x ' }), null)
  const asked = []
  const find = async (q) => { asked.push(q); return { ok: true, places: [
    { point: { lat: 28.121274, lon: -16.746335 }, name: 'Leroy Merlin', address: 'Las Nieves, Adeje', source: 'osm', exact: true },
    { point: { lat: 28.0925, lon: -16.7335 }, name: '28.09250, -16.73350', address: 'Avenida Jardines del Duque, Miraverde', source: 'coordinates', exact: false, away: 33.4 },
    { point: { lat: 999, lon: 0 }, name: 'nowhere' }, { point: { lat: 28, lon: -16 }, name: 'Сиам-парк', guess: true }] } }
  const r = await placesBy({ words: 'leroy', near, lang: 'ru' }, { find })
  assert.deepEqual(r.found, [
    { lat: 28.121274, lon: -16.746335, name: 'Leroy Merlin', address: 'Las Nieves, Adeje', exact: true, guess: false, kind: false, away: null },
    { lat: 28.0925, lon: -16.7335, name: 'Avenida Jardines del Duque', address: 'Avenida Jardines del Duque, Miraverde', exact: false, guess: false, kind: false, away: 33 },
    { lat: 28, lon: -16, name: 'Сиам-парк', address: null, exact: true, guess: true, kind: false, away: null }])
  const no = (body) => placesBy({ words: 'leroy' }, { find: async () => body })
  assert.deepEqual(await no({ ok: false, reason: 'no-area', state: 'none', area: { id: 'c1', name: 'Париж' } }), { found: [], reason: 'no-area', away: null, area: 'Париж' })
  assert.deepEqual(await no({ ok: false, reason: 'away', away: 'none' }), { found: [], reason: 'away', away: 'none', area: null })
  assert.equal((await no({ ok: false, reason: 'something-new' })).reason, 'not-found', 'a word nobody taught us is never shown as a code')
  assert.equal((await no({ ok: true, places: [] })).reason, 'not-found')
  assert.equal((await placesBy({ words: '' }, { find })).reason, 'not-found')
  assert.equal(asked.length, 1, 'nothing written — nobody is asked')
})

test('1009: a place a plan names is taken by its own name with nobody asked — never by the word for such places, by a guess, or from an engine that is silent', async () => {
  const by = (places) => placeByName({ words: 'Леруа', near: { lat: 28.09, lon: -16.72 }, lang: 'ru' }, { find: async () => (places ? { ok: true, places } : { ok: false, reason: 'away', away: 'silent' }) })
  const shop = { point: { lat: 28.121274, lon: -16.746335 }, name: 'Leroy Merlin', address: 'Las Nieves, Adeje' }
  assert.equal((await by([shop]))?.name, 'Leroy Merlin')
  assert.equal(await by([{ ...shop, name: 'Clínica dental', kind: true }, shop]), null, 'NEGATIVE: «стоматолог» — the nearest one is not theirs')
  assert.equal(await by([{ ...shop, guess: true }]), null, 'NEGATIVE: a forgiven letter is a question')
  assert.equal(await by([]), null)
  assert.equal(await by(null), null)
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
  assert.deepEqual(m, { text: '🗺 Карта «Тенерифе» загружена, 26 МБ. Её рисует твой узел: чужой сервис не видит, что ты ищешь.', buttons: [{ label: '🗺 Открыть карты', href: '/ru/tg/maps' }] })
  assert.match(mapsMessage({ name: 'Лондон', state: 'failed', why: 'x-new-code' }, 'ru').text, /не загрузилась: что-то пошло не так/)
  assert.equal(whyWords('too-big', 'ru'), 'на компьютере не хватает места или памяти')
  assert.deepEqual(loadButton('ru', 'Коста Адехе'), { label: '🗺 Загрузить карту', href: '/ru/tg/maps?find=%D0%9A%D0%BE%D1%81%D1%82%D0%B0%20%D0%90%D0%B4%D0%B5%D1%85%D0%B5' })
})

// ─── 996-4: how a road is counted ───
const HOME = { lat: 28.0925, lon: -16.7335 }
const WORK = { lat: 28.0862, lon: -16.7305 }

test('996-4: how a road is counted is each person\'s own; a press changes only what it names, a word the screen cannot say changes nothing', async () => {
  const sql = await fresh(), me = { who: '42', alone: false }, other = { who: '43', alone: false }
  assert.deepEqual(await roadKept(sql, me), ROAD_DEFAULT)
  assert.deepEqual(await keepRoad(sql, me, { by: 'foot' }), { by: 'foot', spare: 10, count: 'streets' })
  assert.deepEqual(await keepRoad(sql, me, { spare: 0, count: 'line' }), { by: 'foot', spare: 0, count: 'line' })
  assert.deepEqual(await keepRoad(sql, me, { by: 'rocket', spare: 7, count: null }), { by: 'foot', spare: 0, count: 'line' })
  assert.deepEqual(await roadKept(sql, other), ROAD_DEFAULT, 'negative: the other person keeps their own')
  await sql("UPDATE tg_settings SET value = 'broken' WHERE key = 'road:42'")
  assert.deepEqual(await roadKept(sql, me), ROAD_DEFAULT, 'a broken row is the usual answer, never a dead screen')
})

test('996-4: the streets answer first; without them the straight line answers and says why; half an hour asks nobody and adds nothing', async () => {
  const asked = []
  const line = [[-16.7338, 28.0923], [-16.7316, 28.0897], [-16.7305, 28.0862], ['x', 1]]
  const find = async (q) => { asked.push(q); return { ok: true, by: q.by, metres: 1403.4, minutes: 2.7, line } }
  const r = await countRoad({ from: HOME, to: WORK }, { by: 'car', spare: 10, count: 'streets' }, { find })
  assert.deepEqual(r, { minutes: 3, spare: 10, all: 13, metres: 1403, line: line.slice(0, 3), how: 'streets', why: null })
  assert.deepEqual(asked, [{ from: HOME, to: WORK, by: 'car' }], 'bare points and the way of going, nothing of whose they are')
  const fixed = await countRoad({ from: HOME, to: WORK }, { by: 'car', spare: 10, count: 'fixed' }, { find })
  assert.deepEqual([fixed.all, fixed.spare, fixed.line], [30, 0, null])
  const rough = await countRoad({ from: HOME, to: WORK }, { by: 'foot', spare: 5, count: 'line' }, { find })
  assert.deepEqual([rough.how, rough.why, rough.all, rough.line.length], ['line', null, straightMinutes(760, 'foot') + 5, 2])
  assert.equal(asked.length, 1, 'neither of the two asks the engine')
  for (const [reason, why] of [['no-area', 'no-area'], ['away', 'away'], ['not-found', 'not-found'], ['a-new-word', 'not-found']]) {
    const back = await countRoad({ from: HOME, to: WORK }, { by: 'car', spare: 0, count: 'streets' }, { find: async () => ({ ok: false, reason }) })
    assert.deepEqual([back.how, back.why], ['line', why])
  }
  assert.equal(await countRoad({ from: HOME, to: { lat: 91, lon: 0 } }, ROAD_DEFAULT, { find }), null, 'negative: not a point of the world')
})

test('996-4: by a straight line a farther place never takes fewer minutes, and nobody flies', () => {
  for (const by of ['car', 'foot', 'bicycle']) {
    let was = 0
    for (let km = 0.1; km <= 400; km *= 1.15) { const m = straightMinutes(km * 1000, by); assert.ok(m >= was, `${by}: ${km.toFixed(1)} km takes ${m}, a nearer one took ${was}`); was = m }
  }
  assert.ok(straightMinutes(300_000, 'car') >= 240, 'three hundred kilometres are four hours, not two')
  assert.deepEqual([straightMinutes(2000, 'car'), straightMinutes(2000, 'foot'), straightMinutes(2000, 'bicycle')], [6, 35, 14])
})

test('996-4: the example is their own home and their nearest work; without work — the nearest other place, never next door; without a home — none', () => {
  const p = (id, kind, lat, lon, mine = true) => ({ id, kind, lat, lon, mine })
  const home = p('h', 'home', HOME.lat, HOME.lon), near = p('w1', 'work', WORK.lat, WORK.lon), far = p('w2', 'work', 28.46, -16.25)
  const shop = p('s', 'other', 28.1213, -16.7463), door = p('d', 'other', 28.0926, -16.7335)
  assert.deepEqual([usualTrip([far, near, home, shop]).from.id, usualTrip([far, near, home, shop]).to.id], ['h', 'w1'])
  assert.equal(usualTrip([home, door, shop]).to.id, 's')
  assert.equal(usualTrip([home, door]).to, null)
  assert.equal(usualTrip([near, shop]), null)
  assert.equal(usualTrip([p('a', 'home', 28.09, -16.72, false), near]), null, 'negative: a home another person opened to everyone is not where this one lives')
})

// ✗ 2026-12-23: the secretary read «this node has no maps engine» beside a loaded map — `npm run projects -- maps` asked the engine with the
// environment of the agent's shell, and that shell holds none of the element's keys. Here the REAL command runs in an element of its own folder.
test('`npm run projects -- maps` asks the engine with the element\'s own key, though the shell holds none; an element without a key is told so', async () => {
  const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const dir = mkdtempSync(join(tmpdir(), 'maps-cli-'))
  const element = (name, file) => {
    const el = join(dir, name)
    mkdirSync(el)
    for (const n of readdirSync(REPO)) if (!/^(\.env|\.git$|\.next|data$)/.test(n)) symlinkSync(join(REPO, n), join(el, n), 'junction')
    writeFileSync(join(el, '.env.local'), file)
    return el
  }
  for (const d of ['data', 'logs']) mkdirSync(join(dir, 'node', d), { recursive: true })
  writeFileSync(join(dir, 'node', 'logs', 'runtime.json'), JSON.stringify({ port: 4 }))
  const db = join(dir, 'app.db')
  const file = new Database(db)
  await ensureTables(sqlOnFile(file))
  await sqlOnFile(file)("INSERT INTO tg_settings (key, value, at) VALUES ('maps', ?, 0)", [JSON.stringify([{ id: 'r1', name: 'Tenerife', state: 'ready', bytes: 5e7 }])])
  file.close() // an open file holds its folder on Windows (EBUSY at the end of this test, red there since 23 Dec 2026)
  const stub = join(dir, 'stub.mjs')
  writeFileSync(stub, `globalThis.fetch = async (url, init) => {
  const key = new Headers(init?.headers).get('x-node-key'), at = String(url)
  if (at === 'http://localhost:4/api/node/pair-key?provides=areas' && key === 'its-own') return Response.json({ ok: true, to: 'engine', port: 5, key: 'the-pair' })
  if (at === 'http://127.0.0.1:5/api/areas' && key === 'the-pair') return Response.json({ ok: true, areas: [{ id: 'r1', name: 'Tenerife', state: 'ready', percent: 100, size: { bytes: 5e7, date: '2026-12-22' } }] })
  return Response.json({ ok: false, reason: 'refused ' + at }, { status: 403 })
}\n`)
  const { SETTINGS_SECRET: _a, NODE_DOMAIN_FILE: _b, ARCHITECT_URL: _c, ELEMENT_DIR: _d, ...shell } = process.env
  const run = (el) => spawnSync(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', '--import', pathToFileURL(stub).href, join(el, 'scripts', 'projects.mjs'), 'maps'],
    { cwd: el, env: { ...shell, APP_DB_PATH: db, SERVICE_DATA_DIR: dir, REMOTE_DATA_URL: '', ELEMENT_KEY: '' }, encoding: 'utf8', timeout: limit(60_000) })
  const own = run(element('own', `SETTINGS_SECRET=its-own\nNODE_DOMAIN_FILE=${join(dir, 'node', 'data', 'domain.json')}\n`))
  assert.match(own.stdout, /===PROJECTS_MAPS=== «Tenerife» ready, /, own.stdout + own.stderr)
  assert.doesNotMatch(own.stdout, /no maps engine|does not answer/)
  assert.match(run(element('bare', '')).stdout, /«Tenerife» ready.*no maps engine/, 'negative: an element that is not installed on a node')
  rmSync(dir, { recursive: true, force: true })
})
