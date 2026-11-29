// Samples of the product's growth by versions (core step 871, quiz-plan.mjs): exit code 1 on any miss. In the prebuild of the core and of
// both element templates — each rule stands next to the quiz that breaks it.
import assert from 'node:assert/strict'
import { currentVersion, entries, isPlanned, planGaps, planNotes, planProblems, versionCounts, versionTree, without } from './quiz-plan.mjs'

let passed = 0
const t = (name, fn) => { try { fn(); passed += 1; console.log(`  ✓ ${name}`) } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1 } }

const proof = (id, about = [], more = {}) => ({ id, text: 'a buyer finds it', about, ...more })
const stage = (n, more = {}) => ({ n, name: `V${n}`, works: 'w', ready: 'r', items: [], status: 'draft', proofs: [proof(`P-0${n}`)], ...more })
/** A shop: search and cards first (free), a purchase in version 2, reviews in version 3. */
const shop = () => ({
  stages: [stage(1), stage(2), stage(3)],
  tree: [
    { n: '1', title: 'Catalogue', a: 'cards', mark: 'answered', v: 1, key: 'cata', children: [
      { n: '1.1', title: 'Search by words', a: 'words', mark: 'agent' },
      { n: '1.2', title: 'Reviews', a: 'stars', mark: 'agent', v: 3, needs: ['paid'] },
    ] },
    { n: '2', title: 'Delivery', a: 'installed by the core', mark: 'answered', key: 'dlvr', grows: [{ v: 1, a: 'a link by hand' }, { v: 2 }], needs: ['paid'], children: [
      { n: '2.1', title: 'Install twice', a: 'free', mark: 'agent' },
    ] },
    { n: '3', title: 'Money', a: 'a card', mark: 'answered', v: 2, key: 'paid', needs: ['cata'], children: [
      { n: '3.1', title: 'Refunds', a: 'by law', mark: 'answered', v: 3 },
    ] },
  ],
})
const find = (q, n) => entries(q).find((e) => e.node.n === n).node
const spoiled = (change) => { const q = shop(); change(q); return planProblems(q).join('\n') }
const titles = (nodes) => nodes.flatMap((x) => [x.title, ...titles(x.children)])

t('one tree gives the tree of every version: what lives there, as it is there, and how it changed', () => {
  const q = shop()
  assert.deepEqual(planProblems(q), [])
  assert.deepEqual(planGaps(q), [])
  const v1 = versionTree(q, 1)
  assert.deepEqual(titles(v1), ['Catalogue', 'Search by words', 'Delivery'])
  assert.deepEqual([v1[1].text, v1[1].whole, v1[1].change], ['a link by hand', false, 'new'])
  const v2 = versionTree(q, 2)
  assert.deepEqual(titles(v2), ['Catalogue', 'Search by words', 'Delivery', 'Install twice', 'Money'])
  assert.deepEqual([v2[1].text, v2[1].before, v2[1].change, v2[1].whole, v2[1].path], ['installed by the core', 'a link by hand', 'grown', true, [1, 2]])
  assert.equal(v2[0].change, 'same')
  assert.equal(titles(versionTree(q, 3)).length, 7)
  assert.equal(titles(versionTree(q, null)).length, 7)
})

t('a branch with no version of its own comes when its parent becomes whole, not when it starts simpler', () => {
  const by = new Map(entries(shop()).map((e) => [e.node.n, e.first]))
  assert.equal(by.get('1.1'), 1)
  assert.equal(by.get('2.1'), 2)
})

t('the counts of every version, and what a version does without', () => {
  const { versions, total, unplanned } = versionCounts(shop())
  assert.deepEqual(versions, [
    { n: 1, added: 3, grown: 0, dropped: 0, alive: 3 },
    { n: 2, added: 2, grown: 1, dropped: 0, alive: 5 },
    { n: 3, added: 2, grown: 0, dropped: 0, alive: 7 },
  ])
  assert.deepEqual([total, unplanned], [7, 0])
  assert.deepEqual(without(shop(), 1), [{ n: '3', title: 'Money', from: 2 }])
  assert.deepEqual(without(shop(), 2), [])
})

t('one correction is in every later tree at once', () => {
  const q = shop()
  find(q, '1.1').a = 'words and prices'
  for (const v of [1, 2, 3]) assert.equal(versionTree(q, v)[0].children[0].text, 'words and prices')
})

t('a branch a test refuted stays in the earlier trees and takes its part with it', () => {
  const q = shop()
  find(q, '2').gone = 3
  assert.deepEqual(planProblems(q), [])
  assert.ok(titles(versionTree(q, 2)).includes('Install twice'))
  assert.deepEqual(titles(versionTree(q, 3)), ['Catalogue', 'Search by words', 'Reviews', 'Money', 'Refunds'])
  assert.deepEqual(versionCounts(q).versions[2], { n: 3, added: 2, grown: 0, dropped: 2, alive: 5 })
  assert.deepEqual(without(q, 1), [{ n: '3', title: 'Money', from: 2 }])
})

