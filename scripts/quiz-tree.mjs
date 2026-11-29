// THE PRODUCT QUIZ AS A TREE, WALKED IN BREADTH (core step 852; Roma 2026-11-24, the quiz of the marketplace «went deep into one branch
// and asked about everything»: pre-steps/2026-11-24-product-quiz.md of the core).
//
// `quiz.json` → `tree`: [{ n: "1", title: "<2–4 words>", q?: "<the question>", a?: "<the answer>", mark: "answered" | "agent" | "open",
// children?: [...] }], `depth` 1–5 (default 3), `freedom` 0–100 (% of the nodes below level 1 the agent fills itself, default 75),
// `version` { n, date }. Level 1 = the modules of the product, agreed with the person first.
//
// Pure functions, no fs: `check-product.mjs` validates with them, `npm run quiz:tree` prints the turn's checklist with them.
//
//   npm run quiz:tree              the end of every turn: the numbered tree with marks and versions, depth, freedom, revision, counts per
//                                  level. A tree of more than 40 branches prints its modules and what is open; `all` prints it whole
//   npm run quiz:tree -- next      the next node to ask by the breadth rule (or «the level is done» with the counts)
//   npm run quiz:tree -- plan · v <N> · slice <N> · show <n> · head · references     what an agent reads instead of quiz.json (quiz-text.mjs, core 871)
// The versions of the PRODUCT are computed by `quiz-plan.mjs`; `version` of quiz.json is the approved copy of the quiz — its revision.

import { entries } from './quiz-plan.mjs'
import { SIGN, pathOf } from './quiz-text.mjs'

export const MARKS = ['answered', 'agent', 'open']
/** A bigger tree is not printed whole at every turn: the page and the Mini App show it, `all` prints it. */
export const WHOLE = 40
export const DEPTH = { min: 1, max: 5, default: 3 }
export const FREEDOM = { min: 0, max: 100, default: 75 }
// Asked of the person at ANY freedom, with the agent's recommendation (Roma: «деньги, владение, публикация и секреты»).
export const ALWAYS_ASKED = /\b(money|price|pay|payment|cost|owner|ownership|publish|publication|post|secret|key|token|password|деньг|цен|оплат|плат|владе|публик|секрет|ключ|парол)/i

/** Every node with its level, in reading order. */
export function flatten(tree, level = 1, out = []) {
  for (const node of Array.isArray(tree) ? tree : []) {
    out.push({ node, level })
    flatten(node?.children, level + 1, out)
  }
  return out
}

/** The problems of a quiz's tree, in words — empty when it is right. */
export function treeProblems(quiz) {
  const problems = []
  const depth = quiz?.depth ?? DEPTH.default
  const freedom = quiz?.freedom ?? FREEDOM.default
  if (!Number.isInteger(depth) || depth < DEPTH.min || depth > DEPTH.max) problems.push(`depth is a whole number ${DEPTH.min}–${DEPTH.max}, here «${depth}»`)
  if (!Number.isInteger(freedom) || freedom < FREEDOM.min || freedom > FREEDOM.max) problems.push(`freedom is a whole percent ${FREEDOM.min}–${FREEDOM.max}, here «${freedom}»`)
  if (quiz?.tree === undefined) return problems
  if (!Array.isArray(quiz.tree)) return [...problems, 'tree is a list of level-1 branches']
  const walk = (nodes, prefix, level) => {
    nodes.forEach((node, i) => {
      const want = prefix ? `${prefix}.${i + 1}` : String(i + 1)
      const where = `tree ${want}`
      if (node?.n !== want) problems.push(`${where} — numbered «${node?.n}», its place says «${want}» (numbers follow the order)`)
      const words = String(node?.title ?? '').trim().split(/\s+/).filter(Boolean).length
      if (words < 1 || words > 4) problems.push(`${where} — its title is 1–4 words, here ${words}`)
      if (!MARKS.includes(node?.mark)) problems.push(`${where} — mark is one of ${MARKS.join(' · ')}, here «${node?.mark}»`)
      if (node?.mark !== 'open' && !String(node?.a ?? '').trim()) problems.push(`${where} — marked «${node?.mark}» without an answer`)
      if (level > depth) problems.push(`${where} — level ${level} is deeper than the quiz's depth ${depth}`)
      if (level === 1 && node?.mark === 'agent') problems.push(`${where} — a level-1 branch is the person's: never filled by the agent`)
      if (node?.mark === 'agent' && ALWAYS_ASKED.test(`${node?.title} ${node?.q ?? ''}`)) problems.push(`${where} — money, ownership, publication and secrets are asked of the person at any freedom`)
      if (node?.children !== undefined && !Array.isArray(node.children)) problems.push(`${where} — children is a list`)
      else if (Array.isArray(node?.children)) walk(node.children, want, level + 1)
    })
  }
  walk(quiz.tree, '', 1)
  // THE BREADTH RULE: a node of level L+1 is answered only when no node of level L is open anywhere — never down one branch first.
  const all = flatten(quiz.tree)
  const openAt = (level) => all.some((x) => x.level === level && x.node?.mark === 'open')
  for (const { node, level } of all) {
    if (level > 1 && node?.mark === 'answered' && openAt(level - 1)) {
      problems.push(`tree ${node.n} — answered at level ${level} while level ${level - 1} still has open nodes: the quiz goes in breadth, level by level`)
    }
  }
  return problems
}

/** The next node to ask: the first open node of the shallowest level that has one. Null when every node is filled. */
export function nextToAsk(quiz) {
  const all = flatten(quiz?.tree)
  const open = all.filter((x) => x.node?.mark === 'open')
  if (!open.length) return null
  const level = Math.min(...open.map((x) => x.level))
  return open.find((x) => x.level === level)
}

