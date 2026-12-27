// ONE HAND ON THE CALENDAR AND THE EVENTS (core step 1011-2). The element's server (its minute, its doors) and the agent's command are different processes
// that write the same `data/cron.json` and the same tables. ✗ Measured 2026-12-24 on the pen of before: two of them, 150 entries each — the calendar kept 115 and
// 106, 52 writes fell. So whoever writes takes this lock first: a file only one process can create. It holds for as long as one fact is decided and done — a
// few milliseconds; the others wait their turn. A process that died with it in its hand is seen by its number, one that hangs — by a file
// that did not change while the waiting one looked at it. 🔒 Never by the file's age: a computer that slept, or a clock that jumped, makes a living hand look old, and two would write at once.
import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdirSync, readFileSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'

/** The holder touches its file this often; one untouched this long belongs to nobody. */
const BEAT = 5_000
const STALE = 30_000
/** Longer than this nobody waits: the caller hears it in words, nothing was written. */
export const WAIT_MAX = 60_000

// Next may load this module more than once in one server: what is held is known to the process, not to the copy
const HELD = (globalThis[Symbol.for('fractera.engine.held')] ??= new AsyncLocalStorage())
const lockFile = (dir) => join(dir, 'data', '.engine.lock')
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms) })
const alive = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }

/** On Windows a file another process has just let go may still be on its way out, and making it again answers with one of these instead of «it is there»: the next look decides. */
const GOING = process.platform === 'win32' ? ['EEXIST', 'EPERM', 'EACCES', 'EBUSY'] : ['EEXIST']
const create = (file) => { try { writeFileSync(file, `${process.pid}`, { flag: 'wx' }); return true } catch (e) { if (GOING.includes(e.code)) return false; throw e } }
/** Nobody holds it any more: its process is gone, or the file stood untouched all the time THIS call looked at it. @param {Map<string, { mark: string, from: number }>} seen */
function abandoned(file, seen) {
  try {
    const { mtimeMs, ino } = statSync(file), pid = Number(readFileSync(file, 'utf8')), mark = `${ino} ${mtimeMs} ${pid}`, now = performance.now()
    if (seen.get(file)?.mark !== mark) seen.set(file, { mark, from: now })
    const still = now - seen.get(file).from
    return Number.isInteger(pid) && pid > 0 ? !alive(pid) || still > STALE : still > 1_000
  } catch { return false } // it was let go this very moment
}
/** An abandoned lock is taken away by one process alone: two of them could each take away what the other has just made. */
function clear(file, seen) {
  const broom = `${file}.clear`
  if (!create(broom)) { if (abandoned(broom, seen)) { try { unlinkSync(broom) } catch { /* another one did */ } } return }
  try { if (abandoned(file, seen)) unlinkSync(file) } catch { /* it is gone already */ } finally { try { unlinkSync(broom) } catch { /* gone */ } }
}

/** Is the hand taken by this very call — whoever writes inside must not ask for it again. */
export const inHand = () => HELD.getStore() === true

/** `act` with the element's one hand. @template T @param {string} dir — the element's folder @param {() => Promise<T> | T} act @returns {Promise<T>} */
export async function withHand(dir, act) {
  if (inHand()) throw new Error('the engine\'s hand is taken already: a fact is never told from inside another one')
  const file = lockFile(dir)
  mkdirSync(join(dir, 'data'), { recursive: true })
  const from = performance.now(), seen = new Map()
  for (let turn = 0; !create(file); turn++) {
    if (performance.now() - from > WAIT_MAX) throw new Error('the calendar is busy: another process of this element holds it for a minute already — nothing was written, try again')
    if (abandoned(file, seen)) clear(file, seen)
    await sleep(Math.min(2 + turn, 25) + Math.random() * 5)
  }
  const beat = setInterval(() => { const at = new Date(); try { utimesSync(file, at, at) } catch { /* taken away */ } }, BEAT)
  beat.unref()
  try { return await HELD.run(true, async () => act()) } finally { clearInterval(beat); try { unlinkSync(file) } catch { /* gone */ } }
}
