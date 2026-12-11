// A project file's design prototype is DATA (core step 950-5): `prototype new … --file` and `done --dry` write only into the element's
// data folder (here a temporary one) and leave `git status` as it was; `done` refuses a package with a missing part, naming each; the
// body reads back with the tool's own reader where this Node can load TypeScript (22.18+), by its fences otherwise.
//   node scripts/prototype-file.test.mjs           — the data path (part of prebuild: it touches no file of the repository)
//   node scripts/prototype-file.test.mjs --site    — plus the negative control: a SITE prototype writes under app/ (removed after)
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newId } from '../lib/projects/threads.mjs'
import { ROOT, pagesDir } from './prototype-lib.mjs'

let failures = 0
const check = (label, ok, got) => { if (!ok) failures++; console.log(`  ${ok ? '✓' : '✗'} ${label}${ok ? '' : ` — got ${String(got).slice(0, 400)}`}`) }
const data = mkdtempSync(join(tmpdir(), 'proto-file-'))
const run = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'prototype.mjs'), ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, SERVICE_DATA_DIR: data } })
const said = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`
const status = () => execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean).sort().join('\n')
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

const before = status()
const id = `t-file-${Date.now().toString(36)}`
const file = newId()
try {
  const made = run('new', id, '--skill', 'owner/repo@frontend-design', '--file', file, '--title', 'Обложка учебника')
  const dir = join(data, 'design', id)
  check('new --file: the work folder is in the data, with its record and the element\'s tokens', said(made).includes('===PROTOTYPE_FILE_NEW===') && existsSync(join(dir, 'prototype.json')) && existsSync(join(dir, 'tokens.json')), said(made))
  check('the record names the file as its target', JSON.parse(readFileSync(join(dir, 'prototype.json'), 'utf8')).target === `file:${file}`, readFileSync(join(dir, 'prototype.json'), 'utf8'))
  const bad = run('new', `${id}-x`, '--skill', 'owner/repo@x', '--file', '../../etc')
  check('negative: a file id that is not a file of the Projects is refused', said(bad).includes('===PROTOTYPE_FAIL===') && !existsSync(join(data, 'design', `${id}-x`)), said(bad))

  const early = run('done', id, '--dry')
  check('negative: done names every missing part — DESIGN.md, prototype.html, both pictures', ['DESIGN.md is missing', 'prototype.html is missing', 'shots/mobile.png', 'shots/desktop.png'].every((w) => said(early).includes(w)), said(early))

  const HTML = '<!doctype html><html lang="ru"><head><title>Обложка</title><style>h1{font:600 40px Lora}</style></head><body><h1>Учебник</h1><pre>```code```</pre></body></html>'
  writeFileSync(join(dir, 'DESIGN.md'), '# Обложка учебника\n\nСпокойный синий, крупный заголовок, много воздуха.\n')
  writeFileSync(join(dir, 'prototype.html'), HTML)
  mkdirSync(join(dir, 'shots'), { recursive: true })
  writeFileSync(join(dir, 'shots', 'mobile.png'), PNG)
  writeFileSync(join(dir, 'shots', 'desktop.png'), PNG)
  const done = run('done', id, '--dry')
  const bodyFile = join(dir, 'artifact.md')
  check('done --dry writes the body only', said(done).includes('===PROTOTYPE_FILE_BODY===') && existsSync(bodyFile), said(done))
  const body = existsSync(bodyFile) ? readFileSync(bodyFile, 'utf8') : ''
  check('the body: the rules, both pictures by their paths, the tokens fence, the prototype fence', body.includes('Спокойный синий') && body.includes(`(${join(dir, 'shots', 'mobile.png')})`) && body.includes(`(${join(dir, 'shots', 'desktop.png')})`) && /`{3,}json tokens\n/.test(body) && /`{4,}html prototype\n/.test(body), body.slice(0, 300))
  if (process.features?.typescript) {
    const { designOf } = await import('../_tools/artifact-design/types/artifact-design.ts')
    const d = designOf(body)
    check('the tool\'s own reader takes the page and the tokens back as written', d.html === HTML && d.tokens !== null && !d.rules.includes('<h1>'), JSON.stringify({ html: d.html?.slice(0, 80), tokens: Boolean(d.tokens) }))
  } else console.log('  · this Node cannot load TypeScript — the tool\'s reader is checked in the core (scripts/artifact-design.test.mjs)')
  check('data, not code: git status is exactly what it was', status() === before, `${status()}\n--- before ---\n${before}`)

  if (process.argv.includes('--site')) {
    const site = `t-site-${Date.now().toString(36)}`
    try {
      const r = run('new', site, '--skill', 'owner/repo@frontend-design')
      const after = status()
      check('negative control: a SITE prototype writes code under app/…/prototypes/_pages/', said(r).length > 0 && after !== before && after.includes(`prototypes/_pages/${site}/`), after)
    } finally {
      rmSync(join(pagesDir(), site), { recursive: true, force: true })
      spawnSync(process.execPath, [join(ROOT, 'scripts', 'prototype.mjs'), 'index'], { cwd: ROOT, encoding: 'utf8' })
    }
    check('the site prototype removed — git status is back as it was', status() === before, status())
  }
} finally {
  rmSync(data, { recursive: true, force: true })
}

if (failures) { console.error(`===PROTOTYPE_FILE_TEST_FAILED=== ${failures}`); process.exit(1) }
console.log('===PROTOTYPE_FILE_TEST_OK=== a file\'s design is data: the work folder and the body, no file of the repository')
