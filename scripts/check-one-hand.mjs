// check-one-hand — the events and their hours are written by ONE hand (core step 1011-2): `lib/engine/hand.mjs`, whose fact keeps the calendar and the tables together.
// Why: before it 28 places of 11 files wrote the calendar, each with its own «roll back»; two processes at once lost 104 entries of 300 (measured 2026-12-24), a stop
// between two writes left an hour without its matter. A new writer beside the hand works perfectly on the day it is born; the loss shows weeks later. So the build refuses:
//   1. the calendar saved (`saveSchedule`, a write of data/cron.json) outside the hand;
//   2. the engine's tables written or declared outside `lib/engine/`;
//   3. a matter's nearest event, its state or a planned row changed past it — `setNext`, `setState` (of the store), `setStep`, or their columns in SQL.
// `--self` proves the rules on samples of their own first. The samples of the tests write by the hand of before on purpose: they are what is taken in.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const DIRS = ['lib', 'app', 'scripts', '_tools', 'services']
const SELF = 'scripts/check-one-hand.mjs', HAND = 'lib/engine/hand.mjs', STORE = 'lib/projects/threads.mjs', PEN = 'lib/cron/pen.mjs'
const RULES = [
  { may: [HAND, PEN], what: /\bsaveSchedule\s*\(/g, say: 'saves the calendar past the engine\'s hand — tell the fact (`tell`, `inMatter`), or `editCalendar` for an entry of no matter' },
  { may: [PEN, 'lib/cron/due.ts'], what: /\b(?:writeFile|appendFile|rename)(?:Sync)?\s*\([^)\n]*(?:cron\.json|scheduleFile)/g, say: 'writes data/cron.json itself — the engine\'s hand does it' },
  { may: [HAND, 'lib/engine/tables.mjs'], what: /\b(?:INTO|UPDATE|FROM(?<=DELETE\s+FROM)|TABLE(?:\s+IF\s+(?:NOT\s+)?EXISTS)?)\s+tg_(?:facts|events|questions|actions|people|addresses|forks|sides)\b/g, say: 'writes the engine\'s tables past its hand' },
  { may: [STORE], what: /(?<![.\w])(?:setNext|setStep|setState)\s*\(\s*(?:sql|\w+\.sql)\b/g, say: 'changes a matter past the engine — lib/engine/moves.mjs, lib/projects/next.mjs' },
  { may: [STORE], what: /UPDATE\s+tg_nodes\s+SET[^'"`]*\b(?:next_step|next_entry|state)\s*=/g, say: 'writes a matter\'s nearest event or its state in SQL — the engine\'s hand does it' },
  { may: [STORE], what: /UPDATE\s+tg_thread_events\s+SET[^'"`]*\bstatus\s*=/g, say: 'writes a planned row in SQL — the engine\'s hand does it' },
]
const lineOf = (src, at) => src.slice(0, at).split('\n').length
const faults = (file, src) => RULES.filter((r) => !r.may.includes(file)).flatMap((r) => [...src.matchAll(r.what)].map((m) => `${file}:${lineOf(src, m.index)}: ${r.say}`))

if (process.argv.includes('--self')) {
  const bad = ["sql('UPDATE tg_sides SET told = ?')", "sql('UPDATE tg_actions SET state = ?')", 'saveSchedule(dir, plan)', 'writeFileSync(join(dir, "data", "cron.json"), x)', "await sql('UPDATE tg_events SET state = ? WHERE id = ?', [])", "sql('INSERT INTO tg_facts (id) VALUES (?)')", 'await setNext(sql, id, { step })', 'setState(h.sql, id)', "sql('UPDATE tg_nodes SET next_step = ?, updated_at = ?')", "sql('UPDATE tg_thread_events SET status = ?')"]
  const good = ['setState("idle")', 'setNext(j.next ?? null)', "sql('SELECT entry FROM tg_events WHERE matter = ?')", "sql('UPDATE tg_nodes SET summary = ?')", 'readSchedule(dir)', "sql('UPDATE tg_thread_events SET mirrored = 1')"]
  const missed = [...bad.filter((s) => faults('lib/x.mjs', s).length !== 1).map((s) => `not refused once: ${s}`), ...good.filter((s) => faults('lib/x.mjs', s).length).map((s) => `refused in vain: ${s}`)]
  if (missed.length) { console.error(`✗ check-one-hand, its own samples:\n  ${missed.join('\n  ')}`); process.exit(1) }
  process.exit(0)
}
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...DIRS], { encoding: 'utf8' }).split('\n')
  .filter((f) => /\.((c|m)?(j|t)sx?)$/.test(f) && !/\.test\.m?[jt]s$/.test(f) && f !== SELF && existsSync(f))
const problems = [...new Set(files)].flatMap((f) => faults(f, readFileSync(f, 'utf8')))
if (problems.length) { console.error(`✗ check-one-hand: ${problems.length}\n  ${problems.join('\n  ')}`); process.exit(1) }
console.log(`✓ check-one-hand: ${files.length} files, one hand writes the events and their hours`)
