// WHAT AN AGENT READS OF THE QUIZ INSTEAD OF quiz.json (core step 871-2; Roma 2026-11-29: «Передавать такие огромные деревья в модель может
// стоить очень дорого»). Pure texts over `quiz-plan.mjs`; `npm run quiz:tree -- <what>` prints them in the quiz's own language:
//   plan        the versions: state, what each adds, what it proves
//   v <N>       the tree of version N, the new branches marked
//   slice <N>   everything needed to plan and build version N, and nothing else: its new and grown branches with their answers, the titles
//               of what they stand on, what it does without, its items, and what the tests of the earlier versions showed
//   show <n>    one branch: its question, its answer, how it grows, what it needs and who needs it
//   head        what quiz.json holds besides the tree and the references
//   references  the similar products: their areas, their scenarios, what cannot be seen from outside

import { aliveIn, byKey, changeIn, currentVersion, entries, formIn, planGaps, planNotes, planProblems, versionCounts, versionTree, versions, without } from './quiz-plan.mjs'

export const SIGN = { answered: '✓', agent: '◇', open: '○' }
const MARK = { new: '+', grown: '↑', same: ' ' }

const WORDS = {
  en: {
    of: (a, b) => `${a} of ${b} branches`, version: 'version', works: 'Works by itself', ready: 'Ready when', proves: 'Must prove', build: 'New and grown — build these',
    was: 'was', needs: 'needs', stands: 'Stands on (already there)', leaves: 'Leaves', lacks: 'Without for now', items: 'Items', shown: 'What the tests showed',
    changes: 'changes', done: 'works', current: 'being built', later: 'later', draft: 'draft', confirmed: 'confirmed', noVersion: 'no version', gone: 'gone from',
    neededBy: 'Needed by', proofs: 'Proofs', inside: 'Inside', question: 'Question', answer: 'Answer', none: 'No versions yet: the tree is not cut into slices.',
    gaps: 'Missing', notes: 'Look again', wrong: 'Wrong', legend: '+ new · ↑ grown · ✓ the person · ◇ you · ○ open', more: (n) => `… and ${n} more`,
  },
  ru: {
    of: (a, b) => `веток ${a} из ${b}`, version: 'версия', works: 'Работает само', ready: 'Готово, когда', proves: 'Должна доказать', build: 'Новое и выросшее — это и строить',
    was: 'было', needs: 'нужны', stands: 'Стоит на готовом', leaves: 'Уходят', lacks: 'Пока без', items: 'Пункты', shown: 'Что показали проверки',
    changes: 'меняет', done: 'работает', current: 'строится', later: 'позже', draft: 'черновик', confirmed: 'согласована', noVersion: 'без версии', gone: 'нет с',
    neededBy: 'Нужна для', proofs: 'Проверки', inside: 'Внутри', question: 'Вопрос', answer: 'Ответ', none: 'Версий пока нет: дерево не разрезано на срезы.',
    gaps: 'Не хватает', notes: 'Проверь ещё раз', wrong: 'Неверно', legend: '+ новая · ↑ выросла · ✓ человек · ◇ агент · ○ открыто', more: (n) => `… и ещё ${n}`,
  },
}
export const wordsOf = (lang) => WORDS[lang === 'ru' ? 'ru' : 'en']

/** A branch's way through the versions: «v1→v3», «v2 ✕v4», or nothing while it has none. */
export function pathOf(e) {
  if (!e.forms.length) return ''
  return `${e.forms.map((f) => `v${f.v}`).join('→')}${e.gone === null ? '' : ` ✕v${e.gone}`}`
}

const state = (quiz, s, w) => (s.done ? `${w.done}${s.done.date ? ` ${s.done.date}` : ''}` : s.n === currentVersion(quiz) ? `${w.current}${s.status === 'confirmed' ? '' : ` (${w.draft})`}` : w.later)
const growth = (c, first) => [first ? null : `+${c.added}`, c.grown ? `↑${c.grown}` : null, c.dropped ? `−${c.dropped}` : null].filter(Boolean).join(' ')
const resultSign = (p) => (p.result === 'confirmed' ? '✓' : p.result === 'refuted' ? '✕' : '○')

