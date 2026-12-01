// YOUR PERSON'S INTERESTS — proactive care (core step 891-2; skill `proactivity`).
//   npm run interests -- add "<1–4 words>" --said "<their own words>" [--also "<a>; <b>; <c>"] [--kept]
//   npm run interests -- list | forget <key> | pause <key> | resume <key>
// The list lives in the core (its door POST /api/node/interests, the node key, no model): before each message of your person the
// core's memory hook compares their words with it and, on a match, gives you one line «⟦interest: …⟧» — the skill says what to do.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, env, coreUrl } from './core-door.mjs'

const fail = (msg) => { console.log(`===INTERESTS_FAIL=== ${msg}`); process.exit(1) }
const args = process.argv.slice(2)
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] ?? '' : null }
const VALUED = new Set(['--said', '--also'])
const [action, ...rest] = args.filter((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]))
let id = null
try { id = JSON.parse(readFileSync(join(ROOT, 'OWN-SERVICE-PROPS', 'OWN-SERVICE-PROPS.json'), 'utf8')).id } catch { /* no passport */ }
if (!id) fail('this element has no id (OWN-SERVICE-PROPS/OWN-SERVICE-PROPS.json → id)')
if (!['add', 'list', 'forget', 'pause', 'resume'].includes(action ?? '')) fail('interests -- add "<key>" --said "<their words>" [--also "<a>; <b>"] [--kept] | list | forget <key> | pause <key> | resume <key>')
const core = coreUrl()
const key = env.SETTINGS_SECRET?.trim()
if (!core) fail('the address of the core is unknown here (NODE_DOMAIN_FILE → logs/runtime.json)')
if (!key) fail('no node key here (SETTINGS_SECRET in .env.local)')

try {
  const r = await fetch(`${core}/api/node/interests`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key },
    body: JSON.stringify({ from: id, action, key: rest.join(' '), said: flag('--said') ?? '', also: flag('--also') ?? [], kept: args.includes('--kept') }),
    signal: AbortSignal.timeout(20000),
  })
  const b = await r.json().catch(() => ({}))
  if (!b.ok) fail(b.why ?? b.reason ?? `the core answered ${r.status}`)
  if (action === 'list') {
    console.log(`===INTERESTS_LIST=== ${b.items.length} interest(s), ${b.words}/${b.max} words`)
    for (const i of b.items) console.log(`- «${i.key}»${i.paused ? ' (paused)' : ''} — ${i.at.slice(0, 10)}: «${i.said}»${i.hinted ? ` · last footnote ${i.hinted.slice(0, 10)}` : ''}`)
  } else console.log(`===INTERESTS_OK=== «${b.item.key}» ${action === 'add' ? `kept (${b.words} words; ${b.vector})` : action === 'forget' ? 'forgotten' : action === 'pause' ? 'paused' : 'resumed'}`)
} catch (e) {
  fail(e instanceof Error ? e.message : String(e))
}
