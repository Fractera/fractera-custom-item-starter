// A MATTER'S SCREEN IN THE MINI APP IS LIGHT ONLY — the guard (Roma, 2026-12-17, through kub97: a dark title on the dark green talk of
// «Заменить главный кран…», nearly unreadable; «тёмная тема в чате и делах строго запрещена … сторож в пребилде»). Three things hold it:
//   1. every rule of styles/globals.css that gives the Mini App a dark look (`.dark`, `data-tg-scheme="dark"`) or Telegram's theme
//      (`data-tg-theme`) keeps the matter's screen out with `:not(:has([data-tg-file]))`, and `:root:has([data-tg-file])` says `color-scheme: light`;
//   2. the matter's screen (TgFile) carries `data-tg-file` and calls `lightOnly()` (lib/tg-light-only.mjs: the element's `.dark` stays off);
//   3. no `dark:` variant and no `.dark` class in the matter's views and the tools they draw (the chat, the timeline).
// `--spoil` proves the guard sees each breach (the negative control): every check runs on a broken copy and must fail.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CSS = 'styles/globals.css'
const FILE = 'app/[lang]/(protectedLayer)/tg/_widgets/dynamic/widget-dynamic-tg-projects/file.client.tsx'
const VIEWS = ['app/[lang]/(protectedLayer)/tg/_widgets/dynamic/widget-dynamic-tg-projects', '_tools/chat', '_tools/thread-timeline']
const OUT = ':not(:has([data-tg-file]))'

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8')
const walk = (dir) => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|mjs|css)$/.test(n) ? [p] : [] })

/** The selectors of every rule in a stylesheet (comments dropped), with the line each begins on. */
function rules(css) {
  const out = []
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
  const re = /([^{}]+)\{/g
  let m
  while ((m = re.exec(plain))) {
    const sel = m[1].trim()
    if (!sel || sel.startsWith('@')) continue
    out.push({ sel, line: plain.slice(0, m.index + m[0].length - m[1].trimStart().length).split('\n').length })
  }
  return out
}

/** A selector list cut at its top-level commas only — `:is(a, b)` stays one part. */
function topLevel(sel) {
  const parts = []
  let depth = 0, from = 0
  for (let i = 0; i < sel.length; i++) {
    if (sel[i] === '(') depth++
    else if (sel[i] === ')') depth--
    else if (sel[i] === ',' && depth === 0) { parts.push(sel.slice(from, i).trim()); from = i + 1 }
  }
  parts.push(sel.slice(from).trim())
  return parts
}

function checkCss(css) {
  const bad = []
  for (const { sel, line } of rules(css)) {
    if (!sel.includes('data-tg-app')) continue
    for (const part of topLevel(sel)) {
      const darkLook = /\.dark\b|data-tg-scheme="dark"|\[data-tg-theme\]/.test(part)
      if (darkLook && !part.includes(OUT)) bad.push(`${CSS}:${line}: «${part}» reaches a matter's screen — add ${OUT}`)
    }
  }
  if (!/:root:has\(\[data-tg-file\]\)\s*\{[^}]*color-scheme:\s*light/.test(css)) bad.push(`${CSS}: no \`:root:has([data-tg-file]) { color-scheme: light }\``)
  return bad
}

function checkFile(src) {
  const bad = []
  if (!/data-tg-file=/.test(src)) bad.push(`${FILE}: the matter's screen lost its mark data-tg-file`)
  if (!/useEffect\(\(\)\s*=>\s*lightOnly\(\)/.test(src)) bad.push(`${FILE}: the matter's screen does not call lightOnly() — the element's .dark would stay on`)
  return bad
}

function checkView(rel, src) {
  const bad = []
  src.split('\n').forEach((l, i) => {
    if (/(^|[\s"'`])dark:/.test(l) || /classList\.(add|toggle)\(\s*['"]dark['"]/.test(l)) bad.push(`${rel}:${i + 1}: a dark variant in a matter's view`)
  })
  return bad
}

const views = VIEWS.flatMap((d) => walk(join(ROOT, d))).map((p) => [relative(ROOT, p), readFileSync(p, 'utf8')])

if (process.argv.includes('--spoil')) {
  const css = read(CSS)
  const spoiled = [
    ['a dark rule without the matter cut', checkCss(css.replace(`:root[data-tg-scheme="dark"]:has([data-tg-app])${OUT}`, ':root[data-tg-scheme="dark"]:has([data-tg-app])'))],
    ['Telegram\'s theme reaching the matter', checkCss(css.replace(`:is(:not([data-tg-scheme="dark"]), ${OUT})`, ''))],
    ['no light colour scheme', checkCss(css.replace(/(:root:has\(\[data-tg-file\]\)\s*\{[^}]*color-scheme:\s*)light/, '$1dark'))],
    ['the matter without lightOnly', checkFile(read(FILE).replace('useEffect(() => lightOnly(), [])', 'useEffect(() => undefined, [])'))],
    ['a dark: class in a view', checkView('spoiled.tsx', '<div className="bg-card dark:bg-black" />')],
  ]
  const missed = spoiled.filter(([, bad]) => bad.length === 0).map(([name]) => name)
  if (missed.length) { console.error(`===TG_LIGHT_SPOIL_FAILED=== the guard missed: ${missed.join('; ')}`); process.exit(1) }
  console.log(`===TG_LIGHT_SPOIL_OK=== ${spoiled.length} breaches, each caught`)
  process.exit(0)
}

const bad = [...checkCss(read(CSS)), ...checkFile(read(FILE)), ...views.flatMap(([rel, src]) => checkView(rel, src))]
if (bad.length) {
  console.error(`===TG_LIGHT_FAILED=== a matter's screen in the Mini App may turn dark (Roma 2026-12-17: light only):\n  ${bad.join('\n  ')}`)
  process.exit(1)
}
console.log(`===TG_LIGHT_OK=== a matter's screen stays light: the styles, its lightOnly() and ${views.length} view file(s) without a dark variant`)