function proofLine(p, map) {
  const about = (p.about ?? []).map((k) => map.get(k)?.node.n).filter(Boolean)
  return `${resultSign(p)} ${p.id} ${p.text}${about.length ? ` (${about.join(', ')})` : ''}${p.said ? ` — ${p.said}` : ''}${p.effect ? ` → ${p.effect}` : ''}`
}

/** The versions, one line each, then what is wrong, missing or worth another look. */
export function planText(quiz, lang = 'en') {
  const w = wordsOf(lang)
  const list = versions(quiz)
  const { versions: counts, total } = versionCounts(quiz)
  const map = byKey(entries(quiz))
  const lines = list.flatMap((s, i) => [
    `v${s.n} «${s.name ?? ''}» — ${state(quiz, s, w)}${total ? ` · ${w.of(counts[i].alive, total)}${growth(counts[i], i === 0) ? ` (${growth(counts[i], i === 0)})` : ''}` : ''}`,
    ...(s.proofs ?? []).map((p) => `   ${proofLine(p, map)}`),
  ])
  if (!lines.length || !total) lines.push(w.none)
  for (const [title, rows] of [[w.wrong, planProblems(quiz)], [w.gaps, planGaps(quiz)], [w.notes, planNotes(quiz)]]) {
    if (rows.length) lines.push(`${title}:`, ...rows.slice(0, 12).map((x) => `  · ${x}`), ...(rows.length > 12 ? [`  ${w.more(rows.length - 12)}`] : []))
  }
  return lines.join('\n')
}

/** The tree of one version as the person reads it. */
export function versionText(quiz, v, lang = 'en') {
  const w = wordsOf(lang)
  const s = versions(quiz).find((x) => x.n === v)
  if (!s) return null
  const { versions: counts, total } = versionCounts(quiz)
  const walk = (nodes, level) => nodes.flatMap((x) => [`${'  '.repeat(level)}${MARK[x.change]} ${SIGN[x.mark] ?? '?'} ${x.n} ${x.title}${x.whole ? '' : ` — ${x.text}`}`, ...walk(x.children, level + 1)])
  return [
    `v${v} «${s.name ?? ''}» — ${state(quiz, s, w)} · ${w.of(counts.find((c) => c.n === v).alive, total)}`,
    ...walk(versionTree(quiz, v), 0),
    ...lackLines(quiz, v, w),
    w.legend,
  ].join('\n')
}

const lackLines = (quiz, v, w) => {
  const list = without(quiz, v)
  return list.length ? [`${w.lacks}: ${list.map((x) => `${x.n} ${x.title} (v${x.from})`).join(' · ')}`] : []
}

/** Everything an agent needs for version `v`, and nothing else. `items` — the quiz's items ({ id, title, acceptance }). */
export function sliceText(quiz, v, lang = 'en', items = []) {
  const w = wordsOf(lang)
  const s = versions(quiz).find((x) => x.n === v)
  if (!s) return null
  const all = entries(quiz)
  const map = byKey(all)
  const { versions: counts, total } = versionCounts(quiz)
  const at = counts.findIndex((c) => c.n === v)
  const before = at > 0 ? counts[at - 1].n : null
  const changed = all.filter((e) => aliveIn(e, v) && changeIn(e, v) !== 'same')
  const inChange = new Set(changed)
  const stands = new Set()
  const rows = changed.flatMap((e) => {
    const form = formIn(e, v)
    const old = changeIn(e, v) === 'grown' ? e.forms.findLast((f) => f.v < v) : null
    const needed = form.needs.map((k) => map.get(k)).filter(Boolean)
    for (const x of needed) if (!inChange.has(x)) stands.add(x)
    const where = e.parent && !inChange.has(e.parent) ? `${e.parent.node.n} ${e.parent.node.title} › ` : ''
    return [
      `${MARK[changeIn(e, v)]} ${where}${e.node.n} ${e.node.title} — ${form.a || e.node.q || '…'}`,
      ...(old ? [`    ${w.was}: ${old.a}`] : []),
      ...(needed.length ? [`    ${w.needs}: ${needed.map((x) => `${x.node.n} ${x.node.title}`).join(' · ')}`] : []),
    ]
  })
  const leaves = before === null ? [] : all.filter((e) => e.node.gone === v && aliveIn(e, before))
  const mine = items.filter((x) => (s.items ?? []).includes(x.id))
  const past = versions(quiz).filter((x) => x.n < v).flatMap((x) => (x.proofs ?? []).filter((p) => p.result).map((p) => `v${x.n} ${proofLine(p, map)}`))
  const block = (title, list) => (list.length ? [`${title}:`, ...list.map((x) => (x.startsWith('  ') ? x : `  ${x}`))] : [])
  return [
    `v${v} «${s.name ?? ''}» — ${state(quiz, s, w)} · ${w.of(counts[at].alive, total)}${growth(counts[at], at === 0) ? ` (${growth(counts[at], at === 0)})` : ''}`,
    `${w.works}: ${s.works ?? '—'}`,
    `${w.ready}: ${s.ready ?? '—'}`,
    ...block(w.proves, (s.proofs ?? []).map((p) => proofLine(p, map))),
    ...block(w.build, rows),
    ...(stands.size ? [`${w.stands}: ${[...stands].map((x) => `${x.node.n} ${x.node.title}`).join(' · ')}`] : []),
    ...(leaves.length ? [`${w.leaves}: ${leaves.map((e) => `${e.node.n} ${e.node.title}${e.node.why?.length ? ` (${e.node.why.join(', ')})` : ''}`).join(' · ')}`] : []),
    ...lackLines(quiz, v, w),
    ...block(w.items, mine.map((x) => `${x.id} ${x.title ?? ''}${x.acceptance ? ` — ${x.acceptance}` : ''}`)),
    ...block(w.shown, past),
  ].join('\n')
}

