// THE DAY THEME ONLY — the guard (core step 1004; Roma, the owner of Fractera, 2026-12-23: «Не нужно использовать ночную тему … переключение
// на ночную тему текущий версии давай уберём вообще», for every app; before it, 2026-12-17, a dark title on a dark green talk nobody could
// read). No person sees a night screen of this element, whatever their device, their Telegram or an old cookie says. What holds it:
//   1. nothing puts the class `dark` on a page and nothing asks the device or an env for a theme (app, components, lib, providers, _tools);
//   2. the shell's provider takes the class off if somebody else's script puts it (components/shell/theme-provider.client.tsx);
//   3. styles/*.css give no look to `.dark` and none to a device's night; `:root` says `color-scheme: only light`, the layout says it to the
//      browser too, and so does every page the server draws by itself;
//   4. the Mini App's bridge takes Telegram's theme only when it is a day one.
// The dark half of the design's tokens stays (config/design, DESIGN-CONFIG): unused, not forbidden. `--spoil` proves the guard sees each
// breach (the negative control): every check runs on a broken copy and must fail.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CODE = ['app', 'components', 'lib', 'providers', 'hooks', '_tools']
const PROVIDER = 'components/shell/theme-provider.client.tsx'
const BRIDGE = 'components/tg/tg-bridge.client.tsx'
const LAYOUT = 'app/[lang]/layout.tsx'
const CSS = 'styles/globals.css'

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8')
const walk = (dir, ext) => !existsSync(dir) ? [] : readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'node_modules' ? [] : walk(p, ext)) : ext.test(n) ? [p] : [] })
/** Comments out, line numbers kept: a rule told in words is not a breach. */
const bare = (src) => src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/(^|[^:"'`\\])\/\/[^\n]*/g, '$1')

/** Each: what is written → why it is a breach. */
const BREACHES = [
  [/classList\s*\.\s*(?:add|toggle|replace)\([^)]*['"`]dark['"`]/, 'puts the class `dark` on a page'],
  [/<html[^>]*className=[^>]*\bdark\b/, 'draws a page with the class `dark`'],
  [/prefers-color-scheme/, 'asks the device for its night'],
  [/NEXT_PUBLIC_DEFAULT_THEME/, 'asks the environment for a theme'],
  [/(?<!prefers-)color-?[sS]cheme["']?\s*:\s*["'`]?(?!\s*only light)[a-z]/, 'names a colour scheme other than `only light`'],
]
function checkCode(rel, src) {
  const bad = []
  bare(src).split('\n').forEach((l, i) => { for (const [re, why] of BREACHES) if (re.test(l)) bad.push(`${rel}:${i + 1}: ${why}`) })
  return bad
}

function checkCss(rel, src) {
  const bad = []
  bare(src).split('\n').forEach((l, i) => {
    if (l.trimStart().startsWith('@custom-variant')) return // Tailwind's own `dark:` — it answers to a class nothing sets
    if (/\.dark\b|data-tg-scheme/.test(l)) bad.push(`${rel}:${i + 1}: gives a look to the night`)
    if (/prefers-color-scheme/.test(l)) bad.push(`${rel}:${i + 1}: asks the device for its night`)
  })
  return bad
}

const must = (rel, src, re, what) => (re.test(src) ? [] : [`${rel}: ${what}`])
const checkRoot = (css) => must(CSS, bare(css), /:root\s*\{[^}]*color-scheme:\s*only light/, 'no `:root { color-scheme: only light }`')
const checkProvider = (src) => [
  ...must(PROVIDER, src, /classList\.remove\('dark'\)/, 'the provider does not take the class `dark` off'),
  ...must(PROVIDER, src, /useEffect\(dayOnly, \[\]\)/, 'the provider does not hold the day at mount'),
]
const checkBridge = (src) => must(BRIDGE, src, /function applyTheme\([^)]*\) \{\s*if \([^\n]*!isDay\(/, "Telegram's theme is applied without asking whether it is a day one")
const checkLayout = (src) => must(LAYOUT, src, /colorScheme:\s*"only light"/, 'the layout does not tell the browser `only light`')

const sheets = () => walk(join(ROOT, 'styles'), /\.css$/).map((p) => relative(ROOT, p))

if (process.argv.includes('--spoil')) {
  const spoiled = [
    ['a script that adds the class', checkCode('x.ts', "document.documentElement.classList.add('dark')")],
    ['a script that toggles the class', checkCode('x.ts', 'root.classList.toggle("dark", prefersDark)')],
    ['a page drawn dark', checkCode('x.tsx', '<html lang="en" className="dark">')],
    ['a question to the device', checkCode('x.ts', "window.matchMedia('(prefers-color-scheme: dark)')")],
    ['a theme from the environment', checkCode('x.ts', 'process.env.NEXT_PUBLIC_DEFAULT_THEME')],
    ['a server page for both themes', checkCode('x.ts', '`<style>:root{color-scheme:light dark}</style>`')],
    ['a dark rule in the styles', checkCss('x.css', '.dark:has([data-tg-app]) { --tg-page: #000; }')],
    ["the device's night in the styles", checkCss('x.css', '@media (prefers-color-scheme: dark) { :root { --a: #000; } }')],
    ['no scheme at the root', checkRoot(read(CSS).replace('color-scheme: only light', 'color-scheme: light dark'))],
    ['a provider that lets the night be', checkProvider(read(PROVIDER).replace('useEffect(dayOnly, [])', 'useEffect(() => undefined, [])'))],
    ["Telegram's night let in", checkBridge(read(BRIDGE).replace(/ \|\| !isDay\([^\n]*\)\) return/, ') return'))],
    ['a layout silent about the scheme', checkLayout(read(LAYOUT).replace('colorScheme: "only light"', ''))],
  ]
  const quiet = [ // said in words, or a day look: never a breach
    ['a comment', checkCode('x.ts', "// classList.add('dark') is gone\n/* prefers-color-scheme */ const a = 1")],
    ['the class taken off', checkCode('x.ts', "root.classList.remove('dark')")],
    ['a day page', checkCode('x.ts', '`<style>:root{color-scheme:only light}</style>`')],
    ["shadcn's own variant", checkCss('x.css', '@custom-variant dark (&:is(.dark *));')],
  ]
  const missed = [...spoiled.filter(([, b]) => !b.length).map(([n]) => `missed: ${n}`), ...quiet.filter(([, b]) => b.length).map(([n]) => `false alarm: ${n}`)]
  if (missed.length) { console.error(`===DAY_THEME_SPOIL_FAILED=== ${missed.join('; ')}`); process.exit(1) }
  console.log(`===DAY_THEME_SPOIL_OK=== ${spoiled.length} breaches caught, ${quiet.length} innocent lines let through`)
  process.exit(0)
}

const code = CODE.flatMap((d) => walk(join(ROOT, d), /(?<!\.test)\.(?:tsx?|mjs|cjs|css)$/)).map((p) => relative(ROOT, p))
const bad = [
  ...code.flatMap((rel) => checkCode(rel, read(rel))),
  ...sheets().flatMap((rel) => checkCss(rel, read(rel))),
  ...checkRoot(read(CSS)), ...checkProvider(read(PROVIDER)), ...checkLayout(read(LAYOUT)),
  ...(existsSync(join(ROOT, BRIDGE)) ? checkBridge(read(BRIDGE)) : []),
]
if (bad.length) {
  console.error(`===DAY_THEME_FAILED=== somebody may see a night screen (the day theme only, Roma 2026-12-23):\n  ${bad.join('\n  ')}`)
  process.exit(1)
}
console.log(`===DAY_THEME_OK=== the day theme only: ${code.length} code files, ${sheets().length} style sheets, the shell, the layout and Telegram's bridge`)
