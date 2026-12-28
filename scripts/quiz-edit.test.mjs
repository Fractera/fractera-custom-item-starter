// Samples of the quiz's two doors for an agent (core step 871-2): writing by operations (quiz-edit.mjs) and reading slices (quiz-text.mjs,
// `npm run quiz:tree -- …`). Exit code 1 on any miss. In the prebuild; the commands run in a throwaway folder, never in this one.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyOps, planLine, quizProblems } from './quiz-edit.mjs'
import { entries, versionTree } from './quiz-plan.mjs'
import { branchText, headText, planText, sliceText, versionText } from './quiz-text.mjs'

let passed = 0
const t = (name, fn) => { try { fn(); passed += 1; console.log(`  ✓ ${name}`) } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1 } }
const today = '2026-12-01'
const apply = (quiz, ...ops) => applyOps(quiz, ops, { today })
const good = (quiz, ...ops) => { const r = apply(quiz, ...ops); assert.ok(r.ok, r.refused?.join('; ')); return r.quiz }
const refused = (quiz, ...ops) => { const before = JSON.stringify(quiz); const r = apply(quiz, ...ops); assert.equal(r.ok, false, 'it was taken'); assert.equal(JSON.stringify(quiz), before, 'the source was touched'); return r.refused.join('\n') }
const at = (quiz, n) => entries(quiz).find((e) => e.node.n === n)
const titles = (nodes) => nodes.flatMap((x) => [x.title, ...titles(x.children)])

/** A shop made by operations only: a free catalogue first, money in version 2, reviews in version 3. */
const shop = () => good({},
  { op: 'add', to: '0', title: 'Catalogue', a: 'cards', mark: 'answered', as: 'cat' },
  { op: 'add', to: '@cat', title: 'Search', q: 'By what?', a: 'by words', as: 'search' },
  { op: 'add', to: '@cat', title: 'Reviews', q: 'Who may write?', a: 'buyers', as: 'rev' },
  { op: 'add', to: '0', title: 'Money', a: 'a card', mark: 'answered', as: 'money' },
  { op: 'add', to: '@money', title: 'Refunds', a: 'by law', mark: 'answered', as: 'back' },
  { op: 'version', n: 1, name: 'Free catalogue', works: 'a buyer finds and takes a free thing', ready: 'he took one' },
  { op: 'version', n: 2, name: 'Money', works: 'a buyer pays', ready: 'the order is paid' },
  { op: 'version', n: 3, name: 'Voices', works: 'buyers write', ready: 'a review is seen' },
  { op: 'set', n: '@cat', v: 1 }, { op: 'set', n: ['@money'], v: 2 }, { op: 'set', n: ['@rev', '@back'], v: 3 },
  { op: 'need', n: '@rev', on: ['@money'] }, { op: 'need', n: '@money', on: ['@search'] },
  { op: 'proof', v: 1, text: 'People find a thing by their own words', about: ['@search'] },
  { op: 'proof', v: 2, text: 'People pay', about: ['@money'] },
  { op: 'proof', v: 3, text: 'Reviews help to choose' })
/** The same shop after version 1 was tried: its proof is refuted, version 1 works. */
const tried = () => good(shop(),
  { op: 'confirm', v: 1, said: '«да, начинаем»' },
  { op: 'result', id: 'P-01', result: 'refuted', said: '«ищут по картинке, а не словами»', effect: 'the search changes from version 2' },
  { op: 'done', v: 1, said: '«работает»' })

t('a whole plan is made by operations: numbers by place, keys only where an edge needs one, proofs numbered', () => {
  const q = shop()
  assert.deepEqual(quizProblems(q), [])
  assert.deepEqual(entries(q).map((e) => `${e.node.n} v${e.first}`), ['1 v1', '1.1 v1', '1.2 v3', '2 v2', '2.1 v3'])
  assert.deepEqual(entries(q).map((e) => (e.node.key ? 1 : 0)), [0, 1, 0, 1, 0])
  assert.deepEqual(q.stages.map((s) => s.proofs[0].id), ['P-01', 'P-02', 'P-03'])
  assert.equal(planLine(q), '5 branches · v1 2 · v2 +1 · v3 +2 = 5')
})

