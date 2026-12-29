// 1013-2, 1013-3: the first questions leave with the first frame and are asked once; pages load ahead few and late.
import assert from 'node:assert/strict'
import test from 'node:test'
import { turnsOf } from './clock-page.mjs'
import { wallBy } from './clock-wall.mjs'
import { askDoor, earlyStart } from './early-door.mjs'
import { choose, FEW } from './tg-ahead.mjs'
import table from './zones.json' with { type: 'json' }

const answer = (body) => ({ ok: true, status: 200, json: async () => body })
test('the inline start asks each door once, today by the same spans the day\'s screen asks with, and the island takes that answer', async () => {
  const asked = []
  const turns = turnsOf('Asia/Vladivostok'), w = wallBy(turns), today = w.dayAt(Date.now())
  globalThis.window = { __clock: { tz: 'Asia/Vladivostok', turns } }
  globalThis.fetch = async (u) => { asked.push(u); return answer({ n: asked.length }) }
  new Function('window', 'fetch', earlyStart([{ url: '/ru/tg/api/agent' }, { url: '/ru/tg/api/day', day: true }]))(window, fetch)
  const s = w.spanOf(today), m = w.monthsOf(today), day = `/ru/tg/api/day?from=${s.from}&to=${s.to}&mfrom=${m.from}&mto=${m.to}`
  assert.deepEqual(asked, ['/ru/tg/api/agent', day])
  const three = await Promise.all([1, 2, 3].map(() => askDoor('/ru/tg/api/agent')))
  assert.deepEqual(three.map((r) => r.body.n), [1, 1, 1]); assert.equal((await askDoor(day)).body.n, 2); assert.equal(asked.length, 2)
  assert.equal((await askDoor('/ru/tg/api/agent', { fresh: true })).body.n, 3, 'a refresh asks anew'); assert.equal((await askDoor('/ru/tg/api/agent')).body.n, 3)
})
test('1036-5: the inline start counts today and its midnights as the screen does, in every zone of the planet, on the nights the clocks change too', () => {
  const asked = []
  let now = 0
  class At extends Date { constructor(...a) { super(...(a.length ? a : [now])) } static now() { return now } }
  const run = new Function('window', 'fetch', 'Date', earlyStart([{ url: '/d', day: true }, { url: '/m', iso: true }]))
  for (const tz of Object.keys(table.names)) for (now of ['2026-12-29T17:00:00Z', '2027-03-28T00:40:00Z', '2027-04-03T23:10:00Z', '2027-10-31T00:20:00Z', '2026-01-01T03:00:00Z'].map((t) => Date.parse(t))) {
    const turns = turnsOf(tz, now), w = wallBy(turns), today = w.dayAt(now), s = w.spanOf(today), m = w.monthsOf(today)
    run({ __clock: { tz, turns } }, async (u) => { asked.push(u); return answer({}) }, At)
    assert.deepEqual(asked.splice(0), [`/d?from=${s.from}&to=${s.to}&mfrom=${m.from}&mto=${m.to}`, `/m?day=${today}`], `${tz} ${new Date(now).toISOString()}`)
  }
})
test('one event, one question: three parts of a screen that ask anew at the same moment get one answer, the next moment is asked again', async () => {
  let n = 0
  globalThis.window = {}
  globalThis.fetch = async () => answer({ n: ++n })
  const got = await Promise.all([1, 2, 3].map(() => askDoor('/same', { fresh: true })))
  assert.deepEqual(got.map((r) => r.body.n), [1, 1, 1])
  await new Promise((r) => setTimeout(r, 5))
  assert.equal((await askDoor('/same', { fresh: true })).body.n, 2)
})
test('1036-4: an answer says when it came, not when somebody took it: a moment inside it is that much older', async () => {
  globalThis.window = {}
  globalThis.fetch = async () => answer({})
  new Function('window', 'fetch', earlyStart([{ url: '/ru/tg/api/clock' }]))(window, fetch)
  await window.__early['/ru/tg/api/clock'].got
  const later = performance.now() + 40
  while (performance.now() < later) { /* the scripts of the page wake up */ }
  const early = await askDoor('/ru/tg/api/clock'), now = performance.now()
  assert.ok(now - early.came >= 40, `${now - early.came} ms ago`)
  const own = await askDoor('/ru/tg/api/clock', { fresh: true })
  assert.ok(own.came >= now && own.came <= performance.now())
})
test('1015: a door asked of today by its date', async () => {
  const asked = []
  globalThis.window = {}
  globalThis.fetch = async (u) => { asked.push(u); return answer({}) }
  new Function('window', 'fetch', earlyStart([{ url: '/ru/mail/api/mail', iso: true }]))(window, fetch)
  const d = new Date(), pad = (n) => String(n).padStart(2, '0')
  assert.deepEqual(asked, [`/ru/mail/api/mail?day=${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`], 'a page nobody told whose hour it is: its visitor\'s own')
})
test('negative: an early question that failed is asked again; a door that failed is not remembered; an address cannot close the script', async () => {
  let n = 0
  globalThis.window = { __early: { '/a': { at: Date.now(), got: Promise.reject(new Error('network')) } } }
  globalThis.fetch = async () => { n++; if (n === 2) throw new Error('network'); return answer({ n }) }
  assert.equal((await askDoor('/a')).body.n, 1)
  await assert.rejects(askDoor('/b')); assert.equal((await askDoor('/b')).body.n, 3)
  assert.ok(!earlyStart([{ url: '</script><b>' }]).includes('</script>'))
})
test('ahead: in sight, few, once each, in their order; never the screen itself, another site or a link below the screen', () => {
  const l = (href, top) => ({ href, top, bottom: top + 50 }), at = { height: 800, here: '/ru/tg' }
  assert.deepEqual(choose([l('/c', 300), l('/a', 100), l('/a', 120), l('/ru/tg', 10), l('https://x.y', 20), l('/low', 900), l('/up', -80), l('/b', 200)], at).map((x) => x.href), ['/a', '/b', '/c'])
  assert.equal(choose(Array.from({ length: 50 }, (_, i) => l(`/p${i}`, i)), at).length, FEW)
})
