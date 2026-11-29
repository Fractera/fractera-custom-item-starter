// THE QUIZ SKILL SAYS ONLY WHAT WORKS (core step 871-3). An agent builds from these texts and reads no code, so a command, an operation or
// a field that does not exist costs it a refused turn. Every example of the skill is run here, in order, on the tree the text itself shows:
//   references/operations.md  its lists of operations, on an empty quiz; its table is the one of quiz-edit.mjs, field by field
//   references/versions.md    the tree of its first text block; then every list of operations, and every line «N branches · …» is what
//                             the command prints at that place
//   SKILL.md and both         every `npm run <x>` is in package.json, every reference named is a file, every slice of the tree
//                             (`npm run quiz:tree -- <what>`, or only `-- <what>`) answers on that tree
// Exit code 1 on any miss. In the prebuild; the commands run in a throwaway folder, never in this one.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIELDS, applyOps, planLine, quizProblems } from './quiz-edit.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const skill = join(here, '..', '.claude', 'skills', 'build-skills', 'skills', 'product-quiz')
const files = { skill: join(skill, 'SKILL.md'), operations: join(skill, 'references', 'operations.md'), versions: join(skill, 'references', 'versions.md') }
if (!existsSync(files.skill)) { console.log('===QUIZ_SKILL_TEST_OK=== this element has no skill product-quiz'); process.exit(0) }

let passed = 0
const t = (name, fn) => { try { fn(); passed += 1; console.log(`  ✓ ${name}`) } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1 } }
const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
/** The fenced blocks of a text in their order: { kind, body }. */
const blocks = (text) => [...text.matchAll(/^ *```(json|text)\n([\s\S]*?)^ *```$/gm)].map((m) => ({ kind: m[1], body: m[2].trimEnd() }))
const operations = (b) => { const v = b.kind === 'json' ? JSON.parse(b.body) : null; return Array.isArray(v) ? v : null }

/** A quiz from a printed tree: «✓ 1.2 Title», two spaces a level. */
function quizOf(text) {
  const MARK = { '✓': 'answered', '◇': 'agent', '○': 'open' }
  const tree = []
  let stack = []
  for (const line of text.split('\n')) {
    const m = /^\s*([✓◇○]) (\d+(?:\.\d+)*) (.+)$/.exec(line)
    assert.ok(m, `not a branch: «${line}»`)
    const node = { n: m[2], title: m[3], mark: MARK[m[1]], a: `What ${m[3]} is.` }
    stack = stack.slice(0, m[2].split('.').length - 1)
    if (stack.length) (stack.at(-1).children ??= []).push(node); else tree.push(node)
    stack.push(node)
  }
  return { tree, depth: Math.max(...text.match(/\d+(?:\.\d+)*/g).map((n) => n.split('.').length)) }
}
const run = (quiz, ops) => { const r = applyOps(quiz, ops); assert.ok(r.ok, `refused: ${r.refused?.join('; ')}\n${JSON.stringify(ops[0])}…`); return r.quiz }

const texts = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, existsSync(f) ? read(f) : '']))
let example = null

t('operations.md: its lists of operations work one after another on an empty quiz', () => {
  const lists = blocks(texts.operations).map(operations).filter(Boolean)
  assert.ok(lists.length, 'it shows no list of operations')
  assert.deepEqual(quizProblems(lists.reduce(run, {})), [])
})

t('versions.md: its example runs from the tree to the second version, and every printed line is what the command says there', () => {
  const list = blocks(texts.versions)
  assert.ok(list[0]?.kind === 'text', 'its first block is the tree')
  example = quizOf(list[0].body)
  let lines = 0
  for (const b of list.slice(1)) {
    const ops = operations(b)
    if (ops) example = run(example, ops)
    else { assert.equal(b.body, planLine(example)); lines += 1 }
  }
  assert.ok(lines >= 2, 'it prints the plan before and after the test')
  assert.deepEqual(quizProblems(example), [])
  assert.equal(example.stages[0].done.said !== '', true)
})

t('its table of operations is the one the command takes, field by field', () => {
  const rows = Object.fromEntries([...texts.operations.matchAll(/^\| `([a-z]+)` \| ((?:`[a-zA-Z?]+` ?)+)\|/gm)].map((m) => [m[1], [...m[2].matchAll(/`([a-zA-Z]+)\??`/g)].map((x) => x[1])]))
  assert.deepEqual(rows, FIELDS)
})

t('every command and reference the texts name exists, and every slice of the tree they name answers', () => {
  const scripts = JSON.parse(read(join(here, '..', 'package.json'))).scripts
  const all = Object.values(texts).join('\n').replace(/\s*\n\s*/g, ' ')
  for (const [, name] of all.matchAll(/`references\/([a-z-]+\.md)`/g)) assert.ok(existsSync(join(skill, 'references', name)), `references/${name} is named and is not there`)
  const named = new Set([...all.matchAll(/npm run (?:-s )?([a-z][a-z0-9:-]*)/g)].map((m) => m[1]))
  for (const name of named) assert.ok(scripts[name], `npm run ${name} is not in package.json`)
  for (const name of ['quiz:tree', 'quiz:edit', 'quiz:version', 'check:product']) assert.ok(named.has(name), `the texts do not name npm run ${name}`)
  const version = read(join(here, 'quiz-version.mjs'))
  for (const [, word] of all.matchAll(/quiz:version -- ([a-z]+)/g)) assert.ok(version.includes(`cmd === '${word}'`), `quiz:version has no «${word}»`)

  const dir = mkdtempSync(join(tmpdir(), 'quiz-skill-'))
  try {
    mkdirSync(join(dir, 'scripts'))
    mkdirSync(join(dir, 'development-docs', 'product'), { recursive: true })
    for (const f of readdirSync(here).filter((x) => /^quiz-(plan|text|tree)\.mjs$/.test(x))) copyFileSync(join(here, f), join(dir, 'scripts', f))
    writeFileSync(join(dir, 'development-docs', 'product', 'quiz.json'), JSON.stringify({ ...example, references: { products: [] } }))
    const asked = new Set([...all.matchAll(/`(?:npm run quiz:tree )?-- ([a-z]+(?: (?:<[^>]+>|\d+(?:\.\d+)*))?)`/g)].map((m) => m[1].replace('<N+1>', '2').replace('<N>', '1').replace('<n>', '1.1')))
    assert.ok(asked.size >= 7, `only ${[...asked].join(', ')} are named`)
    for (const line of asked) {
      const r = spawnSync('node', [join(dir, 'scripts', 'quiz-tree.mjs'), ...line.split(' ')], { encoding: 'utf8' })
      assert.equal(r.status, 0, `quiz:tree -- ${line}: ${r.stdout}${r.stderr}`)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

console.log(process.exitCode ? `===QUIZ_SKILL_TEST_FAILED=== ${passed} passed` : `===QUIZ_SKILL_TEST_OK=== ${passed} passed`)
