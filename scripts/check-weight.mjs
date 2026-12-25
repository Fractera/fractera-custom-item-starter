// THE MINI APP STAYS LIGHT (core step 1013-6; Roma, 25 Dec 2026, Telegram 4630: «чтобы не было такого что … наш Telegram мини приложение стало
// открываться целый час»). ✗ That day every screen of it carried 452 KB of scripts — 6460 icons nobody drew were in each of them, and no check had
// said a word while they came. Runs right AFTER `next build` (script `build`), because only the build knows what a page really loads: the scripts
// named in the page it has just made, packed as they travel (gzip), without those of old browsers (`noModule`). A branch over its budget stops the
// build and is told by name: what the page is made of, the heaviest first — by the maps of its server half.
//   node scripts/check-weight.mjs          the build of NEXT_DIST_DIR (or .next)
//   node scripts/check-weight.mjs --self   the check itself on a made-up build: a light one passes, one heavy import is refused by its name
// 🔒 A budget is raised only by a decision, never to let a build through: first load the heavy part when its screen is opened (`next/dynamic`).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
// Measured on 25 Dec 2026: 300, 258 and 242 KB. A tenth above it is room for the element's own screens.
const BUDGET_KB = { tg: 330, design: 285, prototypes: 270 }

/** The scripts a page loads by itself, without the ones only an old browser takes. */
export function scriptsOf(html) {
  const out = new Set()
  for (const [tag, src] of html.matchAll(/<script\b[^>]*?\bsrc="\/_next\/(static\/[^"?]+\.js)[^>]*>/g)) if (!/\bnomodule\b/i.test(tag)) out.add(decodeURIComponent(src))
  return [...out]
}

/** Every made page of the budgeted branches: `{ branch, page, kb }`, the heaviest first. One language is enough: the scripts are the same. */
export function weigh(dist) {
  const app = join(dist, 'server', 'app')
  const lang = existsSync(app) && readdirSync(app, { withFileTypes: true }).find((e) => e.isDirectory() && /^[a-z]{2}(-[A-Za-z]+)?$/.test(e.name) && existsSync(join(app, e.name, 'tg.html')))?.name
  if (!lang) return []
  const packed = new Map()
  const size = (file) => { if (!packed.has(file)) packed.set(file, gzipSync(readFileSync(join(dist, file))).length); return packed.get(file) }
  const out = []
  const walk = (dir, at) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const page = at ? `${at}/${e.name}` : e.name
      if (e.isDirectory()) { if (!e.name.endsWith('.segments')) walk(join(dir, e.name), page); continue }
      const branch = page.split('/')[0].replace(/\.html$/, '')
      if (!page.endsWith('.html') || !BUDGET_KB[branch]) continue
      const bytes = scriptsOf(readFileSync(join(dir, e.name), 'utf8')).reduce((sum, f) => sum + size(f), 0)
      out.push({ branch, page: `/${lang}/${page.replace(/\.html$/, '')}`, kb: Math.round(bytes / 1024) })
    }
  }
  walk(join(app, lang), '')
  return out.sort((a, b) => b.kb - a.kb)
}

/** What the pages of a branch are made of — packages by name, our files by path — the biggest first (the length of their source). */
export function madeOf(dist, branch) {
  const dir = join(dist, 'server', 'app', '[lang]', '(protectedLayer)', branch), by = new Map(), seen = new Set()
  const manifests = []
  const find = (d) => { if (existsSync(d)) for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? find(join(d, e.name)) : e.name === 'page_client-reference-manifest.js' && manifests.push(join(d, e.name)) }
  find(dir)
  const chunks = new Set()
  for (const file of manifests) {
    globalThis.__RSC_MANIFEST = {}
    createRequire(import.meta.url)(resolve(file))
    for (const m of Object.values(globalThis.__RSC_MANIFEST)) for (const one of Object.values(m.ssrModuleMapping ?? {})) for (const w of Object.values(one)) for (const c of w.chunks ?? []) chunks.add(c)
  }
  for (const c of chunks) {
    const map = join(dist, `${c}.map`)
    if (!existsSync(map)) continue
    const j = JSON.parse(readFileSync(map, 'utf8'))
    for (const part of j.sections ? j.sections.map((s) => s.map) : [j]) part.sources?.forEach((raw, i) => {
      const name = decodeURIComponent(raw), pkg = name.match(/^.*node_modules\/((?:@[^/]+\/)?[^/]+)\//)
      const key = pkg ? pkg[1] : name.replace(/^.*\[project\]\//, '').replace(/^(\.\.?\/)+/, '')
      if (seen.has(name)) return
      seen.add(name)
      by.set(key, (by.get(key) ?? 0) + (part.sourcesContent?.[i]?.length ?? 0))
    })
  }
  return [...by].filter(([k]) => k !== 'next').sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, kb: Math.round(n / 1024) }))
}