t('a branch never lives without its parent, and a module that is not in the final tree is not «not yet»', () => {
  const early = shop()
  find(early, '3.1').v = 1
  assert.equal(versionCounts(early).versions[0].alive, 3)
  const q = shop()
  find(q, '3').gone = 3
  assert.deepEqual(without(q, 1), [])
})

t('NEGATIVE — a branch never appears before what it needs', () => {
  assert.match(spoiled((q) => { find(q, '1.2').v = 1 }), /tree 1\.2 — in version 1 it needs 3 «Money», which appears only in version 2: move one of them, or let 1\.2 start simpler/)
  // the simpler form needs less: that is why it may come first
  assert.equal(spoiled((q) => { const x = find(q, '1.2'); delete x.v; x.grows = [{ v: 1, a: 'a smile' }, { v: 3 }] }), '')
  assert.match(spoiled((q) => { const x = find(q, '1.2'); delete x.v; x.grows = [{ v: 1, a: 'a smile', needs: ['paid'] }, { v: 3 }] }), /in version 1 it needs 3 «Money»/)
  assert.match(spoiled((q) => { delete find(q, '3').v; delete find(q, '3.1').v }), /needs 3 «Money», which has no version/)
})

t('NEGATIVE — a branch never needs one that is gone while it lives', () => {
  assert.match(spoiled((q) => { find(q, '3').gone = 3; find(q, '3.1').v = undefined }), /tree 1\.2 — it needs 3 «Money», which is gone from version 3|tree 2 — it needs 3 «Money», which is gone from version 3: name what replaces it/)
  assert.equal(spoiled((q) => { find(q, '3').gone = 3; delete find(q, '3.1').v; find(q, '1.2').needs = []; find(q, '2').gone = 3 }), '')
  // a part leaves with its whole: 2.1 lives until version 3, «Reviews» of version 3 cannot stand on it
  assert.match(spoiled((q) => { find(q, '2').gone = 3; find(q, '2.1').key = 'twce'; find(q, '1.2').needs = ['twce'] }), /tree 1\.2 — it needs 2\.1 «Install twice», which is gone from version 3/)
})

t('NEGATIVE — a part never precedes its whole', () => {
  assert.match(spoiled((q) => { find(q, '3.1').v = 1 }), /tree 3\.1 — appears in version 1, before its parent 3 \(version 2\)/)
})

t('NEGATIVE — needs run in a circle inside one version; across versions an early form may carry a later whole', () => {
  assert.match(spoiled((q) => { find(q, '1').needs = ['dlvr']; find(q, '2').grows[0].needs = ['cata'] }), /needs run in a circle in version 1: 1 → 2 → 1|needs run in a circle in version 1: 2 → 1 → 2/)
  // Money (v2) needs the catalogue; the delivery of version 2 needs money; the catalogue needs nothing back: no circle.
  assert.equal(spoiled((q) => { find(q, '3').needs = ['cata', 'dlvr'] }).includes('circle'), true)
  assert.equal(spoiled((q) => { find(q, '2').needs = []; find(q, '3').needs = ['cata', 'dlvr'] }), '')
})

t('NEGATIVE — the keys: one per branch, real, never the branch itself, its parent or its part', () => {
  assert.match(spoiled((q) => { find(q, '2').key = 'cata' }), /the key cata is used twice/)
  assert.match(spoiled((q) => { find(q, '1.1').key = 'Too Long' }), /its key «Too Long» is four small letters or digits/)
  assert.match(spoiled((q) => { find(q, '1.2').needs = ['zzzz'] }), /needs «zzzz», which is no branch of the tree/)
  assert.match(spoiled((q) => { find(q, '3').needs = ['paid'] }), /tree 3 — needs itself/)
  assert.match(spoiled((q) => { find(q, '1.1').needs = ['cata'] }), /tree 1\.1 — needs 1, its own parent: the tree says that already/)
})

t('NEGATIVE — the form of versions, growth and leaving', () => {
  assert.match(spoiled((q) => { find(q, '3').v = 9 }), /tree 3 — v 9 is not a version of the product \(versions: 1, 2, 3\)/)
  assert.match(spoiled((q) => { find(q, '2').v = 1 }), /«v» and «grows» at once/)
  assert.match(spoiled((q) => { find(q, '2').grows = [{ v: 2 }] }), /«grows» lists at least two versions/)
  assert.match(spoiled((q) => { find(q, '2').grows = [{ v: 2, a: 'x' }, { v: 1 }] }), /«grows» goes up: version 1 after version 2/)
  assert.match(spoiled((q) => { find(q, '2').grows = [{ v: 1 }, { v: 2 }] }), /version 1 of «grows» does not say what the branch is there/)
  assert.match(spoiled((q) => { find(q, '2').grows = [{ v: 1, a: 'x' }, { v: 2, a: 'y' }] }), /the last entry of «grows» has no «a»/)
  assert.match(spoiled((q) => { find(q, '3.1').gone = 3 }), /gone from version 3, but it appears only in version 3: a branch that never lived is removed/)
  assert.match(spoiled((q) => { find(q, '1.1').why = ['P-77'] }), /its plan was changed by P-77, which no version has/)
})

