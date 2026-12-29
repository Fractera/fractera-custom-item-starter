// 1036-5: a window has one clock, the one its element's person lives by, whatever the device that looks thinks of the hour.
import assert from 'node:assert/strict'
import test from 'node:test'
import { turnsOf } from './clock-page.mjs'

let n = 0
/** A window of its own: the module is read anew, as every page reads it. @param {object} [win] */
async function windowOf(win) {
  if (win) globalThis.window = win; else delete globalThis.window
  try { return await import(`./clock-window.mjs?${n++}`) } finally { delete globalThis.window }
}
const NOW = Date.parse('2026-12-29T17:00:00Z'), told = (tz) => ({ tz, turns: turnsOf(tz, NOW) })

test('two phones, one element, one moment: the hour and the day of its person on both', async () => {
  const was = process.env.TZ
  try {
    for (const tz of ['Asia/Tokyo', 'Asia/Vladivostok', 'America/New_York']) {
      process.env.TZ = tz
      const { theClock } = await windowOf({ __clock: told('Asia/Vladivostok') }), c = theClock()
      assert.deepEqual([c.tz, c.dayAt(NOW), c.timeAt(NOW), c.hour(NOW, 'ru')], ['Asia/Vladivostok', '2026-12-30', '03:00', '03:00'], tz)
    }
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was }
})
test('nobody told: a visitor of a public page sees their own hours; the server counts by the zone its process lives by, a changed one too', async () => {
  const was = process.env.TZ
  try {
    for (const win of [{}, undefined]) {
      const { theClock } = await windowOf(win)
      for (const [tz, day, hour] of [['Asia/Tokyo', '2026-12-30', '02:00'], ['America/New_York', '2026-12-29', '12:00']]) {
        process.env.TZ = tz
        const c = theClock()
        assert.deepEqual([c.tz, c.dayAt(NOW), c.timeAt(NOW)], [null, day, hour])
        assert.equal(c.momentOf('2027-07-01', '10:30'), new Date(2027, 6, 1, 10, 30).getTime())
      }
    }
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was }
})
test('the door names another wall: every screen is drawn again, once; the same words again draw nothing', async () => {
  const { theClock, tellClock, onClock } = await windowOf({ __clock: told('Asia/Vladivostok') })
  let drawn = 0
  const off = onClock(() => drawn++), first = theClock()
  tellClock(told('Asia/Vladivostok'), { at: Date.now(), came: performance.now() })
  assert.deepEqual([drawn, theClock() === first], [0, true])
  tellClock(told('America/New_York'), { at: Date.now(), came: performance.now() })
  assert.deepEqual([drawn, theClock() === first, theClock().timeAt(NOW)], [1, false, '12:00'])
  off(); tellClock(told('Asia/Tokyo')); assert.equal(drawn, 1)
})
test('a phone that runs an hour wrong: «now» is the server\'s moment, and the screens hear of it', async () => {
  const { theClock, tellClock, onClock } = await windowOf({ __clock: told('Asia/Vladivostok') })
  let drawn = 0
  onClock(() => drawn++)
  const real = Date.now() - 3_600_000
  tellClock(told('Asia/Vladivostok'), { at: real, came: performance.now() })
  assert.ok(Math.abs(theClock().now() - real) < 2000); assert.equal(drawn, 1)
})
test('a screen reached without a document of its own starts from what it was drawn with; a window that was told keeps what it knows; the server keeps nothing', async () => {
  const open = await windowOf({}), known = await windowOf({ __clock: told('Asia/Tokyo') }), server = await windowOf()
  globalThis.window = {}
  try { open.beginClock(told('Asia/Vladivostok')); known.beginClock(told('Asia/Vladivostok')) } finally { delete globalThis.window }
  server.beginClock(told('Asia/Vladivostok'))
  assert.deepEqual([open, known, server].map((m) => m.theClock().tz), ['Asia/Vladivostok', 'Asia/Tokyo', null])
})
