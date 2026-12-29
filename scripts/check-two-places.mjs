// GUARD: THE NODE AND ITS PEOPLE STAND IN TWO PLACES (core step 1036-1; Roma, 2026-12-29, Telegram 5905, 5939: «элементы живут в разных
// временных пространственных и физических слоях»). The server is in Madrid, the person of an element is in Vladivostok: another hour, another
// country, another device. A fact has a side, and the machine's answer is always the nearest one, so code takes it and nobody sees: every fault
// of this class is green on a computer at home. ✗ «Tomorrow at 14:00» of Vladivostok rang at 23:00; the mail's day began in Berlin; the browser
// was looked for on a server without a screen. The law — CLAUDE.md, section 2; this file is the lock on code, one for the core and byte for
// byte the same in both templates and every element (written there by `npm run instruction:element`).
//
//   node scripts/check-two-places.mjs [<folder>]     exit 1 with every line that is not in the debt
//     --list [kind]    every line found, the debt too        --lower   write the debt down to what is left (it never goes up)
//     --adopt          the first debt of the core or of a template; in an element that takes this guard with code of its own — the lines it had
//                      before that day become its own debt, once; a kind of a sign that came later is taken in the same way
//
// Nine kinds of a sign (one line each; what to do instead is said with the refusal):
//   hour      a day or an hour of the machine or of Greenwich where the person's is meant
//   silence   an unknown zone replaced by the machine's, the architect's or UTC without a word
//   screen    a page that counts or prints by the clock of the device that looks at it
//   now       the device's own «now» in a page, and any hour of the device in a helper the pages draw with (1036-5): a file named without `.client`
//   desktop   the folders and programs of a desktop computer: a server has none, a person's are not here
//   account   the Claude account of the machine taken for the person's
//   system    the name of the server's system in a page or a text for a person
//   words     «this computer», «your computer» said about the server
//   limit     in a test: the time given to a program, written for the machine the test was written on
// A lawful line says why, on it or on the line above: `// @node — <why it is the machine's>` · `// @utc — <why the day is Greenwich's>`
// · `// @person — <whose own device it is>`: their laptop is theirs, not the server (`<!-- @node — … -->` in a document). A file that carries no comments (JSON) stands in `lawful` of the debt with its reason.
// 🔒 THE DEBT (`scripts/two-places-debt.json`, in the core `lib/instructions/two-places-debt.json`): what was there on the day the guard came,
//    by kind and file. It only falls: a line more than it says is refused, and so is a debt raised by hand (compared with the last commit).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { dirname, join, posix, resolve } from 'node:path'

const args = process.argv.slice(2)
const has = (k) => args.includes(k)
const DIR = resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--list') ?? '.')
const at = (...p) => join(DIR, ...p)
const readIf = (f) => { try { return readFileSync(at(f), 'utf8') } catch { return null } }
const CORE = existsSync(at('lib', 'main-agent')) && existsSync(at('WEB4-ITEMS-REGISTRY'))
const DEBT = CORE ? 'lib/instructions/two-places-debt.json' : 'scripts/two-places-debt.json'
const OWN = CORE ? null : 'scripts/two-places-own.json'

