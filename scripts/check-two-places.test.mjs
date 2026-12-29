// The lock on the two places, tried by spoiling (core step 1036-1; Roma, 2026-12-29, Telegram 5905, 5939). One file for the core and every
// element, byte for byte (`npm run instruction:element`). A small repository stands in a temporary folder: a line of every kind is refused by
// name, the same thing done rightly is silent, the debt never grows and old lines are taken in once. No network, no model, a few seconds.
//   node scripts/check-two-places.test.mjs
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const GUARD = join(dirname(fileURLToPath(import.meta.url)), 'check-two-places.mjs')
const made = []
const git = (d, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.test', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: d, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
const repo = () => { const d = mkdtempSync(join(tmpdir(), 'two-places-')); made.push(d); git(d, 'init', '-q'); return d }
const put = (d, f, text) => { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), text, 'utf8') }
const commit = (d, m) => { git(d, 'add', '-A'); git(d, 'commit', '-qm', m) }
const run = (d, ...a) => { const r = spawnSync(process.execPath, [GUARD, d, ...a], { encoding: 'utf8', windowsHide: true }); return { rc: r.status, text: `${r.stdout}${r.stderr}` } }
const json = (d, f) => JSON.parse(readFileSync(join(d, f), 'utf8'))

let bad = 0, n = 0
const ok = (what, pass, more = '') => { n++; if (!pass) { bad++; console.error(`✗ ${what}${more ? `\n    ${String(more).trim().slice(0, 600)}` : ''}`) } }

// ── every kind of a sign, one file each ───────────────────────────────────────────────────────────────────────────────────────────────────
const SPOILED = [
  ['hour', 'lib/day.mjs', 'export const today = () => new Date().toISOString().slice(0, 10)'],
  ['hour', 'lib/stamp.mjs', "db.run(`insert into matter (at) values (datetime('now'))`)"],
  ['hour', 'lib/noon.mjs', "export const say = (day, lang) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, { day: 'numeric' })"],
  ['hour', 'lib/split.mjs', "export const day = (d) => d.toISOString().split('T')[0]"],
  ['hour', 'lib/pen.mjs', 'const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi)'],
  ['hour', 'scripts/late.mjs', 'const evening = new Date().getHours() >= 18'],
  ['hour', 'lib/where.mjs', 'export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone'],
  ['silence', 'lib/zone.mjs', "const zone = person.timeZone ?? 'UTC'"],
  ['silence', 'lib/zone-2.mjs', 'const tz = kept.zone || Intl.DateTimeFormat().resolvedOptions().timeZone'],
  ['screen', 'app/later.client.tsx', 'd.setDate(d.getDate() + 1)'],
  ['screen', 'app/when.client.tsx', "const words = new Date(at).toLocaleString('ru', { day: 'numeric', month: 'long' })"],
  ['now', 'app/today.client.tsx', 'const today = isoOf(new Date())'],
  ['desktop', 'lib/chrome.mjs', "const profiles = join(home, 'Library/Application Support/Google/Chrome')"],
  ['desktop', 'lib/open.mjs', "spawn('osascript', ['-e', 'activate application \"Chrome\"'])"],
  ['account', 'lib/account.mjs', "const mail = JSON.parse(execFileSync('claude', ['auth', 'status'])).email"],
  ['system', 'app/page.tsx', "const keys = process.platform === 'darwin' ? '⌘C' : 'Ctrl+C'"],
  ['words', 'app/ui.i18n.ts', "export const ui = { ru: { where: 'Агент работает на вашем компьютере' } }"],
  ['words', 'app/ui-en.i18n.ts', "export const ui = { en: { where: 'Everything runs on this computer' } }"],
  ['words', 'lib/note.mjs', "// the files stand on the person's computer"],
  ['words', 'README.md', 'The element is a server on this laptop.'],
]
{
  const d = repo()
  for (const [, f, line] of SPOILED) put(d, f, `${line}\n`)
  const r = run(d)
  ok('spoiled lines are refused', r.rc === 1 && r.text.includes('===TWO_PLACES_FAILED==='), r.text)
  const list = run(d, '--list').text.split('\n')
  for (const [kind, f, line] of SPOILED) ok(`${kind}: ${line}`, list.some((l) => l.startsWith(`${kind} ${f}:1 `)) && r.text.includes(`${f}:1 `), list.filter((l) => l.includes(f)).join('\n') || 'not found')
  ok('and nothing else', list.filter((l) => / \S+:\d+ /.test(l)).length === SPOILED.length, list.join('\n'))
  ok('one kind on request', run(d, '--list', 'account').text.trim().split('\n').length === 2)
}
// the start of an element that lives by its person's zone: the clock is set before any other module
{
  const d = repo()
  put(d, 'lib/clock.mjs', 'export const setClock = () => {}\n')
  put(d, 'instrumentation.ts', "export async function register() {\n  await import('./lib/cron/loop')\n  const { setClock } = await import('./lib/clock.mjs')\n  setClock()\n}\n")
  ok('a module before the clock is refused', run(d).rc === 1)
  put(d, 'instrumentation.ts', "export async function register() {\n  await import('./lib/cron/loop')\n}\n")
  ok('a start that never sets the clock is refused', run(d).rc === 1)
  put(d, 'instrumentation.ts', "export async function register() {\n  const { setClock } = await import('./lib/clock.mjs')\n  setClock()\n  await import('./lib/cron/loop')\n}\n")
  put(d, 'lib/late.mjs', 'const evening = new Date().getHours() >= 18\n') // the process was given the person's zone
  put(d, 'scripts/says.mjs', 'const evening = new Date().getHours() >= 18\n') // a command is a process of its own
  const r = run(d)
  ok('the zone given to the process holds in it, and not in a command', r.rc === 1 && r.text.includes('scripts/says.mjs:1') && !r.text.includes('lib/late.mjs'), r.text)
}

