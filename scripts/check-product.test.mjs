// Samples of the product quiz's guard for the versions of the product (core step 871, scripts/check-product.mjs, rules 6 and 10): exit code 1
// on any miss. Runs the guard on throwaway folders (`--root`). In the prebuild; the guard itself is not (a broken quiz stops no deploy).
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const guard = join(dirname(fileURLToPath(import.meta.url)), 'check-product.mjs')
let passed = 0
const t = (name, fn) => { try { fn(); passed += 1; console.log(`  ✓ ${name}`) } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1 } }
/** Run the guard on a folder with this quiz and these development documents. */
function check(quiz, docs = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'check-product-'))
  try {
    const put = (rel, text) => { const f = join(dir, 'development-docs', rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text) }
    put('product/quiz.json', JSON.stringify(quiz))
    for (const [rel, text] of Object.entries(docs)) put(rel, text)
    const r = spawnSync('node', [guard, '--root', dir], { encoding: 'utf8' })
    return { code: r.status, out: r.stdout + r.stderr }
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
const stage = (n, more = {}) => ({ n, name: `V${n}`, works: 'w', ready: 'r', items: [], status: 'draft', proofs: [{ id: `P-0${n}`, text: 'it is found' }], ...more })
const branches = (count, more = () => ({})) => Array.from({ length: count }, (_, i) => ({ n: String(i + 1), title: `Branch ${i + 1}`, a: 'x', mark: 'answered', ...more(i) }))
const step = { 'steps-new/2-first.md': '# Step 2 — the first page\n\nStage: 1\n' }
const refused = (r, re) => { assert.equal(r.code, 1, r.out); assert.match(r.out, re) }
const fine = (r, re = /===PRODUCT_QUIZ_OK===/) => { assert.equal(r.code, 0, r.out); assert.match(r.out, re) }

t('older quizzes stay green: stages from 0, no tree, a step of the current stage', () => {
  fine(check({ stages: [{ n: 0, name: 'A', works: 'w', ready: 'r' }, { n: 1, name: 'B', works: 'w', ready: 'r' }] }, { 'steps-new/2-first.md': '# Step 2\n\nStage: 0\n' }))
})

t('versions are numbered in order, from 1 or (older quizzes) from 0', () => {
  fine(check({ stages: [stage(1), stage(2)] }))
  refused(check({ stages: [stage(2), stage(3)] }), /stage 2 — versions are numbered in order from 1 \(older quizzes from 0\): here 1 is expected/)
  refused(check({ stages: [stage(1), stage(3)] }), /here 2 is expected/)
  refused(check({ stages: [{ n: 0, name: 'A', works: 'w', ready: 'r' }, { n: 2, name: 'B', works: 'w', ready: 'r' }] }), /here 1 is expected/)
})

t('NEGATIVE — a big tree is not built before it is cut into versions', () => {
  refused(check({ stages: [stage(1)], tree: branches(10) }, step), /steps-new\/2-first\.md: a step is planned before the tree of 10 branches has its versions \(the tree is not cut into versions yet\)/)
  refused(check({ stages: [stage(1), stage(2, { proofs: [] })], tree: branches(10, (i) => ({ v: i < 2 ? 1 : 2 })) }, step), /version 2 does not say what it must prove/)
  refused(check({ stages: [stage(1)], tree: branches(10) }, { 'current-step.md': '# Now\n\n**Active step:** 2\n\nStage: 1\n' }), /current-step\.md: a step is planned before/)
})

t('a plan, a small tree, a tree with no step yet and a product that was being built already all go on', () => {
  fine(check({ stages: [stage(1), stage(2)], tree: branches(10, (i) => ({ v: i < 2 ? 1 : 2 })) }, step))
  fine(check({ stages: [stage(1)], tree: branches(9) }, step))
  fine(check({ stages: [stage(1)], tree: branches(10) }), /versions of the product — missing: the tree is not cut into versions yet/)
  const built = { ...stage(1, { proofs: [] }), status: 'confirmed', confirmed: { date: 'd', said: '«да»' }, done: { date: 'd', said: '«работает»' } }
  fine(check({ stages: [built, stage(2)], tree: branches(10) }, { 'steps-new/3-next.md': '# Step 3\n\nStage: 2\n' }), /versions of the product — missing/)
  fine(check({ stages: [stage(1)], tree: branches(10) }, { 'steps-done/1-old.md': '# Step 1\n\nStage: 1\n' }))
})

t('NEGATIVE — a plan that cannot work is refused; a first slice that is not small is only advice', () => {
  refused(check({ stages: [stage(1), stage(2)], tree: [{ n: '1', title: 'A', a: 'x', mark: 'answered', v: 1, needs: ['bbbb'] }, { n: '2', title: 'B', a: 'x', mark: 'answered', v: 2, key: 'bbbb' }] }), /tree 1 — in version 1 it needs 2 «B», which appears only in version 2/)
  fine(check({ stages: [stage(1), stage(2)], tree: branches(30, (i) => ({ v: i < 20 ? 1 : 2 })) }), /look again: version 1 holds 20 of 30 branches/)
})

console.log(process.exitCode ? `===CHECK_PRODUCT_TEST_FAILED=== ${passed} passed` : `===CHECK_PRODUCT_TEST_OK=== ${passed} passed`)