t('the numbers of a batch are those before it: a removal shifts nothing inside the batch, and edges follow their branches', () => {
  const q = good(shop(), { op: 'add', to: '0', title: 'Help', a: 'a chat', mark: 'answered', v: 1, as: 'help' }, { op: 'unneed', n: '2', on: ['1.1'] }, { op: 'unproof', id: 'P-01' }, { op: 'proof', v: 1, text: 'People ask', about: ['@help'] }, { op: 'remove', n: '1.1' }, { op: 'set', n: '1.2', a: 'anyone' })
  assert.deepEqual(entries(q).map((e) => `${e.node.n} ${e.node.title}`), ['1 Catalogue', '1.1 Reviews', '2 Money', '2.1 Refunds', '3 Help'])
  assert.equal(at(q, '1.1').node.a, 'anyone')
  assert.equal(at(q, '1.1').node.needs[0], at(q, '2').node.key)
  assert.equal(q.stages[0].proofs[0].id, 'P-04')
  assert.match(refused(shop(), { op: 'move', n: '1.2', to: '2' }), /needs 2, its own parent/)
  const moved = good(shop(), { op: 'unneed', n: '1.2', on: ['2'] }, { op: 'move', n: '1.2', to: '2' })
  assert.deepEqual(entries(moved).map((e) => `${e.node.n} ${e.node.title}`), ['1 Catalogue', '1.1 Search', '2 Money', '2.1 Refunds', '2.2 Reviews'])
})

t('ALL OR NOTHING — one wrong operation, or a quiz that would become wrong, changes nothing', () => {
  assert.match(refused(shop(), { op: 'set', n: '1.1', a: 'new' }, { op: 'set', n: '9.9', a: 'x' }), /operation 2 \(set\) — no branch «9\.9»/)
  assert.match(refused(shop(), { op: 'sett', n: '1' }), /«op» is one of add · set/)
  assert.match(refused(shop(), { op: 'set', n: '1', version: 2 }), /set has no field «version» \(it has n, title, q, a, mark, v, grows, why\)/)
  assert.match(refused(shop(), { op: 'set', n: '2', v: 3 }, { op: 'set', n: '1.2', v: 2 }), /tree 1\.2 — in version 2 it needs 2 «Money», which appears only in version 3/)
  assert.match(refused(shop(), { op: 'remove', n: '1.1' }), /which is no branch of the tree/)
  assert.match(refused(shop(), { op: 'add', to: '@nobody', title: 'X' }), /no branch is called @nobody/)
  assert.match(refused(shop(), { op: 'remove', n: '2.1' }, { op: 'set', n: '2.1', a: 'x' }), /branch 2\.1 is removed earlier in this batch/)
  assert.match(refused(shop(), { op: 'move', n: '1', to: '1.1' }), /cannot move into itself/)
  assert.match(refused(shop(), { op: 'add', to: '2', title: 'Price of delivery', a: 'free' }), /money, ownership, publication and secrets are asked of the person/)
  assert.match(applyOps({}, []).refused[0], /a list of operations is expected/)
})

t('a test changes the LATER trees, and the tried one stays as it was', () => {
  const q = tried()
  const after = good(q, { op: 'change', n: '1.1', from: 2, a: 'by a picture', why: 'P-01' })
  assert.deepEqual(quizProblems(after), [])
  assert.equal(versionTree(after, 1)[0].children[0].text, 'by words')
  for (const v of [2, 3]) assert.equal(versionTree(after, v)[0].children[0].text, 'by a picture')
  assert.deepEqual(at(after, '1.1').node.why, ['P-01'])
  const dropped = good(q, { op: 'unneed', n: '2', on: ['1.1'] }, { op: 'drop', n: '1.1', from: 2, why: 'P-01' })
  assert.ok(titles(versionTree(dropped, 1)).includes('Search'))
  assert.ok(!titles(versionTree(dropped, 2)).includes('Search'))
  // a branch that has not appeared yet just gets its new answer: there is nothing to remember
  const unborn = at(good(q, { op: 'change', n: '1.2', from: 2, a: 'anyone' }), '1.2')
  assert.deepEqual([unborn.first, unborn.node.grows, unborn.node.a], [3, undefined, 'anyone'])
  // a branch that never lived is simply removed
  assert.deepEqual(entries(good(q, { op: 'drop', n: '2.1', from: 2 })).map((e) => e.node.title), ['Catalogue', 'Search', 'Reviews', 'Money'])
})