// ── what a page is made of: a helper with a plain name is drawn on the device that looks too (1036-5) ────────────────────────────────────────
{
  const d = repo(), HOURS = "export const when = (at, lang) => new Intl.DateTimeFormat(lang, { hour: '2-digit' }).format(at)\nexport const start = () => new Date()\n"
  put(d, 'lib/clock.mjs', 'export const setClock = () => {}\n')
  put(d, 'instrumentation.ts', "export async function register() {\n  const { setClock } = await import('./lib/clock.mjs')\n  setClock()\n}\n")
  put(d, 'app/row.client.tsx', "import { when } from '@/lib/say'\nimport {\n  hour,\n} from \"../lib/deep\"\nimport type { Kind } from '@/lib/kind'\nimport { type Shape } from '@/lib/shape'\nconst lasts = Date.now() - since\n")
  put(d, 'lib/say.ts', HOURS)
  put(d, 'lib/deep/index.ts', "export { hour } from '../more.mjs'\n"); put(d, 'lib/more.mjs', 'export const hour = (d) => d.getHours()\n')
  for (const f of ['lib/server.mjs', 'lib/kind.ts', 'lib/shape.ts']) put(d, f, HOURS) // the server's own, and two of which a page takes the types alone
  const seen = run(d, '--list', 'now').text.split('\n').filter((l) => l.startsWith('now ')).map((l) => l.split(' ')[1]).sort()
  ok('the helpers of a page, through any number of hands, and nothing of the server\'s', JSON.stringify(seen) === JSON.stringify(['lib/more.mjs:1', 'lib/say.ts:1', 'lib/say.ts:2']), seen.join(' '))
  put(d, 'lib/say.ts', "export const when = (at, lang) => theClock().say(at, lang, { hour: '2-digit' })\n"); put(d, 'lib/more.mjs', "export const hour = (at) => theClock().timeAt(at)\n")
  ok('said by the clock of the window they are silent', run(d).rc === 0, run(d).text)
}