/** One branch, whole: what it is, how it grows, its edges both ways. Null — no such number. */
export function branchText(quiz, n, lang = 'en') {
  const w = wordsOf(lang)
  const all = entries(quiz)
  const e = all.find((x) => x.node.n === n)
  if (!e) return null
  const map = byKey(all)
  const { node } = e
  const names = (list) => list.map((x) => `${x.node.n} ${x.node.title}${x.first === null ? '' : ` (v${x.first})`}`).join(' · ')
  const needed = (list) => list.map((k) => map.get(k)).filter(Boolean)
  const users = node.key ? all.filter((x) => x.forms.some((f) => f.needs.includes(node.key)) || (node.key && (x.node.needs ?? []).includes(node.key))) : []
  const proofs = versions(quiz).flatMap((s) => (s.proofs ?? []).filter((p) => (p.about ?? []).includes(node.key) || (node.why ?? []).includes(p.id)).map((p) => `v${s.n} ${proofLine(p, map)}`))
  const own = needed(node.needs ?? [])
  return [
    `${SIGN[node.mark] ?? '?'} ${node.n} ${node.title} · ${pathOf(e) || w.noVersion}`,
    ...(node.q ? [`${w.question}: ${node.q}`] : []),
    ...e.forms.slice(0, -1).map((f) => `v${f.v}: ${f.a}${f.needs.length ? ` (${w.needs}: ${names(needed(f.needs))})` : ''}`),
    ...(node.a ? [`${w.answer}: ${node.a}`] : []),
    ...(own.length ? [`${w.needs}: ${names(own)}`] : []),
    ...(users.length ? [`${w.neededBy}: ${names(users)}`] : []),
    ...(proofs.length ? [`${w.proofs}:`, ...proofs.map((x) => `  ${x}`)] : []),
    ...(node.children?.length ? [`${w.inside}: ${node.children.map((c) => `${c.n} ${c.title}`).join(' · ')}`] : []),
  ].join('\n')
}

/** What quiz.json holds besides the tree, its versions in their short form; the last ten decisions. */
export function headText(quiz) {
  const { tree: _tree, stages: _stages, references, decisions, ...head } = quiz ?? {}
  return JSON.stringify({
    ...head,
    ...(references ? { references: `${references.products?.length ?? 0} products, ${references.scenarios?.length ?? 0} scenarios — npm run quiz:tree -- references` } : {}),
    decisions: (Array.isArray(decisions) ? decisions : []).slice(-10),
    versions: versions(quiz).map((s) => `${s.n} «${s.name ?? ''}» ${s.done ? 'works' : s.status ?? 'draft'}`),
  }, null, 1)
}
