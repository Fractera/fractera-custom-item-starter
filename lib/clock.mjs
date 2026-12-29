// THE CLOCK OF THIS ELEMENT IS ITS PERSON'S, NEVER THE MACHINE'S (core step 1034; Roma, 2026-12-28: «на этой планете ни хрена не три часовых пояса»).
// Every `getHours()`, `new Date(y, m - 1, d, h, mi)` and `ymd()` here counts in the zone of its PROCESS, and a process takes the machine's. ✗ That
// day: a server in Berlin, its person on the Canaries, and a letter of 23:30 lay under the next day. One line at the start cures every such line
// at once: the process takes the person's zone before the first hour is read.
//   setClock()   `zone.json` of this element's channel (the node keeps it beside the person's language) → the TZ the node gave at the start
//                (the architect's) → the machine's own zone, said by the caller. Returns { tz, from: 'person' | 'node' | 'machine' }.
// Set even when TZ is given: Windows reads no TZ when a process starts, only when the process sets it itself. The server's minute clock calls it every
// minute: a person who changed their clock is heard without a restart. `TZ_GIVEN` — the zone the process was started with, kept once: the machine's, by
// which the entries of before were written (`lib/cron/zoned.mjs`); a node that gives TZ gives it too.
//   zoneNow()    the name of the zone this process counts by at this moment.
// Who calls it: instrumentation.ts before anything else, and a script that reads or writes an hour — its FIRST import is
// `lib/clock-here.mjs`; a build takes the TZ the node gives it. What it cannot cure is a day cut out of UTC (`toISOString().slice(0, 10)`): the guard `check:two-places` refuses it.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { envFile, parseEnv } from './live-env.mjs'

/** The zone as it was named, or null when nobody knows it: `Intl` would answer India with «Asia/Calcutta», a name newer systems keep no file for. */
const known = (tz) => { try { const name = String(tz ?? '').trim(); return name && new Intl.DateTimeFormat('en', { timeZone: name }) ? name : null } catch { return null } }
/** The zone the process counts by when nobody named one: the machine's. */
const machines = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
/** The element's data folder: of the process, else what its own `.env.local` says (a script started by hand). */
export function dataDirOf(env = process.env) {
  if (env.SERVICE_DATA_DIR?.trim()) return env.SERVICE_DATA_DIR.trim()
  try { return parseEnv(readFileSync(envFile(), 'utf8')).get('SERVICE_DATA_DIR')?.trim() || null } catch { return null }
}

/** What this process counted by before a person's clock was put over it. Their file is gone while the process lives — another bot, another person — and it goes back there, never on by the hour of whoever was here before. */
let began = null

export function zoneHere(env = process.env) {
  const dir = dataDirOf(env)
  let own = null
  try { own = dir ? known(JSON.parse(readFileSync(join(dir, 'channel', 'telegram', 'zone.json'), 'utf8')).tz) : null } catch { /* nobody said it yet */ }
  if (own) return { tz: own, from: 'person' }
  const first = env === process.env ? began : null, given = known(first ? first.tz : env.TZ)
  return given ? { tz: given, from: 'node' } : { tz: first?.machines ?? machines(), from: 'machine' }
}

let named = [null, '']
export function zoneNow() {
  const raw = process.env.TZ ?? ''
  if (named[0] !== raw) named = [raw, known(raw) ?? machines()]
  return named[1]
}

export function setClock(env = process.env) {
  if (!began || process.env.TZ_GIVEN === undefined) began = { tz: known(process.env.TZ), machines: machines() }
  process.env.TZ_GIVEN ??= known(process.env.TZ) ?? machines()
  const zone = zoneHere(env)
  if (zone.from !== 'machine' || process.env.TZ) process.env.TZ = zone.tz
  return zone
}

/** The day and the hour on the person's wall: «2026-12-28», «2026-12-28 23:30». */
const pad = (n) => String(n).padStart(2, '0')
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const wallOf = (d = new Date()) => `${dayOf(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