/** Counts per level: nodes, answered by the person, filled by the agent, open. */
export function counts(quiz) {
  const by = {}
  for (const { node, level } of flatten(quiz?.tree)) {
    const c = (by[level] ??= { nodes: 0, answered: 0, agent: 0, open: 0 })
    c.nodes += 1
    if (MARKS.includes(node?.mark)) c[node.mark] += 1
  }
  return by
}

/** The turn's checklist: the tree numbered, each node 2–4 words with its mark and its versions, then depth, freedom, revision and counts.
 * A tree of more than WHOLE branches (and no `all`): its modules with what is inside, then the open nodes. */
export function checklist(quiz, lang = 'en', { all = false } = {}) {
  const ru = lang === 'ru'
  const list = entries(quiz)
  const row = (e, level = e.level) => `${'  '.repeat(level - 1)}${SIGN[e.node?.mark] ?? '?'} ${e.node?.n} ${e.node?.title ?? ''}${pathOf(e) ? ` · ${pathOf(e)}` : ''}`
  const lines = []
  if (all || list.length <= WHOLE) lines.push(...list.map((e) => row(e)))
  else {
    const inside = (e) => list.filter((x) => { for (let p = x.parent; p; p = p.parent) if (p === e) return true; return false })
    for (const e of list.filter((x) => x.level === 1)) {
      const kids = inside(e)
      const n = (mark) => kids.filter((x) => x.node.mark === mark).length
      lines.push(`${row(e)}${kids.length ? ` — ${ru ? 'внутри' : 'inside'} ${kids.length}: ${n('answered')}✓ ${n('agent')}◇ ${n('open')}○` : ''}`)
    }
    const open = list.filter((e) => e.level > 1 && e.node.mark === 'open')
    lines.push(...open.slice(0, 10).map((e) => row(e, 2)), ...(open.length > 10 ? [`  … ${ru ? 'и ещё' : 'and'} ${open.length - 10}${ru ? '' : ' more'} ○`] : []))
  }
  const c = counts(quiz)
  const per = Object.keys(c).sort().map((l) => `${ru ? 'ур.' : 'L'}${l}: ${c[l].nodes} (${c[l].answered}✓ ${c[l].agent}◇ ${c[l].open}○)`).join(' · ')
  const v = quiz?.version ? ` · ${ru ? 'редакция' : 'revision'} ${quiz.version.n}${quiz.version.date ? ` (${quiz.version.date})` : ''}` : ''
  return [
    ...lines,
    `${ru ? 'глубина' : 'depth'} ${quiz?.depth ?? DEPTH.default} · F ${quiz?.freedom ?? FREEDOM.default}%${v}`,
    per,
    ru ? '✓ ответил человек · ◇ заполнил агент · ○ открыто' : '✓ answered by the person · ◇ filled by the agent · ○ open',
  ].join('\n')
}

// The command: read development-docs/product/quiz.json of this element. By the file's name, not by its address: compared as
// `file://` + path it never matched on Windows, with a space in the path or through a link, and the command printed nothing (core 871-2).
if (typeof process !== 'undefined' && /[\\/]quiz-tree\.mjs$/.test(process.argv?.[1] ?? '')) {
  const { readFileSync } = await import('node:fs')
  const { join, dirname } = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const { branchText, headText, planText, sliceText, versionText } = await import('./quiz-text.mjs')
  const docs = join(dirname(fileURLToPath(import.meta.url)), '..', 'development-docs', 'product')
  const read = (...p) => { try { return JSON.parse(readFileSync(join(docs, ...p), 'utf8')) } catch { return null } }
  const quiz = read('quiz.json')
  if (!quiz) { console.log('===QUIZ_TREE=== no development-docs/product/quiz.json yet'); process.exit(0) }
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  // The quiz is in the person's language, so its texts are too.
  const lang = process.argv.includes('--en') ? 'en' : process.argv.includes('--ru') ? 'ru' : (process.env.QUIZ_LANG ?? (quiz.language === 'ru' ? 'ru' : 'en'))
  const [what, value] = args
  const print = (text) => { console.log(text ?? `===QUIZ_TREE=== ${what}: nothing at «${value ?? ''}» (npm run quiz:tree -- plan lists the versions, all — the branches)`); process.exit(text === null ? 1 : 0) }
  if (what === 'next') {
    const x = nextToAsk(quiz)
    print(x ? `===QUIZ_NEXT=== ${x.node.n} «${x.node.title}» (level ${x.level})${x.node.q ? ` — ${x.node.q}` : ''}` : '===QUIZ_NEXT=== every node is filled — report the counts per level and ask: deeper everywhere, in one branch, or cut the tree into versions')
  }
  if (what === 'plan') print(planText(quiz, lang))
  if (what === 'v') print(versionText(quiz, Number(value), lang))
  if (what === 'slice') print(sliceText(quiz, Number(value), lang, (quiz.modules ?? []).flatMap((m) => read('modules', `${m}.json`)?.items ?? [])))
  if (what === 'show') print(branchText(quiz, String(value ?? ''), lang))
  if (what === 'head') print(headText(quiz))
  if (what === 'references') print(quiz.references ? JSON.stringify(quiz.references, null, 1) : null)
  if (what !== undefined && what !== 'all') print(null)
  const p = treeProblems(quiz)
  console.log(checklist(quiz, lang, { all: what === 'all' }))
  if (p.length) { console.log(`===QUIZ_TREE_PROBLEMS=== ${p.length}\n${p.map((x) => `  ✗ ${x}`).join('\n')}`); process.exit(1) }
}