t('the parts keep their version when their whole changes later', () => {
  const q = good(tried(), { op: 'change', n: '1', from: 3, a: 'cards and a map' })
  assert.deepEqual(entries(q).map((e) => `${e.node.n} v${e.first}`), ['1 v1', '1.1 v1', '1.2 v3', '2 v2', '2.1 v3'])
  assert.equal(versionTree(q, 2)[0].text, 'cards')
  assert.equal(versionTree(q, 3)[0].text, 'cards and a map')
})

t('NEGATIVE — a proven version is history', () => {
  assert.match(refused(tried(), { op: 'set', n: '1.1', a: 'by a picture' }), /version 1 works, its tree is history, and this would change 1\.1 «Search»: use «change» or «drop» from version 2/)
  assert.match(refused(tried(), { op: 'add', to: '1', title: 'Tags', a: 'x' }), /its tree is history, and this would change 1\.3 «Tags»/)
  assert.match(refused(tried(), { op: 'change', n: '1.1', from: 1, a: 'x' }), /version 1 works already: it is history/)
  assert.match(refused(tried(), { op: 'drop', n: '1.1', from: 2 }), /needs 1\.1 «Search», which is gone from version 2: name what replaces it/)
  assert.match(refused(tried(), { op: 'proof', v: 1, text: 'late' }), /version 1 works already/)
  assert.match(refused(tried(), { op: 'version', n: 1, name: 'x' }), /version 1 works already/)
  good(tried(), { op: 'set', n: '1.1', title: 'The search' }) // a better title is no change of history
})

t('NEGATIVE — «done» closes the version at once: the same batch changes the later trees, never the tree it just called working', () => {
  const end = [{ op: 'confirm', v: 1, said: '«да»' }, { op: 'result', id: 'P-01', result: 'refuted', said: '«не ищут»', effect: 'a picture' }, { op: 'done', v: 1, said: '«работает»', openObligations: ['search.words'] }]
  assert.match(refused(shop(), ...end, { op: 'set', n: '1.1', a: 'by a picture' }), /version 1 works, its tree is history, and this would change 1\.1 «Search»/)
  const q = good(shop(), ...end, { op: 'change', n: '1.1', from: 2, a: 'by a picture', why: 'P-01' })
  assert.deepEqual([versionTree(q, 1)[0].children[0].text, versionTree(q, 2)[0].children[0].text], ['by words', 'by a picture'])
  assert.deepEqual(q.stages[0].done, { date: today, said: '«работает»', openObligations: ['search.words'] })
  // before «done» the version being tried is corrected freely
  good(shop(), end[0], end[1], { op: 'set', n: '1.1', a: 'by a picture' })
})

t('a product that was being built joins: its built branches get the versions that brought them, in one batch — and are history from then on', () => {
  const done = { date: '2026-10-01', said: '«работает»' }
  const old = { tree: shop().tree.map((x) => structuredClone(x)), stages: [0, 1].map((n) => ({ n, name: `s${n}`, works: 'x', ready: 'x', status: 'confirmed', confirmed: done, ...(n ? {} : { done }) })) }
  for (const e of entries(old)) { delete e.node.v; delete e.node.needs }
  const q = good(old, { op: 'set', n: '1', v: 0 }, { op: 'set', n: ['1.2', '2'], v: 1 }, { op: 'proof', v: 1, text: 'People pay', about: ['2'] })
  assert.deepEqual(entries(q).map((e) => `${e.node.n} v${e.first}`), ['1 v0', '1.1 v0', '1.2 v1', '2 v1', '2.1 v1'])
  assert.match(refused(q, { op: 'set', n: '1.1', a: 'by a picture' }), /version 0 works, its tree is history/)
})

