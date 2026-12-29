// THE CALENDAR'S TESTS IN OTHER TIME ZONES (core step 921; aifa.dev, 2026-12-06, forwarded by Roma — Telegram 4213, 4217: the template v0.3.268 could not be deployed on any
// server outside UTC — lib/projects/near.test.mjs #7 read «10:00» on the machine's clock against a «now» counted in UTC, and the
// prebuild of every element on a CET server failed). The calendar reads times on THIS machine's clock (lib/cron/pen.mjs), so its tests
// must hold on any clock: each file named here runs again under zones east and west of UTC, as a child process with its own TZ (no
// shell — the same on Linux, macOS and Windows). A machine where a zone cannot be set says so and skips, never passes in silence.
//
//   node scripts/test-zones.mjs <test file> …        exit 1 when a file fails in any zone
import { spawnSync } from 'node:child_process'
import { limit } from './proof-limit.mjs'

const ZONES = ['Europe/Berlin', 'Pacific/Kiritimati', 'America/Los_Angeles']
const files = process.argv.slice(2)
if (!files.length) { console.log('usage: node scripts/test-zones.mjs <test file> …'); process.exit(2) }

// @node — a probe: does this machine take a zone from TZ
const offset = (tz) => spawnSync(process.execPath, ['-e', 'console.log(new Date(2027, 0, 15, 9).getTimezoneOffset())'], { env: { ...process.env, TZ: tz }, encoding: 'utf8', windowsHide: true }).stdout.trim()
if (offset('Europe/Berlin') !== '-60' || offset('Pacific/Kiritimati') !== '-840') {
  console.log('===TEST_ZONES_SKIPPED=== this machine does not take a time zone from TZ — the calendar tests ran on its own clock only')
  process.exit(0)
}

let bad = 0
for (const tz of ZONES) {
  for (const f of files) {
    const r = spawnSync(process.execPath, [f], { env: { ...process.env, TZ: tz }, encoding: 'utf8', windowsHide: true, timeout: limit(120_000) })
    if (r.status === 0) continue
    bad++
    // 921-2 (aifa.dev, 2026-12-07): the failed subtest by name with its error, not the runner's totals
    const lines = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n')
    const named = lines.filter((l) => /^\s*not ok |^\s+(error|location):|^\s+[+-] /.test(l)).slice(0, 12)
    const tail = (named.length ? named : lines.slice(-6)).join('\n')
    console.log(`✗ ${f} in ${tz}\n${tail}`)
  }
}
console.log(bad ? `===TEST_ZONES_FAILED=== ${bad} — a test reads the clock in one zone and counts «now» in another` : `===TEST_ZONES_OK=== ${files.length} files × ${ZONES.length} zones`)
process.exit(bad ? 1 : 0)