// ── the same things done rightly ──────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const d = repo()
  put(d, 'lib/log.mjs', "// @node — the name of a log file, read by the core alone\nconst name = new Date().toISOString().slice(0, 10)\nconst file = new Date().toISOString().replace(/[:.]/g, '-')\n")
  put(d, 'lib/bill.mjs', 'const day = new Date().toISOString().slice(0, 10) // @utc — the provider counts its day by Greenwich\n')
  put(d, 'lib/stamp.mjs', "export const SQL = `at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))`\n")
  put(d, 'lib/noon.mjs', "export const say = (day, lang) => new Date(`${day}T12:00:00Z`).toLocaleDateString(lang, {\n  day: 'numeric',\n  timeZone: 'UTC',\n})\n")
  put(d, 'lib/clock.mjs', 'export const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone\n')
  put(d, 'app/when.client.tsx', "const a = new Date(at).toLocaleString('ru', { day: 'numeric', timeZone: zone })\nconst b = new Intl.DateTimeFormat('ru', {\n  hour: '2-digit',\n  timeZone: zone,\n}).format(at)\n")
  put(d, 'app/copy.client.tsx', "const keys = /Mac/.test(navigator.platform) ? '⌘C' : 'Ctrl+C'\n")
  put(d, 'app/ui.i18n.ts', "export const ui = { ru: { where: 'Агент работает на машине, где стоит узел', scan: 'Откройте с вашего телефона' } }\n")
  put(d, 'app/laptop.i18n.ts', "export const t = {\n  // @person — their own laptop: the Chrome they opened stands there\n  open: 'Открываю страницу на вашем ноутбуке',\n}\n")
  put(d, 'lib/said.mjs', '// said of this computer in a remark for a developer\n')
  put(d, 'README.md', '<!-- @node — the story of how it was found -->\nIt failed on this laptop.\n')
  put(d, 'CLAUDE.md', "# Rules\n\n## 11. This element\n\nIts files stand on the person's computer.\n")
  const r = run(d)
  ok('the lawful lines are silent', r.rc === 0 && r.text.includes('===TWO_PLACES_OK==='), r.text)
  put(d, 'lib/log.mjs', 'const name = new Date().toISOString().slice(0, 10) // @node —\n')
  ok('a mark without its reason is no mark', run(d).rc === 1)
}