const git = (...a) => execFileSync('git', a, { cwd: DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
// The core reads what is in its repository; an element reads its new files too: its agent writes them today. A folder without git is walked by nobody.
const tracked = git('ls-files', ...(CORE ? ['--cached'] : ['--cached', '--others', '--exclude-standard'])).split('\n').filter(Boolean)
const known = CORE ? new Set(Object.keys(JSON.parse(readIf('lib/instructions/skill-classes.json') ?? '{"core":{}}').core ?? {})) : null
const SKIP = new RegExp([
  /\.test\.|\.test-|test-kit|\.d\.m?ts$|\.cases\.json$/, // a test names the wrong line on purpose
  /^(public|data|logs|study|node_modules|\.next|WEB4-ITEMS|WEB4-ITEMS-REGISTRY)\//,
  /^development-docs\//, // records: what was said on a day stays as it was said
  /(^|\/)(package-lock|npm-shrinkwrap)\.json$|^tsconfig/,
  /^lib\/agent-kit\/skills\/catalog\/|^\.claude\/skills\/(ai-elements|ai-sdk|shadcn|humanizer|interface-design)\//, // other people's texts
  /(^|\/)check-two-places\.mjs$|(^|\/)two-places-(debt|own)\.json$/,
  /^lib\/parts\/PARTS\.json$/, // written from the parts' own cards
].map((r) => r.source).join('|'))
/** The tests: they name wrong lines on purpose, and one kind alone is theirs. */
const isTest = (f) => /\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)test-[\w.-]+\.[cm]?js$/.test(f) && !/(^|\/)check-two-places\.test\.mjs$|^(public|data|logs|study|node_modules|\.next|WEB4-ITEMS)\//.test(f)
const files = tracked.filter((f) => /\.(tsx?|[mc]?jsx?|json|md)$/.test(f) && (!SKIP.test(f) || isTest(f)) && existsSync(at(f))
  && !(known && /^\.claude\/skills\//.test(f) && !known.has(f.split('/')[2]))) // a person's own skill on their node is theirs

// ── what a line may be ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CODE = /\.(tsx?|[mc]?jsx?)$/
const COMMENT = /^\s*(\/\/|\*|\/\*|\{\/\*|--|#\s)/
const WHY = /@(node|utc|person)\s+[—–-]+\s*\S.{3,}/
const LOCAL = /\.(get|set)(Hours|Minutes|Date|Day|Month|FullYear)\(/
const BUILD = /new Date\(\s*[\w.[\]$]+(\([^()]*\))?\s*,\s*[^)]+\)/
const SHOWN = /\.toLocale(Date|Time)String\(|Intl\.DateTimeFormat\(|new Date\([^)]*\)\.toLocaleString\(/
const UTC_CUT = /toISOString\(\)\s*(\.slice|\.substring|\.substr|\.split|\.replace)\(/
const STAMP = /toISOString\(\)\.replace\(\/\[[^\]]*\]\/g/ // a whole stamp made fit for a file's name is no day of anybody's
const MACHINE_ZONE = /resolvedOptions\(\)\s*\.timeZone|getTimezoneOffset\(/
const ZONE_WORD = /zone|\btz\b|TZ\b/i
const NOW = /new Date\(\s*\)/
// The clock's own module and the module that counts moments are where the zone is allowed to be asked.
const CLOCK_FILES = /^lib\/clock(-here)?\.mjs$|(^|\/)moment\.cjs$|^lib\/node\/person-zone\.cjs$|^lib\/usage-ledger\.cjs$|\/usage-ledger\.cjs$/

const start = readIf('instrumentation.ts')
const clocked = !CORE && Boolean(start?.includes('setClock()')) // the element's process lives by its person's zone (1034)
const clientOf = (f, text) => /\.client\.[jt]sx?$/.test(f) || /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*['"]use client['"]/.test(text.slice(0, 4000))
const personReads = (f) => /^(app|components|_tools|sections|_widgets)\//.test(f) || /\.i18n\./.test(f) || /\/_data\//.test(f)

const WHOSE = "(?:your|the person['’]s|a person['’]s|their|his|her|the owner['’]s|the architect['’]s)"
const HOME = '(?:computer|laptop|mac|macbook|desktop)'
const POSSESSIVE = new RegExp(`\\b${WHOSE} (?:own |home )?${HOME}\\b|(?:^|[^а-яё])(?:ваш|твой|твоём|твоем|вашем|вашего|твоего|вашему|твоему|вашим|твоим)(?:[а-яё]*) (?:собственн[а-яё]+ |домашн[а-яё]+ )?(?:компьютер|ноутбук|мак(?![а-яё]))|компьютер(?:е|а|у|ом)? (?:человека|владельца|архитектора)`, 'i')
const THIS = new RegExp(`\\bthis (?:very )?${HOME}\\b|(?:^|[^а-яё])(?:этот|этом|этого|этому|этим)(?: же| самом)? (?:компьютер|ноутбук|мак(?![а-яё]))`, 'i')

/** What a page is made of: every module a client file takes in, through any number of hands. It is drawn on the device that looks, whatever its own name says. */
const TAKES = /^\s*(?:import|export)\s+(?!type\b)([^;'"]*?)\bfrom\s*['"]([^'"]+)['"]/gm
const inPages = (() => {
  const have = new Set(files), roots = files.filter((f) => CODE.test(f) && !isTest(f) && clientOf(f, readIf(f) ?? '')), out = new Set(roots)
  const found = (from, name) => {
    const base = name.startsWith('@/') ? name.slice(2) : /^\.\.?\//.test(name) ? posix.join(posix.dirname(from), name) : null
    return base && ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx'].map((end) => base + end).find((f) => have.has(f))
  }
  for (const f of roots) for (const [, names, from] of (readIf(f) ?? '').matchAll(TAKES)) {
    const inside = /^\{([^}]*)\}\s*$/.exec(names.trim())?.[1]
    if (inside?.split(',').every((n) => !n.trim() || /^\s*type\s/.test(n))) continue // types alone are not in the page
    const to = found(f, from)
    if (to && CODE.test(to) && !out.has(to)) { out.add(to); roots.push(to) }
  }
  return out
})()

/** Is this limit an option of a call that runs a program: the call opened here or up to three lines above and is not closed yet. */
const RUNS = /\b(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)\(/g
const inRun = ({ lines, i }) => {
  const s = [...lines.slice(Math.max(0, i - 3), i), lines[i]].join('\n'), upTo = s.slice(0, s.lastIndexOf('timeout'))
  return [...upTo.matchAll(RUNS)].some((m) => [...upTo.slice(m.index)].reduce((n, c) => n + (c === '(' ? 1 : c === ')' ? -1 : 0), 0) > 0)
}

/** The whole call a line opens: its options may stand below it. */
const callAt = (lines, i) => lines.slice(i, i + 7).join(' ').split(/;\s|\)\s*\)\s*;?\s{2,}\S/)[0]
const KINDS = {
  hour: {
    say: "the machine's or Greenwich's hour where the person's is meant — `dayOf()` / `wallOf()` of lib/clock.mjs, a moment counted by moment.cjs from the entry's zone; a stamp in SQL — strftime('%Y-%m-%dT%H:%M:%SZ','now')",
    of: (l, x) => {
      if (!x.code || x.client || CLOCK_FILES.test(x.f)) return false
      if (UTC_CUT.test(l) && !STAMP.test(l)) return true
      if (/T\d\d:\d\d(:\d\d)?Z[`'"]/.test(l) && SHOWN.test(l) && !/timeZone/.test(callAt(x.lines, x.i))) return true
      if (/\b(datetime|date|time)\(\s*'now'\s*\)|\bCURRENT_(TIMESTAMP|DATE|TIME)\b/.test(l)) return true
      if (MACHINE_ZONE.test(l) && !/(\?\?|\|\|)/.test(l)) return true
      const own = clocked && (!/^scripts\//.test(x.f) || /clock-here/.test(x.text)) // the process was given the person's zone first
      return !own && (LOCAL.test(l) || BUILD.test(l) || (SHOWN.test(l) && !/timeZone/.test(callAt(x.lines, x.i))))
    },
  },
  silence: {
    say: "an unknown zone replaced in silence — not known → ask the person (`npm run clock -- ask`), or say aloud whose zone it is",
    of: (l, x) => x.code && !CLOCK_FILES.test(x.f) && ZONE_WORD.test(l)
      && (/(\?\?|\|\|)\s*['"`](UTC|GMT|Etc\/|Europe\/|America\/|Asia\/|Atlantic\/|Africa\/|Australia\/|Pacific\/)/.test(l)
        || /timeZone:\s*[^,}]*(\|\||\?\?)\s*undefined/.test(l)
        || /(\?\?|\|\|)\s*\(?\s*(Intl\.DateTimeFormat\([^)]*\)\s*\.resolvedOptions|process\.env\.TZ)/.test(l)
        || /catch\s*\{\s*return\s+(Intl\.DateTimeFormat|['"`](UTC|Europe\/))/.test(l)),
  },
  screen: {
    say: "a page counts or prints by the clock of the device that looks — in an element `useClock()` of lib/clock.client.ts says it on the wall of its person; in the core the server sends the moment and the zone, the page prints with `timeZone`",
    of: (l, x) => x.code && x.client && (LOCAL.test(l) || BUILD.test(l) || (SHOWN.test(l) && !MACHINE_ZONE.test(l) && !/timeZone/.test(callAt(x.lines, x.i)))),
  },
  now: {
    say: "the device's own «now» in a page, or its hour in a helper the pages draw with — `useClock()` of lib/clock.client.ts, in a helper `theClock()` of lib/clock-window.mjs (the core: from the server's answer); how long something lasts is `Date.now()`",
    of: (l, x) => x.code && inPages.has(x.f) && !CLOCK_FILES.test(x.f) && (NOW.test(l)
      || (!x.client && (LOCAL.test(l) || BUILD.test(l) || (SHOWN.test(l) && !MACHINE_ZONE.test(l) && !/timeZone/.test(callAt(x.lines, x.i)))))),
  },
  desktop: {
    say: "a desktop computer's folder or program — a server has none, and the person's are not on this machine: ask their own device on a page they opened, or the browser of the node",
    of: (l, x) => x.code && /Library\/Application Support|\bAppData\b|LOCALAPPDATA|Program Files|Google Chrome\.app|['"`/]Applications\/|\bosascript\b|\bxdg-open\b|\bopen -a\b/.test(l),
  },
  account: {
    say: "the machine's Claude account taken for the person's — it is the account this agent runs on; the person's own answers through their extension or their sign-in",
    of: (l, x) => x.code && /\bauth['"]?\s*,?\s*['"]?status\b|\.claude\.json\b|oauthAccount/.test(l),
  },
  system: {
    say: "the server's system decides what a person sees — their device answers for itself in the page (`navigator`), never `process.platform`",
    of: (l, x) => x.code && personReads(x.f) && /process\.platform|\bos\.(platform|type|release|hostname)\(\)/.test(l),
  },
  words: {
    say: "the server called «this» or «your» computer — say what it is: «the node's machine», «компьютер, где стоит узел», «сервер узла»; the person's own device — «ваше устройство», «ваш телефон»",
    comments: true,
    of: (l, x) => (POSSESSIVE.test(l) || (!x.comment && THIS.test(x.code ? l.replace(/(^|\s)\/\/\s.*$/, '') : l))),
  },
  limit: {
    say: "a limit in a test written for this machine — a person's server is slower and a good commit falls there: `timeout: limit(60_000)`, `limit` of scripts/proof-limit.mjs (the node times its machine and gives the factor)",
    tests: true,
    of: (l, x) => (/\btimeout:\s*\d/.test(l) && (inRun(x) || /\b(test|it)\([^,]*,\s*\{[^}]*timeout:/.test(l))) || /\bsetTimeout\([^;]*\b(kill|SIGKILL|SIGTERM|abort)\b[^;]*,\s*\d[\d_]{3,}\s*\)/.test(l),
  },
}

// ── the reading ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Every sign of one text: { kind, f, n, text }. */
const scan = (f, whole) => {
  const text = f === 'CLAUDE.md' ? whole.split(CORE ? /^Entries:$/m : /^## 11\. This element/m)[0] : whole // below it are the node's own entries
  const code = CODE.test(f), client = code && clientOf(f, text), theirs = isTest(f), lines = text.split(/\r?\n/), out = []
  lines.forEach((l, i) => {
    if (!l.trim() || WHY.test(l) || WHY.test(lines[i - 1] ?? '')) return
    const x = { f, i, text, lines, code, client, comment: code && COMMENT.test(l) }
    for (const [kind, k] of Object.entries(KINDS)) if ((k.tests ? theirs : !SKIP.test(f)) && (k.comments || !x.comment) && k.of(l, x)) out.push({ kind, f, n: i + 1, text: l.trim().slice(0, 170) })
  })
  return out
}
const found = files.flatMap((f) => { const t = readIf(f); return t === null || t.length > 900_000 ? [] : scan(f, t) })
// The start of an element: the clock is set before the first module that may read an hour (1034).
if (!CORE && start !== null && existsSync(at('lib', 'clock.mjs'))) {
  const set = start.indexOf('setClock()'), first = start.search(/await import\((?!["'][^"']*lib\/clock)/)
  if (set < 0 || (first >= 0 && first < set)) found.push({ kind: 'hour', f: 'instrumentation.ts', n: 1, text: 'setClock() of lib/clock.mjs stands before every other import of the start' })
}

// ── the debt ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const parse = (t) => { try { return JSON.parse(t) } catch { return null } }
const debtFile = parse(readIf(DEBT) ?? '') ?? { owed: {}, lawful: [] }
const ownFile = OWN ? parse(readIf(OWN) ?? '') : null
const owedOf = (kind, f) => (debtFile.owed?.[kind]?.[f] ?? 0) + (ownFile?.owed?.[kind]?.[f] ?? 0)
const lawfulOf = (kind, f) => (debtFile.lawful ?? []).filter((x) => x.kind === kind && x.file === f && String(x.why ?? '').trim().length > 8).reduce((n, x) => n + Number(x.lines ?? 0), 0)
const count = (list) => { const m = {}; for (const x of list) ((m[x.kind] ??= {})[x.f] ??= []).push(x); return m }
const seen = count(found)
const sum = (owed) => Object.fromEntries(Object.keys(KINDS).map((k) => [k, Object.values(owed?.[k] ?? {}).reduce((a, b) => a + b, 0)]))
const total = (owed) => Object.values(sum(owed)).reduce((a, b) => a + b, 0)
const write = (file, owed, extra) => { mkdirSync(dirname(at(file)), { recursive: true }); writeFileSync(at(file), JSON.stringify({ ...extra, total: total(owed), owed }, null, 2) + '\n', 'utf8') }

/** The last commit of this repository without the guard, or null when it was born with it: only what stood there is an old line. */
const beforeGuard = () => {
  let line = []
  try { line = git('rev-list', '--first-parent', 'HEAD').split('\n').filter(Boolean) } catch { return null }
  const guarded = (c) => { try { git('cat-file', '-e', `${c}:scripts/check-two-places.mjs`); return true } catch { return false } }
  let a = 0, b = line.length
  while (a < b) { const m = (a + b) >> 1; if (guarded(line[m])) a = m + 1; else b = m }
  return line[a] ?? null
}

/** The kinds of a sign the guard of the last commit did not know: their first debt is not one raised by hand. */
const fresh = (() => {
  let was = null
  try { was = git('show', 'HEAD:scripts/check-two-places.mjs') } catch { return [] }
  return Object.keys(KINDS).filter((k) => !new RegExp(`^  ${k}: \\{`, 'm').test(was))
})()

/** What is over the debt, by kind and file; the last lines of a file are named, the newest usually stand there. */
const over = []
for (const [kind, byFile] of Object.entries(seen)) for (const [f, list] of Object.entries(byFile)) {
  const free = owedOf(kind, f) + lawfulOf(kind, f)
  if (list.length > free) over.push({ kind, f, list, free })
}
/** A debt raised by hand: every kind's number stands against the last commit's. */
const raised = []
for (const file of [DEBT, OWN].filter(Boolean)) {
  let before = null
  try { before = parse(git('show', `HEAD:${file}`)) } catch { /* the first day of the debt */ }
  const now = parse(readIf(file) ?? '')
  if (!before || !now) continue
  const [a, b] = [sum(before.owed), sum(now.owed)]
  for (const k of Object.keys(KINDS)) if (b[k] > a[k] && !fresh.includes(k)) raised.push(`${file}: ${k} ${a[k]} → ${b[k]}`)
}

if (has('--list')) {
  const one = args[args.indexOf('--list') + 1], list = found.filter((x) => !KINDS[one] || x.kind === one)
  const text = [...list.map((x) => `${x.kind} ${x.f}:${x.n} ${x.text}`), `${list.length} lines · ${Object.keys(KINDS).map((k) => [k, list.filter((x) => x.kind === k).length]).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(' · ')}`].join('\n') + '\n'
  // whole, by the descriptor: `process.exit` after a long console.log cuts it in a pipe
  for (let b = Buffer.from(text); b.length;) { try { b = b.subarray(writeSync(1, b)) } catch (e) { if (e.code !== 'EAGAIN') throw e } }
  process.exit(0)
}
if (has('--adopt') || has('--lower')) {
  if (has('--adopt') && !CORE && ownFile && !fresh.length) { console.error(`✗ ${OWN} is there already: an element takes its old lines in once`); process.exit(1) }
  const first = has('--adopt') && !readIf(DEBT) // the core's and a template's: an element's comes with its template
  if (has('--adopt') && CORE && !first && !fresh.length) { console.error(`✗ ${DEBT} is there already: the core's debt was written once`); process.exit(1) }
  const before = has('--adopt') && !CORE && !first ? beforeGuard() : null
  if (has('--adopt') && !CORE && !first && !before && !fresh.length) { console.error('✗ this element was born with the guard: it has no old lines, the found ones are mended'); process.exit(1) }
  const then = (kind, f) => { try { return scan(f, git('show', `${fresh.includes(kind) ? 'HEAD' : before}:${f}`)).filter((x) => x.kind === kind).length } catch { return 0 } }
  const left = {}, own = {}
  for (const [kind, byFile] of Object.entries(seen)) for (const [f, list] of Object.entries(byFile)) {
    const n = Math.max(0, list.length - lawfulOf(kind, f))
    if (!n) continue
    if (first || (CORE && has('--adopt') && fresh.includes(kind))) { (left[kind] ??= {})[f] = n; continue }
    const base = Math.min(n, debtFile.owed?.[kind]?.[f] ?? 0)
    if (base) (left[kind] ??= {})[f] = base
    const rest = has('--adopt') && (!ownFile || fresh.includes(kind)) ? Math.min(n - base, then(kind, f)) : Math.min(n - base, ownFile?.owed?.[kind]?.[f] ?? 0)
    if (rest > 0) (own[kind] ??= {})[f] = rest
  }
  const { owed: _o, total: _t, ...head } = debtFile
  write(DEBT, left, { about: 'Lines that take the machine for the person (core step 1036-1), by kind and file, as they stood when the guard check:two-places came. The number only falls.', ...head, lawful: debtFile.lawful ?? [] })
  if (OWN && (ownFile || Object.keys(own).length)) write(OWN, own, { about: 'The same lines in this element’s own code on the day it took the guard. The number only falls.' })
  console.log(`===TWO_PLACES_DEBT=== ${total(left)} lines${OWN && Object.keys(own).length ? ` and ${total(own)} of this element's own` : ''}`)
  process.exit(0)
}

const debtNow = total(debtFile.owed) + total(ownFile?.owed)
if (over.length || raised.length) {
  console.error('✗ check:two-places — the node and its people stand in two places (CLAUDE.md, section 2):')
  for (const kind of Object.keys(KINDS)) {
    const mine = over.filter((x) => x.kind === kind)
    if (!mine.length) continue
    console.error(`\n  ${kind}: ${KINDS[kind].say}`)
    for (const { f, list, free } of mine) for (const x of list.slice(-Math.min(list.length, list.length - free + (free ? 2 : 0), 12))) console.error(`    ${f}:${x.n} ${x.text}${free ? `   (${list.length} here, ${free} in the debt)` : ''}`)
  }
  for (const r of raised) console.error(`\n  the debt was raised by hand — ${r}: it only falls`)
  console.error('\n  A line that is lawfully the machine\'s says why: // @node — <why>; one about the person\'s own device: // @person — <whose it is>')
  if (!CORE && !ownFile && beforeGuard()) console.error('  This element took the guard with code of its own: its old lines become its own debt once — npm run check:two-places -- --adopt')
  console.error('===TWO_PLACES_FAILED===')
  process.exit(1)
}
const left = found.length - Object.entries(seen).reduce((n, [k, m]) => n + Object.entries(m).reduce((a, [f, l]) => a + Math.min(l.length, lawfulOf(k, f)), 0), 0)
console.log(`✓ check:two-places — ${files.length} files: nothing new takes the machine for the person${debtNow ? `; the old debt is ${left} lines${left < debtNow ? ` (${debtNow} in the file: lower it — --lower)` : ''}` : ''}`)
console.log('===TWO_PLACES_OK===')
