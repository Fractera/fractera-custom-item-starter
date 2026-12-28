// GUARD: the day and the hour are the person's (core step 1034). `lib/clock.mjs` gives the process its person's zone, so a line that asks the
// process is right everywhere; a line that goes past it is wrong for everybody who does not live by Greenwich:
//   · a day or an hour cut out of UTC — `toISOString().slice(0, 10)`: in Tokyo it is yesterday until nine in the morning → `dayOf()` / `wallOf()`
//   · a moment made in UTC and shown without a zone — `new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, {…})`: the next day east of +12
//     → the same options with `timeZone: 'UTC'`
//   · a stamp with no zone in SQL — `datetime('now')`, CURRENT_TIMESTAMP: a reader takes it for its own hour → `strftime('%Y-%m-%dT%H:%M:%SZ','now')`
//   · a start without `setClock()` before anything else (instrumentation.ts)
// A day that must be UTC says why, on its line or the line above: `// @utc — <why>`.
//   node scripts/check-clock.mjs [<folder>]     exit 1 with every line; its red control: scripts/check-clock.test.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const dir = resolve(process.argv[2] ?? '.')
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.ts', '*.tsx', '*.mjs', '*.cjs', '*.js'], { cwd: dir, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  .split('\n').filter((f) => f && !/\.test\.|\.test-|test-kit|\.d\.m?ts$|^public\/|^scripts\/check-clock\./.test(f) && existsSync(join(dir, f)))

const RULES = [
  // the whole stamp made fit for a file's name is no day of anybody's
  { bad: (l) => /toISOString\(\)\s*(\.slice|\.substring|\.substr|\.split|\.replace)\(/.test(l) && !/toISOString\(\)\.replace\(\/\[[^\]]*\]\/g/.test(l), say: 'a day or an hour cut out of UTC — dayOf() / wallOf() of lib/clock.mjs' },
  { bad: (l) => /T\d\d:\d\d(:\d\d)?Z[`'"]/.test(l) && /toLocale(Date|Time)?String\(|Intl\.DateTimeFormat\(/.test(l) && !/timeZone/.test(l), say: "a moment made in UTC, shown without a zone — add timeZone: 'UTC'" },
  { bad: (l) => /\b(datetime|date|time)\(\s*'now'\s*\)|\bCURRENT_(TIMESTAMP|DATE|TIME)\b/.test(l), say: "a stamp with no zone — strftime('%Y-%m-%dT%H:%M:%SZ','now')" },
]
const WHY = /@utc\s+—\s+\S/
// the core's own file, the same byte for byte in every element: its day is UTC by its header, as the provider's bill is
const SHARED = new Set(['lib/usage-ledger.cjs'])
const found = []
for (const f of files) {
  if (SHARED.has(f)) continue
  const lines = readFileSync(join(dir, f), 'utf8').split('\n')
  lines.forEach((l, i) => {
    if (/^\s*(\/\/|\*|\/\*|\{\/\*|--)/.test(l) || WHY.test(l) || WHY.test(lines[i - 1] ?? '')) return
    // a call written over several lines is read as one: its options stand below it
    const whole = /toLocale(Date|Time)?String\(|Intl\.DateTimeFormat\(/.test(l) ? lines.slice(i, i + 6).join(' ').split(/\n\n|;\s*$/)[0] : l
    for (const r of RULES) if (r.bad(l) && r.bad(r === RULES[1] ? whole : l)) found.push(`${f}:${i + 1} ${r.say}\n    ${l.trim().slice(0, 160)}`)
  })
}
// the start: the clock is set before the first module that may read an hour
const start = existsSync(join(dir, 'instrumentation.ts')) ? readFileSync(join(dir, 'instrumentation.ts'), 'utf8') : null
if (start !== null) {
  const set = start.indexOf('setClock()'), first = start.search(/await import\((?!["'][^"']*lib\/clock)/)
  if (set < 0 || (first >= 0 && first < set)) found.push('instrumentation.ts: setClock() of lib/clock.mjs stands before every other import of the start')
}

if (found.length) { console.error(`✗ check:clock — the machine's or Greenwich's hour instead of the person's:\n  ${found.join('\n  ')}`); process.exit(1) }
console.log(`✓ check:clock — ${files.length} files: every day and hour is the person's, or says why it is UTC`)