// ── the debt ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const LINE = 'const today = new Date().toISOString().slice(0, 10)\n'
{
  const d = repo(), DEBT = 'scripts/two-places-debt.json'
  put(d, 'lib/a.mjs', LINE + LINE)
  put(d, 'data.json', '{ "where": "на вашем компьютере" }\n')
  put(d, DEBT, JSON.stringify({ lawful: [{ kind: 'words', file: 'data.json', lines: 1, why: 'a text of other people, kept as it is' }], total: 2, owed: { hour: { 'lib/a.mjs': 2 } } }))
  commit(d, 'the day of the debt')
  ok('the old lines of the debt and a lawful file pass', run(d).rc === 0, run(d).text)
  put(d, 'lib/a.mjs', LINE + LINE + LINE)
  ok('one line more than the debt is refused', run(d).rc === 1)
  put(d, DEBT, JSON.stringify({ lawful: [], total: 3, owed: { hour: { 'lib/a.mjs': 3 } } }))
  const r = run(d)
  ok('a debt raised by hand is refused', r.rc === 1 && r.text.includes('raised by hand'), r.text)
  git(d, 'checkout', '-q', '--', DEBT)
  put(d, 'lib/a.mjs', LINE)
  ok('--lower writes the debt down', run(d, '--lower').rc === 0 && json(d, DEBT).total === 1 && json(d, DEBT).lawful.length === 1, readFileSync(join(d, DEBT), 'utf8'))
  put(d, 'lib/a.mjs', LINE + LINE)
  ok('and it does not rise again', run(d).rc === 1 && run(d, '--lower').rc === 0 && json(d, DEBT).total === 1)
}
{
  // an element that takes the guard with code of its own: the tree before that day decides what is old
  const d = repo(), OWN = 'scripts/two-places-own.json'
  put(d, 'lib/mine.mjs', LINE)
  commit(d, 'the element as it was')
  put(d, 'scripts/check-two-places.mjs', readFileSync(GUARD, 'utf8'))
  put(d, 'scripts/two-places-debt.json', JSON.stringify({ lawful: [], total: 0, owed: {} }))
  commit(d, 'the guard comes with the template')
  put(d, 'lib/new.mjs', LINE)
  put(d, 'lib/mine.mjs', LINE + LINE)
  ok('it says how the old lines are taken in', /--adopt/.test(run(d).text))
  ok('--adopt takes the old line and no newer one', run(d, '--adopt').rc === 0 && json(d, OWN).total === 1 && json(d, OWN).owed.hour['lib/mine.mjs'] === 1)
  ok('the newer ones are still refused', run(d).rc === 1)
  ok('a second --adopt is refused', run(d, '--adopt').rc === 1)
  rmSync(join(d, 'lib/new.mjs'))
  put(d, 'lib/mine.mjs', LINE)
  ok('with them mended it is green', run(d).rc === 0, run(d).text)
}
{
  const d = repo()
  put(d, 'scripts/check-two-places.mjs', readFileSync(GUARD, 'utf8'))
  put(d, 'scripts/two-places-debt.json', JSON.stringify({ lawful: [], total: 0, owed: {} }))
  commit(d, 'born with the guard')
  put(d, 'lib/mine.mjs', LINE)
  const r = run(d, '--adopt')
  ok('an element born with the guard takes nothing in', r.rc === 1 && r.text.includes('born with the guard') && !/--adopt/.test(run(d).text), r.text)
}
{
  // a template writes its first debt whole: it is the source of the elements'
  const d = repo(), DEBT = 'scripts/two-places-debt.json'
  put(d, 'lib/a.mjs', LINE)
  git(d, 'add', '-A')
  ok('a template writes its first debt', run(d, '--adopt').rc === 0 && json(d, DEBT).total === 1 && run(d).rc === 0)
}
{
  // the core: its own debt file, written once; a skill the person made on their node is not read
  const d = repo(), DEBT = 'lib/instructions/two-places-debt.json'
  put(d, 'lib/main-agent/a.cjs', LINE)
  put(d, 'WEB4-ITEMS-REGISTRY/web4-items.json', '{}\n')
  put(d, 'lib/instructions/skill-classes.json', '{ "core": { "ours": {} } }\n')
  const skill = (name) => ['.claude', 'skills', name, 'SKILL.md'].join('/') // no path of a skill is written whole here: check:skill-process looks for the folder
  put(d, skill('theirs'), 'It lives on your computer.\n')
  put(d, skill('ours'), 'It stands on your computer.\n')
  git(d, 'add', '-A')
  ok('the core: its own lines, and not a person’s own skill', run(d, '--list').text.includes('2 lines'), run(d, '--list').text)
  ok('the core writes its debt once', run(d, '--adopt').rc === 0 && json(d, DEBT).total === 2 && run(d).rc === 0 && run(d, '--adopt').rc === 1)
}