t('NEGATIVE — a version proves something, and its test has an answer before it is called working', () => {
  const set = (more) => (q) => { Object.assign(q.stages[0], more) }
  const ok = { result: 'confirmed', date: '2026-12-01', said: '«нашёл сразу»' }
  const done = { status: 'confirmed', confirmed: { date: 'd', said: '«да»' }, done: { date: 'd', said: '«работает»' } }
  assert.match(spoiled(set(done)), /version 1 — called working while P-01 has no result/)
  assert.equal(spoiled(set({ ...done, proofs: [proof('P-01', ['cata'], ok)] })), '')
  assert.match(spoiled(set({ proofs: [proof('P-01', [], { result: 'refuted', date: 'd', said: '«не нашёл»' })] })), /refuted, and nothing says what it changes/)
  assert.equal(spoiled(set({ proofs: [proof('P-01', [], { result: 'refuted', date: 'd', said: '«не нашёл»', effect: '1.1 меняется с версии 2' })] })), '')
  assert.match(spoiled(set({ proofs: [proof('P-01', [], { result: 'confirmed' })] })), /a result without its date and the person's words/)
  assert.match(spoiled(set({ proofs: [proof('P-01', [], { ...ok, result: 'maybe' })] })), /«confirmed» or «refuted», not «maybe»/)
  assert.match(spoiled(set({ status: 'confirmed', proofs: [] })), /version 1 — confirmed, but it proves nothing/)
  assert.match(spoiled((q) => { q.stages[2].proofs = [proof('P-03', [], ok)] }), /version 3, proof P-03 — has a result before version 1 is called working/)
  assert.match(spoiled((q) => { q.stages[1].proofs = [proof('P-01')] }), /version 2, proof P-01 — the number is used twice/)
  assert.match(spoiled((q) => { q.stages[1].proofs = [proof('P-02', ['zzzz'])] }), /is about «zzzz», which is no branch of the tree/)
  assert.match(spoiled((q) => { q.stages[2].status = 'confirmed'; find(q, '1.2').v = 2; delete find(q, '3.1').v }), /version 3 — confirmed, but it changes no branch/)
})

t('what is missing is a gap, never an error: the plan is made step by step', () => {
  const none = { tree: [{ n: '1', title: 'A', a: 'x', mark: 'answered' }], stages: [] }
  assert.deepEqual([planProblems(none), planGaps(none), isPlanned(none)], [[], ['the tree is not cut into versions yet'], false])
  const half = shop()
  delete find(half, '1').v
  delete find(half, '1.2').v
  half.stages.push(stage(4, { proofs: [] }))
  find(half, '1.2').needs = []
  find(half, '3').needs = []
  assert.deepEqual(planProblems(half), [])
  assert.deepEqual(planGaps(half), ['no version yet: 1', 'version 4 changes no branch', 'version 4 does not say what it must prove'])
})

t('older quizzes stay as they are: no tree, stages from 0, nothing to prove', () => {
  const old = { stages: [{ n: 0, name: 'Pages', done: { date: 'd', said: '«да»' }, status: 'confirmed' }, { n: 1, name: 'Sign-in', status: 'confirmed' }] }
  assert.deepEqual([planProblems(old), planGaps(old), planNotes(old), currentVersion(old)], [[], [], [], 1])
  assert.deepEqual([planProblems(null), planGaps({}), versionTree(undefined, 1)], [[], [], []])
})

t('advice on the cut: a first slice that is not small, a step with another slice inside, many branches made simpler', () => {
  const leaf = (n, v, more = {}) => ({ n, title: `Branch ${n}`, a: 'x', mark: 'agent', ...(v ? { v } : {}), ...more })
  const wide = (first) => ({ stages: [stage(1), stage(2)], tree: Array.from({ length: 40 }, (_, i) => leaf(String(i + 1), i < first ? 1 : 2)) })
  assert.match(planNotes(wide(12)).join(), /version 1 holds 12 of 40 branches/)
  assert.ok(!/version 1 holds/.test(planNotes(wide(8)).join()))
  assert.match(planNotes(wide(8)).join(), /version 2 changes 32 branches at once: is there a slice inside it that works by itself\?/)
  const simpler = wide(8)
  for (const x of simpler.tree.slice(0, 11)) { delete x.v; x.grows = [{ v: 1, a: 'less' }, { v: 2 }] }
  assert.match(planNotes(simpler).join(), /11 branches start simpler: cut wider — leave whole branches out/)
  assert.deepEqual(planNotes(shop()), [])
})

console.log(process.exitCode ? `===QUIZ_PLAN_TEST_FAILED=== ${passed} passed` : `===QUIZ_PLAN_TEST_OK=== ${passed} passed`)
