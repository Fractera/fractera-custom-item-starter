// YOUR PERSON'S INTERESTS — proactive care (core step 891-2; skill `proactivity`).
//   npm run interests -- add "<1–4 words>" --said "<their own words>" [--also "<a>; <b>; <c>"] [--kept]
//   npm run interests -- list | forget <key> | pause <key> | resume <key>
// The list is YOURS: `data/interests.json` in this folder, outside git (the owner of the node, 2026-12-01: «как зачем и почему интересы
// элемента попали в ядро?» — the core keeps no list of an element's person). Before each message of your person the node's memory hook
// reads it here, with no model, and on a match gives you one line «⟦interest: …⟧» — the skill says what to do with it.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const FILE = join(ROOT, 'data', 'interests.json')
const MAX_WORDS = 30
const MAX_KEY_WORDS = 4
const MAX_ALSO = 3
// Health, intimate life, religion, politics, money details: never kept without «запомни» (then --kept). The same list as the core's hook.
const SENSITIVE = /(здоров|болез|болит|врач|лечен|диагноз|анализ|таблет|лекарств|косметолог|процедур|похуд|беремен|психолог|психиатр|депресс|секс|интим|знакомств|религ|церк|мечет|молитв|полити|выбор|партия|партии|долг|кредит|ипотек|зарплат|налог|health|illness|disease|doctor|clinic|therapy|diagnos|medic|pregnan|weight loss|cosmetic|dating|sex|religio|church|politic|election|debt|loan|mortgage|salary|tax)/i

const fail = (msg) => { console.log(`===INTERESTS_FAIL=== ${msg}`); process.exit(1) }
const args = process.argv.slice(2)
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] ?? '' : null }
const VALUED = new Set(['--said', '--also'])
const [action, ...rest] = args.filter((a, i) => !a.startsWith('--') && !VALUED.has(args[i - 1]))
const fold = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const wordsOf = (s) => fold(s).split(' ').filter(Boolean)
const norm = (s) => fold(s).toLowerCase().replace(/ё/g, 'е')
const load = () => { try { const j = JSON.parse(readFileSync(FILE, 'utf8')); return { items: Array.isArray(j.items) ? j.items : [] } } catch { return { items: [] } } }
const save = (data) => { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(`${FILE}.tmp`, `${JSON.stringify(data, null, 2)}\n`); renameSync(`${FILE}.tmp`, FILE) }
const total = (items) => items.reduce((s, i) => s + wordsOf(i.key).length, 0)
const find = (items, key) => items.find((i) => norm(i.key) === norm(key)) ?? items.find((i) => norm(i.key).includes(norm(key)))
const key = fold(rest.join(' '))
const data = load()

if (action === 'add') {
  const said = fold(flag('--said'))
  const w = wordsOf(key)
  if (!w.length || w.length > MAX_KEY_WORDS) fail(`a key is 1–${MAX_KEY_WORDS} words`)
  if (!said) fail('--said: your person\'s own words are required')
  if (!args.includes('--kept') && (SENSITIVE.test(key) || SENSITIVE.test(said))) fail('a sensitive topic (health, intimate life, religion, politics, money details) is kept only when your person said «запомни» — then --kept')
  const had = data.items.find((i) => norm(i.key) === norm(key))
  const others = data.items.filter((i) => i !== had)
  if (total(others) + w.length > MAX_WORDS) fail(`the list holds at most ${MAX_WORDS} words (now ${total(others)}): forget one first (npm run interests -- list)`)
  const also = String(flag('--also') ?? '').split(';').map(fold).filter((a) => a && wordsOf(a).length <= MAX_KEY_WORDS).slice(0, MAX_ALSO)
  data.items = [...others, { key, said: said.slice(0, 300), also, at: new Date().toISOString(), paused: false, hinted: had?.hinted ?? null, kept: args.includes('--kept') }]
  save(data)
  console.log(`===INTERESTS_OK=== «${key}» kept in data/interests.json (${total(data.items)}/${MAX_WORDS} words)`)
} else if (action === 'list') {
  console.log(`===INTERESTS_LIST=== ${data.items.length} interest(s), ${total(data.items)}/${MAX_WORDS} words`)
  for (const i of data.items) console.log(`- «${i.key}»${i.paused ? ' (paused)' : ''} — ${String(i.at).slice(0, 10)}: «${i.said}»${i.hinted ? ` · last footnote ${String(i.hinted).slice(0, 10)}` : ''}`)
} else if (action === 'forget' || action === 'pause' || action === 'resume') {
  const hit = key ? find(data.items, key) : null
  if (!hit) fail(`no interest «${key}»`)
  if (action === 'forget') data.items = data.items.filter((i) => i !== hit)
  else hit.paused = action === 'pause'
  save(data)
  console.log(`===INTERESTS_OK=== «${hit.key}» ${action === 'forget' ? 'forgotten' : action === 'pause' ? 'paused' : 'resumed'}`)
} else {
  fail('interests -- add "<key>" --said "<their words>" [--also "<a>; <b>"] [--kept] | list | forget <key> | pause <key> | resume <key>')
}
