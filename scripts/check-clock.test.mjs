// The guard of the clock (core step 1034): each wrong line is named, the same line made right or explained is not, a start without the clock is red.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const guard = fileURLToPath(new URL('./check-clock.mjs', import.meta.url))
const base = mkdtempSync(join(tmpdir(), 'check-clock-'))
process.on('exit', () => rmSync(base, { recursive: true, force: true }))
let n = 0
const run = (files) => {
  const dir = join(base, String(++n))
  for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text) }
  execFileSync('git', ['init', '-q'], { cwd: dir })
  const r = spawnSync(process.execPath, [guard, dir], { encoding: 'utf8', windowsHide: true })
  return { red: r.status !== 0, out: r.stdout + r.stderr }
}

const BAD = {
  'a day cut out of UTC': "export const day = new Date().toISOString().slice(0, 10)\n",
  'an hour cut out of UTC': "export const at = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ')\n",
  'split at T': "export const day = (d) => d.toISOString().split('T')[0]\n",
  'noon of UTC shown bare': 'export const say = (day, lang) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "short" })\n',
  'a stamp with no zone': "export const SQL = `created_at TEXT DEFAULT (datetime('now'))`\n",
}
for (const [name, text] of Object.entries(BAD)) test(`red: ${name}`, () => { const r = run({ 'lib/x.mjs': text }); assert.ok(r.red && r.out.includes('lib/x.mjs:1'), r.out) })

const GOOD = {
  'the day of the process': "import { dayOf } from './clock.mjs'\nexport const day = dayOf()\n",
  'why it is UTC, on the line above': "// @utc — the bill of the provider counts by UTC\nexport const day = new Date().toISOString().slice(0, 10)\n",
  'a stamp for the name of a file': "export const name = new Date().toISOString().replace(/[:.]/g, '-')\n",
  'noon of UTC shown in UTC, its options below': 'export const say = (day, lang) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, {\n  day: "numeric",\n  timeZone: "UTC",\n})\n',
  'a stamp with its zone': "export const SQL = `created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))`\n",
}
for (const [name, text] of Object.entries(GOOD)) test(`green: ${name}`, () => { const r = run({ 'lib/x.mjs': text }); assert.ok(!r.red, r.out) })

test('a mark without its reason is no reason', () => assert.ok(run({ 'lib/x.mjs': '// @utc —\nexport const day = new Date().toISOString().slice(0, 10)\n' }).red))
test('the start: the clock before anything else', () => {
  const start = (body) => run({ 'instrumentation.ts': `export async function register() {\n${body}\n}\n` })
  const clock = '  const { setClock } = await import("./lib/clock.mjs")\n  setClock()', cron = '  const { startCron } = await import("./lib/cron/runner")\n  startCron()'
  assert.ok(!start(`${clock}\n${cron}`).red)
  assert.ok(start(`${cron}\n${clock}`).red)
  assert.ok(start(cron).red)
})