// the eighth kind (1036-2): the time a test gives to a program; a limit of the running code, and a number that is only data, are not it
{
  const d = repo()
  const LIMITS = [
    ['lib/run.test.mjs', "const r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 60_000 })"],
    ['lib/two-lines.test.mjs', "const run = (el) => spawnSync(process.execPath, [join(el, 'a.mjs')],\n  { cwd: el, env: { ...env, A: '(' }, timeout: 60000 })"],
    ['scripts/test-all.mjs', 'const t = setTimeout(() => child.kill(), 240_000)'],
    ['lib/named.test.mjs', "test('a long one', { timeout: 5000 }, async () => {})"],
  ]
  for (const [f, text] of LIMITS) put(d, f, `${text}\n`)
  const bad4 = run(d, '--list').text
  ok('a limit in a test is seen, on one line and on two', LIMITS.every(([f]) => bad4.includes(`limit ${f}:`)) && bad4.includes('4 lines'), bad4)
  put(d, 'lib/run.test.mjs', "import { limit } from '../scripts/proof-limit.mjs'\nconst r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: limit(60_000) })\n")
  put(d, 'lib/two-lines.test.mjs', "test('a verdict', () => {\n  const deny = run({ tool_input: { command: 'x', timeout: 600000 } })\n  const hook = { type: 'command', timeout: 30 }\n})\n")
  put(d, 'scripts/test-all.mjs', 'const t = setTimeout(() => child.kill(), limit(240_000))\n')
  put(d, 'lib/named.test.mjs', "const day = new Date().toISOString().slice(0, 10) // a test names the wrong line on purpose\n")
  put(d, 'lib/run.mjs', "const r = spawnSync('git', ['log'], { timeout: 60_000 })\n")
  ok('a limit that knows its machine, a number that is data, a limit of the running code: silent', run(d).rc === 0, run(d).text)
}
// a kind that came later: its old lines are taken in once, and not one line of the kinds that were there
{
  const OLD = "const KINDS = {\n  hour: {\n  },\n  silence: {\n  },\n  screen: {\n  },\n  desktop: {\n  },\n  account: {\n  },\n  system: {\n  },\n  words: {\n  },\n}\n", RUN = "const r = spawnSync('a', [], { timeout: 60_000 })\n"
  const core = repo(), DEBT = 'lib/instructions/two-places-debt.json'
  put(core, 'lib/main-agent/a.cjs', LINE); put(core, 'WEB4-ITEMS-REGISTRY/web4-items.json', '{}\n'); put(core, 'lib/instructions/skill-classes.json', '{ "core": {} }\n')
  put(core, 'lib/a.test.mjs', RUN); put(core, 'scripts/check-two-places.mjs', OLD); git(core, 'add', '-A')
  put(core, DEBT, JSON.stringify({ total: 1, owed: { hour: { 'lib/main-agent/a.cjs': 1 } }, lawful: [] })); commit(core, 'the guard of seven kinds')
  ok('the core: the new kind is refused before it is taken in', run(core).rc === 1)
  put(core, 'lib/main-agent/b.cjs', LINE); git(core, 'add', '-A')
  ok('the core takes the new kind in, and only it', run(core, '--adopt').rc === 0 && json(core, DEBT).owed.limit['lib/a.test.mjs'] === 1 && !json(core, DEBT).owed.hour['lib/main-agent/b.cjs'] && /b\.cjs/.test(run(core).text), run(core).text)
  const el = repo()
  put(el, 'lib/a.test.mjs', RUN); put(el, 'scripts/check-two-places.mjs', OLD); put(el, 'scripts/two-places-debt.json', '{ "total": 0, "owed": {}, "lawful": [] }\n')
  put(el, 'lib/day.mjs', LINE); put(el, 'scripts/two-places-own.json', '{ "total": 1, "owed": { "hour": { "lib/day.mjs": 1 } } }\n'); commit(el, 'an element with its own debt')
  put(el, 'lib/new.test.mjs', RUN)
  ok('an element: its old lines of the new kind, not the one written since', run(el, '--adopt').rc === 0 && json(el, 'scripts/two-places-own.json').owed.limit['lib/a.test.mjs'] === 1 && !json(el, 'scripts/two-places-own.json').owed.limit['lib/new.test.mjs'] && json(el, 'scripts/two-places-own.json').owed.hour['lib/day.mjs'] === 1 && /new\.test\.mjs/.test(run(el).text), run(el).text)
}

for (const d of made) rmSync(d, { recursive: true, force: true })
console.log(bad ? `✗ ${bad} of ${n} failed\n===TWO_PLACES_TEST_FAILED===` : `✓ check:two-places tried by spoiling: ${n} cases\n===TWO_PLACES_TEST_OK===`)
process.exit(bad ? 1 : 0)
