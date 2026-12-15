// A PROJECT FILE'S DESIGN PROTOTYPE IS DATA (core step 950-5; Roma, Telegram 530: «Пользователь может работать просто над прототипами
// дизайн который будет применять во внешних инструментах … готовые дизайны будут храниться в двух маршрутах это дизайны собственной
// страницы и дизайны проектов»). The site's prototype is code under app/ (its sections, a build, a pin — `prototype.mjs`); a file's
// prototype is a work folder in this element's DATA, outside git, and its result is an artifact of that file drawn by the kit's
// `artifact-design` — no build, no commit, `git status` stays clean.
//   npm run prototype -- new <id> --skill <mark> --file <file id> [--title "<name>"]
//   npm run prototype -- done <id> [--dry]      the package checked, the body written, the artifact stored, the core told
// The body's shape is the tool's contract (`designOf` / `designBody` in _tools/artifact-design/types/artifact-design.ts): the rules of
// DESIGN.md, the two pictures, a ```json tokens fence and a ```html prototype fence. It is written here in plain JavaScript because an
// element may run on an early Node 22 that cannot load the tool's TypeScript; `prototype-file.test.mjs` reads it back with the tool.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { corePost, env } from './core-door.mjs'
import { ID, ROOT, SKILL_MARK, designFile, readJson, tokenProblems } from './prototype-lib.mjs'
import { isId } from '../lib/projects/threads.mjs'
import { fileWorkDir } from '../lib/design/work-dir.mjs'

