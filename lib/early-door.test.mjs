// 1013-2, 1013-3: the first questions leave with the first frame and are asked once; pages load ahead few and late.
import assert from 'node:assert/strict'
import test from 'node:test'
import { isoOf } from './day-words.mjs'
import { monthsOf, spanOf } from './day/shown.mjs'
import { askDoor, earlyStart } from './early-door.mjs'
import { choose, FEW } from './tg-ahead.mjs'

const answer = (body) => ({ ok: true, status: 200, json: async () => body })
test('the inline start asks each door once, today by the same spans the day\'s screen asks with, and the island takes that answer', async () => {
  const asked = []
  globalThis.window = {}
  globalThis.fetch = async (u) => { asked.push(u); return answer({ n: asked.length }) }
  new Function('window', 'fetch', earlyStart([{ url: '/ru/tg/api/agent' }, { url: '/ru/tg/api/day', day: true }]))(window, fetch)
  const iso = isoOf(new Date()), s = spanOf(iso), m = monthsOf(iso), day = `/ru/tg/api/day?from=${s.from}&to=${s.to}&mfrom=${m.from}&mto=${m.to}`
  assert.deepEqual(asked, ['/ru/tg/api/agent', day])
  const three = await Promise.all([1, 2, 3].map(() => askDoor('/ru/tg/api/agent')))
  assert.deepEqual(three.map((r) => r.body.n), [1, 1, 1]); assert.equal((await askDoor(day)).body.n, 2); assert.equal(asked.length, 2)
  assert.equal((await askDoor('/ru/tg/api/agent', { fresh: true })).body.n, 3, 'a refresh asks anew'); assert.equal((await askDoor('/ru/tg/api/agent')).body.n, 3)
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
  assert.deepEqual(asked, [`/ru/mail/api/mail?day=${isoOf(new Date())}`])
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
