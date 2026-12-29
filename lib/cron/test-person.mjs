// THE PERSON OF A TEST THAT WRITES CALENDAR ENTRIES (core step 1036-3): their clock is confirmed, in the zone this run lives by. The FIRST import of such a test. 🔒 A folder of its own, always:
// on a person's server a test would find the element's real data by `.env.local`, and a deploy would be refused because that person has not pressed «Да, совпадает» yet.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { zoneNow } from '../clock.mjs'

/** This data folder's person has confirmed their clock; `null` — nobody has. */
export function confirmClock(dir, tz = zoneNow()) {
  const file = join(dir, 'channel', 'telegram', 'zone.json')
  mkdirSync(join(dir, 'channel', 'telegram'), { recursive: true })
  if (tz) writeFileSync(file, JSON.stringify({ tz })); else rmSync(file, { force: true })
  return dir
}
export const personDir = mkdtempSync(join(tmpdir(), 'test-person-'))
process.on('exit', () => rmSync(personDir, { recursive: true, force: true }))
process.env.SERVICE_DATA_DIR = confirmClock(personDir)
