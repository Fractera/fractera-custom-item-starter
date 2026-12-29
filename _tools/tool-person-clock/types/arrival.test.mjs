// When a device tells the door that it has come from elsewhere (core step 1036-6). The store, the door and the device are drawn here: Madrid, London, an hour set by hand.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrivals, saysOf } from './arrival.mjs'

const MAD = 'Europe/Madrid', LON = 'Europe/London', PLACE = { [MAD]: 60, [LON]: 0 }
/** A device and its door. `at` — what the device says, `store` — what it holds (`closed` — it keeps nothing), `lost` — the next word does not arrive. */
function world({ closed = false } = {}) {
  const w = { at: { tz: MAD, off: 60, own: 60 }, held: null, asked: 0, said: [], lost: false, silent: false, slow: null }
  w.clock = arrivals({
    ask: async () => { const n = ++w.asked; if (w.slow) await w.slow; return `answer ${n}` },
    device: () => (w.silent ? null : w.at),
    tell: async (body) => { w.said.push(body); await null; return w.lost ? null : { answer: `moved ${w.said.length}`, place: Object.keys(PLACE).find((z) => PLACE[z] === body.phone.off) ?? null } },
    read: () => (closed ? null : w.held),
    write: (text) => { if (!closed) w.held = text },
  })
  w.goes = (tz, off = PLACE[tz]) => { w.at = { tz, off, own: PLACE[tz] } }
  return w
}

test('a new device says where it stands once; at home it says nothing more, however often it is opened', async () => {
  const w = world()
  assert.equal(await w.clock(false), 'moved 1')
  assert.deepEqual(w.said, [{ phone: { tz: MAD, off: 60 }, before: null }])
  for (let i = 0; i < 5; i++) assert.match(await w.clock(true), /^answer/)
  assert.equal(w.said.length, 1)
})
test('it flew to London: one word with the place it stood in, and the door\'s answer to it is drawn; back home it is said again', async () => {
  const w = world()
  await w.clock(false)
  w.goes(LON)
  assert.equal(await w.clock(true), 'moved 2')
  assert.match(await w.clock(true), /^answer/)
  w.goes(MAD)
  await w.clock(true)
  assert.deepEqual(w.said.slice(1), [{ phone: { tz: LON, off: 0 }, before: MAD }, { phone: { tz: MAD, off: 60 }, before: LON }])
})
test('three parts of a screen ask at once: one word, one answer for all; who had asked before it and was answered after it hears it too', async () => {
  const w = world()
  assert.deepEqual(await Promise.all([w.clock(false), w.clock(false), w.clock(false)]), ['moved 1', 'moved 1', 'moved 1'])
  w.goes(LON)
  let free
  w.slow = new Promise((r) => { free = r })
  const late = w.clock(true)
  w.slow = null
  assert.equal(await w.clock(true), 'moved 2')
  free()
  assert.equal(await late, 'moved 2', 'its own answer was given before the question was raised')
  assert.equal(w.said.length, 2)
  assert.match(await w.clock(true), /^answer/, 'and who asks later hears the door itself')
})
test('a word lost on the way: the screen draws what it had, nothing is remembered, the next opening says it again', async () => {
  const w = world()
  await w.clock(false)
  w.goes(LON)
  w.lost = true
  assert.match(await w.clock(true), /^answer/)
  assert.equal(JSON.parse(w.held).says, MAD)
  w.lost = false
  assert.equal(await w.clock(true), 'moved 3')
  assert.equal(JSON.parse(w.held).place, LON)
})
test('an hour set by hand is an arrival as well, and so is the way back: the place the door took it for goes with it', async () => {
  const w = world()
  await w.clock(false)
  w.goes(MAD, 0)
  assert.equal(await w.clock(true), 'moved 2')
  assert.match(await w.clock(true), /^answer/)
  w.goes(MAD)
  await w.clock(true)
  assert.deepEqual(w.said.slice(1), [{ phone: { tz: MAD, off: 0 }, before: MAD }, { phone: { tz: MAD, off: 60 }, before: LON }])
  assert.deepEqual([saysOf({ tz: MAD, off: 60, own: 60 }), saysOf({ tz: MAD, off: 0, own: 60 }), saysOf({ tz: MAD, off: 120, own: 120 })], [MAD, `${MAD} -60`, MAD], 'summer time is no arrival')
})
test('a store that keeps nothing or keeps nonsense: once for a window, never a storm; a door that said nothing is told nothing', async () => {
  const w = world({ closed: true })
  for (let i = 0; i < 3; i++) await w.clock(true)
  assert.equal(w.said.length, 1)
  const n = world()
  n.held = '{"says":7'
  await n.clock(false)
  assert.deepEqual([n.said.length, JSON.parse(n.held)], [1, { says: MAD, place: MAD }])
  n.goes(LON)
  n.silent = true
  assert.match(await n.clock(true), /^answer/)
  assert.equal(n.said.length, 1)
})