t('NEGATIVE — only the person\'s words confirm, finish and answer; in their order', () => {
  assert.match(refused(shop(), { op: 'confirm', v: 1 }), /only the person says this/)
  assert.match(refused(shop(), { op: 'done', v: 1, said: '«работает»' }), /version 1 was never confirmed/)
  assert.match(refused(shop(), { op: 'confirm', v: 1, said: '«да»' }, { op: 'done', v: 1, said: '«работает»' }), /called working while P-01 has no result/)
  assert.match(refused(shop(), { op: 'result', id: 'P-01', result: 'refuted', said: '«нет»' }), /«effect» says what a refuted proof changes/)
  assert.match(refused(shop(), { op: 'result', id: 'P-02', result: 'confirmed', said: '«да»' }), /has a result before version 1 is called working/)
  assert.match(refused(shop(), { op: 'done', v: 2, said: '«работает»' }), /version 1 is being built: it works first/)
  assert.match(refused(tried(), { op: 'unproof', id: 'P-01' }), /it is history/)
  const q = good(shop(), { op: 'confirm', v: 1, said: '«да»' }, { op: 'version', n: 1, works: 'changed' })
  assert.deepEqual([q.stages[0].status, q.stages[0].confirmed], ['draft', undefined])
})

t('a version between two, and an empty one out: branches, proofs and references move with their versions', () => {
  const src = { ...tried(), references: { scenarios: [{ id: 'O-01', stage: 3 }, { id: 'O-02', stage: null }] } }
  const q = good(src, { op: 'insert', before: 3, name: 'A gift', works: 'x', ready: 'y' })
  assert.deepEqual(q.stages.map((s) => `${s.n} ${s.name}`), ['1 Free catalogue', '2 Money', '3 A gift', '4 Voices'])
  assert.deepEqual([at(q, '1.2').first, at(q, '2.1').first, q.references.scenarios[0].stage, q.references.scenarios[1].stage], [4, 4, 4, null])
  const rich = good(good(src, { op: 'set', n: '2.1', grows: [{ v: 2, a: 'by hand' }, { v: 3 }] }, { op: 'unneed', n: '2', on: ['1.1'] }, { op: 'drop', n: '1.1', from: 3 }), { op: 'insert', before: 3, name: 'A gift', works: 'x', ready: 'y' })
  assert.deepEqual([at(rich, '2.1').forms.map((f) => f.v), at(rich, '1.1').gone], [[2, 4], 4])
  const back = good(q, { op: 'cut', n: 3 })
  assert.deepEqual(back.stages.map((s) => `${s.n} ${s.name}`), ['1 Free catalogue', '2 Money', '3 Voices'])
  assert.deepEqual([at(back, '1.2').first, back.references.scenarios[0].stage], [3, 3])
  assert.match(refused(q, { op: 'cut', n: 4 }), /version 4 still changes 1\.2, 2\.1/)
  assert.match(refused(src, { op: 'insert', before: 2, name: 'x', works: 'x', ready: 'x' }), /version 2 is being built: a new one goes after it/)
  assert.match(refused(src, { op: 'insert', before: 1, name: 'x', works: 'x', ready: 'x' }), /version 1 works already/)
  assert.match(refused(src, { op: 'version', n: 7, name: 'x', works: 'x', ready: 'x' }), /the next version is 4, not 7/)
})

t('a branch may start simpler, with fewer needs; the needs of a form are named by its version', () => {
  const q = good(shop(), { op: 'set', n: '1.2', grows: [{ v: 1, a: 'a smile' }, { v: 3 }] })
  assert.deepEqual([at(q, '1.2').forms.map((f) => f.needs.length)], [[0, 1]])
  const n = good(q, { op: 'need', n: '1.2', on: ['1.1'], at: 1 })
  assert.deepEqual(at(n, '1.2').forms.map((f) => f.needs.length), [1, 1])
  assert.match(refused(q, { op: 'need', n: '1.2', on: ['1.1'], at: 2 }), /has no simpler form at version 2/)
  assert.match(refused(q, { op: 'set', n: '1.1', v: 1, grows: [{ v: 1, a: 'x' }, { v: 2 }] }), /«v» and «grows» at once/)
})