function check(dist) {
  const pages = weigh(dist), over = []
  for (const branch of Object.keys(BUDGET_KB)) {
    const top = pages.find((p) => p.branch === branch)
    if (top && top.kb > BUDGET_KB[branch]) over.push({ ...top, budget: BUDGET_KB[branch], of: madeOf(dist, branch) })
  }
  return { pages, over }
}

function selfTest() {
  const dist = mkdtempSync(join(tmpdir(), 'weight-'))
  const noise = (kb) => Array.from({ length: kb * 1024 }, (_, i) => String.fromCharCode(33 + ((i * 7919 + ((i * i) % 104729)) % 90))).join('')
  const put = (file, text) => { mkdirSync(dirname(join(dist, file)), { recursive: true }); writeFileSync(join(dist, file), text) }
  try {
    put('static/chunks/own.js', 'let a = 1')
    put('static/chunks/old.js', noise(2000))
    const page = (more = '') => `<script src="/_next/static/chunks/own.js" async=""></script><script src="/_next/static/chunks/old.js" noModule=""></script>${more}`
    put('server/app/ru/tg.html', page())
    const light = check(dist)
    if (light.pages.length !== 1 || light.over.length) throw new Error(`a light page is not passed: ${JSON.stringify(light)}`)
    const heavy = 'static/chunks/heavy.js'
    let kb = 400
    do put(heavy, noise(kb)); while (gzipSync(readFileSync(join(dist, heavy))).length < (BUDGET_KB.tg + 20) * 1024 && (kb *= 2) < 60_000)
    put('server/app/ru/tg.html', page(`<script src="/_next/${heavy}" async=""></script>`))
    put('server/app/[lang]/(protectedLayer)/tg/page_client-reference-manifest.js', `globalThis.__RSC_MANIFEST["/tg"] = ${JSON.stringify({ ssrModuleMapping: { 1: { '*': { chunks: ['server/chunks/ssr/a.js'] } } } })}`)
    put('server/chunks/ssr/a.js.map', JSON.stringify({ sources: ['../../../node_modules/heavy-charts/dist/index.js', '../../../app/x.tsx'], sourcesContent: ['x'.repeat(900_000), 'y'] }))
    const { over } = check(dist)
    if (over.length !== 1 || over[0].of[0]?.name !== 'heavy-charts') throw new Error(`one heavy import is not refused by its name: ${JSON.stringify(over)}`)
  } finally { rmSync(dist, { recursive: true, force: true }) }
  console.log('===WEIGHT_SELF_OK=== a light page passes, one heavy import is refused by its name')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self')) selfTest()
  else {
    const { pages, over } = check(join(ROOT, process.env.NEXT_DIST_DIR || '.next'))
    if (!pages.length) console.log('===WEIGHT_OK=== no made page of the Mini App in this build')
    for (const o of over) {
      console.error(`✗ ${o.page} carries ${o.kb} KB of scripts, its budget is ${o.budget} KB. Made of (source, the biggest first): ${o.of.map((x) => `${x.name} ${x.kb}`).join(' · ') || 'no maps in this build'}`)
      console.error('  Load the heavy part when its screen is opened (next/dynamic), or take only the pieces you draw. What came in: `git diff` of the imports.')
    }
    if (over.length) { console.error(`===WEIGHT_FAILED=== ${over.length}`); process.exit(1) }
    if (pages.length) console.log(`===WEIGHT_OK=== ${Object.keys(BUDGET_KB).map((b) => [b, pages.find((p) => p.branch === b)]).filter(([, p]) => p).map(([b, p]) => `${b} ${p.kb} of ${BUDGET_KB[b]} KB`).join(' · ')}`)
  }
}