/** The largest prototype page a body takes: the artifact keeps 200 000 characters, the tokens and the rules need their room. */
export const HTML_MAX = 150_000
export const dataDir = () => env.SERVICE_DATA_DIR?.trim() || join(ROOT, 'data')
/** 950-8: one rule with the server's door of the pictures (`lib/design/work-dir.mjs`). */
export const workDir = (id) => (ID.test(id ?? '') ? fileWorkDir(ROOT, id, env) : null)
const write = (file, value) => { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, typeof value === 'string' ? value : `${JSON.stringify(value, null, 2)}\n`, 'utf8') }
const fenceFor = (text) => '`'.repeat(Math.max(2, ...Array.from(String(text).matchAll(/`+/g), (m) => m[0].length)) + 1)

/** The artifact's body — the same shape the tool's `designBody` writes and its `designOf` reads. */
export function designBody({ rules, pictures, tokens, html }) {
  const t = JSON.stringify(tokens, null, 2)
  const tf = fenceFor(t)
  const hf = fenceFor(html)
  const pics = pictures.map((p) => `![${String(p.words).replace(/[[\]]/g, '')}](${p.src})`).join('\n\n')
  return [String(rules).trim(), pics, `${tf}json tokens\n${t}\n${tf}`, `${hf}html prototype\n${String(html).trim()}\n${hf}`].filter(Boolean).join('\n\n')
}

/** `new <id> --skill <mark> --file <file id>`: the work folder in the data, never a file of the repository. */
export function newFilePrototype(id, { skill, file, title }) {
  if (!ID.test(id ?? '')) return { fail: 'a prototype id is a-z, 0-9 and «-», up to 48' }
  if (!skill || !SKILL_MARK.test(skill)) return { fail: '--skill <mark> is required (the skill the core handed to this element)' }
  if (!isId(file)) return { fail: '--file <file id> is a file of the Mini App\'s Projects (npm run projects -- find "<words>")' }
  const dir = workDir(id)
  if (existsSync(dir)) return { fail: `${id} already exists in ${dir}` }
  write(join(dir, 'prototype.json'), { id, skill, target: `file:${file}`, file, status: 'draft', createdAt: new Date().toISOString(), ...(title ? { title } : {}) })
  write(join(dir, 'tokens.json'), readJson(designFile()) ?? {})
  return { dir }
}

/** What a file prototype still lacks before it becomes an artifact, in words. */
export function fileProblems(dir) {
  const out = []
  const record = readJson(join(dir, 'prototype.json'))
  if (!record || !SKILL_MARK.test(record.skill ?? '') || !isId(record.file)) out.push('prototype.json names no skill or no file — make it again with npm run prototype -- new … --file')
  out.push(...tokenProblems(readJson(join(dir, 'tokens.json'))).map((p) => `tokens.json: ${p}`))
  const rules = existsSync(join(dir, 'DESIGN.md')) ? readFileSync(join(dir, 'DESIGN.md'), 'utf8').trim() : ''
  if (!rules) out.push('DESIGN.md is missing — the rules of the look that tokens cannot hold')
  const page = join(dir, 'prototype.html')
  if (!existsSync(page)) out.push('prototype.html is missing — ONE self-contained page (its CSS inside, pictures from https or data:)')
  else {
    if (statSync(page).size > HTML_MAX) out.push(`prototype.html is ${statSync(page).size} bytes — at most ${HTML_MAX}: inline less, move big pictures out`)
    if (!/<html[\s>]/i.test(readFileSync(page, 'utf8'))) out.push('prototype.html has no <html> — a whole page, not a fragment')
  }
  for (const s of ['mobile', 'desktop']) if (!existsSync(join(dir, 'shots', `${s}.png`))) out.push(`shots/${s}.png is missing — the page at ${s === 'mobile' ? 390 : 1280} px`)
  return out
}

/** 968-G1a-1: the words a stranger reads under a design's title — its page on the site is private until the person opens it. */
const describeDesign = (title) => `${/[а-яё]/i.test(title) ? 'Прототип дизайна: вид на телефоне и компьютере, правила облика, цвета и шрифты' : 'A design prototype: its look on a phone and a computer, the rules of the style, colours and fonts'}`

/** `done <id> [--dry]`: the checked package becomes the body, the body becomes the file's artifact, the core hears «made». */
export async function doneFilePrototype(id, { dry = false } = {}) {
  const dir = workDir(id)
  if (!dir || !existsSync(join(dir, 'prototype.json'))) return { fail: `no file prototype «${id}» in ${dataDir()}/design` }
  const problems = fileProblems(dir)
  if (problems.length) return { fail: `not ready:\n${problems.map((p) => `  - ${p}`).join('\n')}` }
  const record = readJson(join(dir, 'prototype.json'))
  const body = designBody({
    rules: readFileSync(join(dir, 'DESIGN.md'), 'utf8'),
    pictures: [{ words: '📱 390 px', src: join(dir, 'shots', 'mobile.png') }, { words: '🖥 1280 px', src: join(dir, 'shots', 'desktop.png') }],
    tokens: readJson(join(dir, 'tokens.json')),
    html: readFileSync(join(dir, 'prototype.html'), 'utf8'),
  })
  const bodyFile = join(dir, 'artifact.md')
  write(bodyFile, body)
  if (dry) return { dry: bodyFile }
  const title = record.title || `${record.skill.split(/[@:/]/).pop()} · ${id}`
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'projects.mjs'), 'artifact', record.file, title, '--body-file', bodyFile, '--tool', 'artifact-design', '--faq', 'none', '--description', describeDesign(title), ...(record.artifact ? ['--id', record.artifact] : [])], { cwd: ROOT, encoding: 'utf8', env: process.env })
  const said = String(r.stdout ?? '') + String(r.stderr ?? '')
  const m = /===PROJECTS_ARTIFACT=== (\S+) .*· page (\S+)/.exec(said)
  if (r.status !== 0 || !m) return { fail: `the artifact was not written:\n${said.trim().slice(0, 600)}` }
  write(join(dir, 'prototype.json'), { ...record, status: 'ready', readyAt: new Date().toISOString(), artifact: m[1], page: m[2] })
  const told = await corePost('/api/node/my-design', { act: 'made', target: record.target, prototype: id, artifact: m[1] })
  return { artifact: m[1], page: m[2], told: told.status === 200 && told.body?.ok ? 'the core recorded it' : `the core did not record it (${told.body?.reason ?? told.error ?? told.status}) — the artifact stands; tell the core in words: npm run reply-core "prototype ${id} is ready: artifact ${m[1]}"` }
}