t('the rest of quiz.json: questions, decisions with the person\'s words, the vision, the dials', () => {
  const q = good(shop(), { op: 'put', part: 'openQuestions', value: { text: 'Who pays for delivery?', about: [] } }, { op: 'put', part: 'decisions', value: { said: '«сначала бесплатно»', gist: 'free first' } }, { op: 'vision', text: 'A shop' }, { op: 'quiz', depth: 4, language: 'ru' })
  assert.deepEqual([q.openQuestions[0].id, q.decisions[0].date, q.vision.status, q.depth], ['Q-01', today, 'draft', 4])
  assert.deepEqual(good(q, { op: 'take', part: 'openQuestions', id: 'Q-01' }).openQuestions, [])
  assert.match(refused(q, { op: 'put', part: 'decisions', value: { gist: 'x' } }), /only the person says this/)
  assert.match(refused(q, { op: 'put', part: 'tree', value: {} }), /«part» is one of actors · openQuestions · notNow · decisions · products/)
  assert.match(refused(q, { op: 'take', part: 'decisions', id: 'x' }), /a decision is the person's word: it stays/)
  assert.match(refused(q, { op: 'quiz', depth: 9 }), /depth is a whole number 1–5/)
  assert.deepEqual(good(q, { op: 'quiz', modules: ['classes', 'booking'] }).modules, ['classes', 'booking'])
  assert.match(refused(q, { op: 'quiz', modules: ['../secrets'] }), /«modules» lists the files of modules\//)
  assert.equal(good(q, { op: 'version', n: 1, nature: 'different' }).stages[0].nature, 'different')
})

t('the references of a product like an existing one are written by the same operations, each list with its own numbers', () => {
  const q = good(shop(), { op: 'put', part: 'products', value: { name: 'A shop', rules: 'allowed', source: 'knowledge' } }, { op: 'put', part: 'areas', value: { name: 'The list' } },
    { op: 'put', part: 'scenarios', value: { area: 'AR-01', name: 'Find a thing', seenIn: ['REF-1'] } }, { op: 'put', part: 'unknowns', value: { text: 'The order of the list', decision: 'ours' } })
  assert.deepEqual(Object.values(q.references).map((x) => x[0].id), ['REF-1', 'AR-01', 'O-01', 'U-01'])
  const set = good(q, { op: 'put', part: 'scenarios', value: { id: 'O-01', stage: 2 } })
  assert.deepEqual([set.references.scenarios.length, set.references.scenarios[0].name, set.references.scenarios[0].stage], [1, 'Find a thing', 2])
  assert.deepEqual(good(set, { op: 'take', part: 'scenarios', id: 'O-01' }).references.scenarios, [])
  assert.match(refused(set, { op: 'take', part: 'products', id: 'REF-9' }), /no REF-9 in products/)
  assert.equal(good(set, { op: 'put', part: 'products', value: { name: 'B', rules: 'unknown', source: 'knowledge' } }).references.products[1].id, 'REF-2')
  assert.equal(shop().references, undefined)
})

t('a quiz that was wrong before may still be edited; the old errors are counted, not blamed on the batch', () => {
  const q = shop()
  q.tree[0].title = 'A title of far too many words'
  const r = apply(q, { op: 'set', n: '1.1', q: 'How?' })
  assert.deepEqual([r.ok, r.wrong.length], [true, 1])
})

t('a slice holds the new branches with their answers, what they stand on by title, and what the tests showed — and nothing else', () => {
  const q = good(tried(), { op: 'change', n: '1.1', from: 2, a: 'by a picture', why: 'P-01' })
  const text = sliceText(q, 2, 'en', [{ id: 'S-01', title: 'Pay', acceptance: 'the order is paid' }])
  assert.match(text, /^v2 «Money» — being built \(draft\) · 3 of 5 branches \(\+1 ↑1\)$/m)
  assert.match(text, /^  ↑ 1 Catalogue › 1\.1 Search — by a picture$/m)
  assert.match(text, /^    was: by words$/m)
  assert.match(text, /^  \+ 2 Money — a card$/m)
  assert.match(text, /^    needs: 1\.1 Search$/m)
  assert.match(text, /^  v1 ✕ P-01 People find a thing by their own words \(1\.1\) — «ищут по картинке, а не словами» → the search changes from version 2$/m)
  assert.ok(!/Reviews|Refunds|S-01/.test(text), text)
  assert.match(sliceText({ ...q, stages: q.stages.map((s) => (s.n === 2 ? { ...s, items: ['S-01'] } : s)) }, 2, 'en', [{ id: 'S-01', title: 'Pay', acceptance: 'the order is paid' }]), /^  S-01 Pay — the order is paid$/m)
  assert.match(sliceText(q, 3, 'ru'), /^Стоит на готовом: 2 Money$/m)
  assert.equal(sliceText(q, 9), null)
})

t('the tree of a version, the plan, one branch and the head — in the person\'s language', () => {
  const q = tried()
  assert.equal(versionText(q, 1, 'ru').split('\n').slice(0, 3).join('|'), 'v1 «Free catalogue» — работает 2026-12-01 · веток 2 из 5|+ ✓ 1 Catalogue|  + ◇ 1.1 Search')
  assert.match(versionText(q, 1, 'ru'), /^Пока без: 2 Money \(v2\)$/m)
  assert.match(planText(q, 'ru'), /^v2 «Money» — строится \(черновик\) · веток 3 из 5 \(\+1\)$/m)
  assert.match(planText({ tree: [{ n: '1', title: 'A', mark: 'open' }] }, 'en'), /No versions yet[\s\S]*Missing:\n {2}· the tree is not cut into versions yet/)
  assert.match(branchText(q, '1.1', 'en'), /^Needed by: 2 Money \(v2\)$/m)
  assert.match(branchText(q, '1.1', 'en'), /v1 ✕ P-01/)
  assert.equal(branchText(q, '8'), null)
  const head = JSON.parse(headText(q))
  assert.deepEqual([head.tree, head.versions[0]], [undefined, '1 «Free catalogue» works'])
})

t('the commands in a real folder: an operation list from stdin or a file; a refusal leaves the same bytes and exit code 1', () => {
  const here = dirname(fileURLToPath(import.meta.url))
  const dir = mkdtempSync(join(tmpdir(), 'quiz-edit-'))
  try {
    mkdirSync(join(dir, 'scripts'))
    for (const f of readdirSync(here).filter((x) => /^quiz-(plan|text|tree|edit)\.mjs$/.test(x))) copyFileSync(join(here, f), join(dir, 'scripts', f))
    mkdirSync(join(dir, 'lib'), { recursive: true }) // 1034: the script lives by the person's clock
    for (const f of ['clock.mjs', 'clock-here.mjs', 'live-env.mjs']) copyFileSync(join(here, '..', 'lib', f), join(dir, 'lib', f))
    const file = join(dir, 'development-docs', 'product', 'quiz.json')
    const run = (script, args, input) => { const r = spawnSync('node', [join(dir, 'scripts', script), ...args], { encoding: 'utf8', input: input ?? '' }); return { code: r.status, out: r.stdout + r.stderr } }
    const first = run('quiz-edit.mjs', [], JSON.stringify([{ op: 'quiz', language: 'ru' }, { op: 'add', to: '0', title: 'Каталог', a: 'карточки', mark: 'answered' }]))
    assert.deepEqual([first.code, /===QUIZ_EDIT_OK=== 2 operation\(s\) · 1 branches, no versions yet/.test(first.out)], [0, true], first.out)
    const bytes = readFileSync(file, 'utf8')
    const ops = join(dir, 'ops.json')
    writeFileSync(ops, JSON.stringify([{ op: 'set', n: '1', a: 'другое' }, { op: 'set', n: '1', v: 4 }]))
    const bad = run('quiz-edit.mjs', [ops])
    assert.deepEqual([bad.code, /===QUIZ_EDIT_REFUSED=== nothing is changed\n {2}✗ tree 1 — v 4 is not a version of the product/.test(bad.out)], [1, true], bad.out)
    assert.equal(readFileSync(file, 'utf8'), bytes)
    assert.match(run('quiz-edit.mjs', [], 'not json').out, /the operations are not JSON/)
    assert.equal(readFileSync(file, 'utf8'), bytes)
    assert.match(run('quiz-tree.mjs', []).out, /✓ 1 Каталог\nглубина 3/)
    assert.match(run('quiz-tree.mjs', ['show', '1']).out, /✓ 1 Каталог · без версии/)
    assert.equal(run('quiz-tree.mjs', ['references']).code, 1)
    run('quiz-edit.mjs', [], JSON.stringify([{ op: 'put', part: 'areas', value: { name: 'Список' } }]))
    assert.equal(JSON.parse(run('quiz-tree.mjs', ['references']).out).areas[0].id, 'AR-01')
    assert.deepEqual([run('quiz-tree.mjs', ['slice', '7']).code, run('quiz-tree.mjs', ['nonsense']).code, run('quiz-tree.mjs', ['plan']).code], [1, 1, 0])
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

console.log(process.exitCode ? `===QUIZ_EDIT_TEST_FAILED=== ${passed} passed` : `===QUIZ_EDIT_TEST_OK=== ${passed} passed`)
