// THE QUIZ IS WRITTEN BY OPERATIONS (core step 871-2; Roma 2026-11-29: «Передавать такие огромные деревья в модель может стоить очень
// дорого»). An agent never opens quiz.json: it reads slices (`npm run quiz:tree -- …`) and writes a list of operations —
//
//   npm run -s quiz:edit <<'E'                                        (or: npm run -s quiz:edit -- <file.json>)
//   [ { "op": "add", "to": "2", "title": "Reviews", "q": "Who may write one?", "as": "rev" },
//     { "op": "need", "n": "@rev", "on": ["3.1"] } ]
//   E
//
// ALL OR NOTHING: one wrong operation, or a quiz that would become wrong, and the file stays as it was. The numbers are those BEFORE the
// batch (a removal inside it shifts nothing); a branch added in the batch is called `@name` by its `as`. `to: "0"` is the top of the tree.
//   the tree      add {to,title,q?,a?,mark?,v?|grows?,as?} · set {n|[n…],title?,q?,a?,mark?,v?|grows?,why?} · move {n,to} · remove {n}
//   the graph     need {n,on:[…],at?} · unneed {n,on:[…],at?}        (`at` — a version of `grows`; without it, the whole branch)
//   after a test  change {n,from,a,on?,why?} — from that version on it is something else · drop {n,from,why?} — from then on it is no more
//   the versions  version {n,name?,works?,ready?,items?,nature?} · insert {before,name,works,ready} · cut {n} — only an empty later one
//   the proofs    proof {v,text,about?} · unproof {id} · result {id,result:"confirmed"|"refuted",said,effect?}
//   the person    confirm {v,said} · done {v,said,openObligations?} — only their own words, verbatim
//   the rest      put {part,value} · take {part,id} (actors · openQuestions · notNow · decisions; of the references: products · areas ·
//                 scenarios · unknowns) · vision {text?,said?} · quiz {depth?,freedom?,language?,title?,modules?}
// 🔒 A PROVEN VERSION IS HISTORY: an operation that would change the tree of a version called working is refused — use `change` or `drop`
// from the version being built now. `done` closes it at once: what follows in the same batch cannot change its tree either.

import '../lib/clock-here.mjs'
import { dayOf } from '../lib/clock.mjs'
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { currentVersion, entries, formIn, planProblems, versionCounts, versions } from './quiz-plan.mjs'
import { treeProblems } from './quiz-tree.mjs'

export const EMPTY = { vision: { text: '', status: 'draft' }, actors: [], modules: [], openQuestions: [], notNow: [], stages: [], decisions: [] }
const PARTS = { actors: 'A', openQuestions: 'Q', notNow: 'N', decisions: null, products: 'REF', areas: 'AR', scenarios: 'O', unknowns: 'U' }
const OF_REFERENCES = ['products', 'areas', 'scenarios', 'unknowns']
/** The operations and their fields — the table of references/versions.md is checked against it (quiz-skill.test.mjs). */
export const FIELDS = {
  add: ['to', 'title', 'q', 'a', 'mark', 'v', 'grows', 'as'], set: ['n', 'title', 'q', 'a', 'mark', 'v', 'grows', 'why'], move: ['n', 'to'], remove: ['n'],
  need: ['n', 'on', 'at'], unneed: ['n', 'on', 'at'], change: ['n', 'from', 'a', 'on', 'why'], drop: ['n', 'from', 'why'],
  version: ['n', 'name', 'works', 'ready', 'items', 'nature'], insert: ['before', 'name', 'works', 'ready'], cut: ['n'],
  proof: ['v', 'text', 'about'], unproof: ['id'], result: ['id', 'result', 'said', 'effect'], confirm: ['v', 'said'], done: ['v', 'said', 'openObligations'],
  put: ['part', 'value'], take: ['part', 'id'], vision: ['text', 'said'], quiz: ['depth', 'freedom', 'language', 'title', 'modules'],
}

const filled = (v) => typeof v === 'string' && v.trim() !== ''
const must = (ok, why) => { if (!ok) throw new Error(why) }
const many = (v) => (Array.isArray(v) ? v : [v])
const next = (letters, list) => `${letters}-${String(Math.max(0, ...list.map((x) => Number(/^[A-Z]+-(\d+)$/.exec(x?.id ?? '')?.[1] ?? 0))) + 1).padStart(letters === 'REF' ? 1 : 2, '0')}`

/** Everything that is wrong in a quiz: its tree and its plan. */
export const quizProblems = (quiz) => [...treeProblems(quiz), ...planProblems(quiz)]

/** Numbers follow the place. */
function renumber(nodes, prefix = '') {
  nodes.forEach((node, i) => {
    node.n = prefix ? `${prefix}.${i + 1}` : String(i + 1)
    if (Array.isArray(node.children)) renumber(node.children, node.n)
  })
}

/** What every proven version is: branch → what it is there. Compared by the branch itself, so a shifted number or a better title is no change. */
const history = (quiz) => new Map(versions(quiz).filter((s) => s.done).map((s) =>
  [s.n, new Map(entries(quiz).map((e) => [e.node, formIn(e, s.n)]).filter(([, f]) => f).map(([node, f]) => [node, f.a]))]))

/** Apply a list of operations to a copy: `{ ok: true, quiz, said }`, or `{ ok: false, refused }` and nothing is changed. */
export function applyOps(source, ops, { today = dayOf(), random = Math.random } = {}) {
  if (!Array.isArray(ops) || !ops.length) return { ok: false, refused: ['a list of operations is expected: [ { "op": "…" }, … ]'] }
  const quiz = structuredClone({ ...EMPTY, ...source })
  quiz.tree = Array.isArray(quiz.tree) ? quiz.tree : []
  quiz.stages = Array.isArray(quiz.stages) ? quiz.stages : []
  const wrongBefore = quizProblems(source ?? {})
  const past = history(quiz)
  const place = new Map(entries(quiz).map((e) => [e.node.n, e.node]))
  const named = new Map()
  const removed = new Set()

  const listWith = (node, nodes = quiz.tree) => (nodes.includes(node) ? nodes : nodes.reduce((found, x) => found ?? (Array.isArray(x.children) ? listWith(node, x.children) : null), null))
  const inside = (node, other) => node === other || (node.children ?? []).some((c) => inside(c, other))
  const entry = (node) => entries(quiz).find((e) => e.node === node)
  const branch = (ref) => {
    const name = String(ref ?? '').trim()
    const node = name.startsWith('@') ? named.get(name.slice(1)) : place.get(name)
    must(node, name.startsWith('@') ? `no branch is called ${name} in this batch (its «as» names it)` : `no branch «${name}» (numbers are those before the batch; a branch added in it is «@name»)`)
    must(!removed.has(node), `branch ${name} is removed earlier in this batch`)
    return node
  }
  const keyOf = (node) => {
    if (node.key) return node.key
    const taken = new Set(entries(quiz).map((e) => e.node.key))
    do { node.key = Array.from({ length: 4 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(random() * 32)]).join('') } while (taken.has(node.key))
    return node.key
  }
  const stage = (n) => { const s = versions(quiz).find((x) => x.n === n); must(s, `no version ${JSON.stringify(n)} (versions: ${versions(quiz).map((x) => x.n).join(', ') || 'none yet'})`); return s }
  const open = (n) => { const s = stage(n); must(!s.done, `version ${n} works already: it is history`); return s }
  const ahead = (n) => { open(n); const now = currentVersion(quiz); must(n >= now, `version ${n} is before the one being built (${now})`); return n }
  const partOf = (part) => {
    must(Object.hasOwn(PARTS, part), `«part» is one of ${Object.keys(PARTS).join(' · ')}`)
    const home = OF_REFERENCES.includes(part) ? (quiz.references ??= {}) : quiz
    return (home[part] = Array.isArray(home[part]) ? home[part] : [])
  }
  const words = (said) => { must(filled(said), 'only the person says this: «said» holds their own words, verbatim'); return said.trim() }
  const because = (node, why) => { if (why !== undefined) node.why = [...new Set([...(node.why ?? []), ...many(why)])] }
  const grow = (node, op) => {
    must(op.v === undefined || op.grows === undefined, '«v» and «grows» at once: a branch that starts simpler has only «grows»')
    if (op.v !== undefined || op.grows !== undefined) { delete node.v; delete node.grows }
    if (Number.isInteger(op.v)) node.v = op.v
    else must(op.v === undefined || op.v === null, `«v» is a version number, or null — it comes with its parent; here ${JSON.stringify(op.v)}`)
    if (op.grows !== undefined && op.grows !== null) node.grows = many(op.grows).map((g) => ({ ...g, ...(g?.needs ? { needs: many(g.needs).map((x) => keyOf(branch(x))) } : {}) }))
  }
  /** The needs an operation speaks of: of the whole branch, or of its simpler form at a version. */
  const holder = (node, at) => {
    if (at === undefined) return node
    const form = (node.grows ?? []).slice(0, -1).find((g) => g.v === at)
    must(form, `${node.n} has no simpler form at version ${at} («grows»); without «at» the needs are those of the whole branch`)
    return form
  }
  const take = (node) => {
    const list = listWith(node)
    list.splice(list.indexOf(node), 1)
    const gone = (x) => { removed.add(x); (x.children ?? []).forEach(gone) }
    gone(node)
  }
  /** Move every version number from `at` on by `by` — in the branches, the stages and the references. */
  const shift = (at, by) => {
    const s = (v) => (Number.isInteger(v) && v >= at ? v + by : v)
    for (const { node } of entries(quiz)) {
      if (node.v !== undefined) node.v = s(node.v)
      if (node.gone !== undefined) node.gone = s(node.gone)
      for (const g of node.grows ?? []) g.v = s(g.v)
    }
    for (const x of quiz.stages) x.n = s(x.n)
    for (const o of quiz.references?.scenarios ?? []) if (o && typeof o === 'object') o.stage = s(o.stage)
  }

  const DO = {
    add(op) {
      must(filled(op.title), 'a new branch has a title of 1–4 words')
      const parent = String(op.to ?? '') === '0' ? null : branch(op.to)
      const node = { n: '?', title: op.title.trim(), ...(filled(op.q) ? { q: op.q } : {}), ...(filled(op.a) ? { a: op.a } : {}), mark: op.mark ?? (filled(op.a) ? 'agent' : 'open') }
      if (parent) (parent.children ??= []).push(node); else quiz.tree.push(node)
      grow(node, op)
      if (op.as !== undefined) { must(/^[a-z][a-z0-9-]{0,19}$/i.test(op.as) && !named.has(op.as), `«as» is a short name used once in the batch, here «${op.as}»`); named.set(op.as, node) }
      return () => `+ ${node.n} ${node.title}`
    },
    set(op) {
      const nodes = many(op.n).map(branch)
      const fields = ['title', 'q', 'a', 'mark'].filter((f) => op[f] !== undefined)
      must(fields.length || op.v !== undefined || op.grows !== undefined || op.why !== undefined, 'nothing to set')
      must(nodes.length === 1 || !fields.some((f) => f !== 'mark'), 'a title, a question or an answer belongs to one branch')
      for (const node of nodes) {
        for (const f of fields) { if (op[f] === null) delete node[f]; else node[f] = op[f] }
        grow(node, op)
        because(node, op.why)
      }
      const what = [...fields, ...(op.v !== undefined ? [op.v === null ? 'with its parent' : `v${op.v}`] : []), ...(op.grows ? ['grows'] : [])].join(', ')
      return () => `~ ${nodes.map((x) => x.n).join(', ')}${what ? `: ${what}` : ''}`
    },
    move(op) {
      const node = branch(op.n)
      const parent = String(op.to ?? '') === '0' ? null : branch(op.to)
      must(!parent || !inside(node, parent), `${op.n} cannot move into itself`)
      const list = listWith(node)
      list.splice(list.indexOf(node), 1)
      if (parent) (parent.children ??= []).push(node); else quiz.tree.push(node)
      return () => `→ ${node.n} ${node.title}`
    },
    remove(op) { const node = branch(op.n); take(node); return () => `− ${op.n} ${node.title}` },
    need(op) {
      const node = branch(op.n)
      const into = holder(node, op.at)
      const on = many(op.on).map(branch)
      into.needs = [...new Set([...(into.needs ?? []), ...on.map(keyOf)])]
      return () => `~ ${node.n}${op.at === undefined ? '' : ` (v${op.at})`} needs ${on.map((x) => x.n).join(', ')}`
    },
    unneed(op) {
      const node = branch(op.n)
      const into = holder(node, op.at)
      const on = many(op.on).map(branch)
      for (const x of on) must((into.needs ?? []).includes(x.key), `${op.n} does not need ${x.n}`)
      into.needs = into.needs.filter((k) => !on.some((x) => x.key === k))
      if (!into.needs.length) delete into.needs
      return () => `~ ${node.n} no longer needs ${on.map((x) => x.n).join(', ')}`
    },
    change(op) {
      const node = branch(op.n)
      must(filled(op.a), '«a» says what the branch is from that version on')
      ahead(op.from)
      const e = entry(node)
      if (e.first !== null && e.first < op.from) {
        // Its parts took their version from the whole of this branch: they keep the one they had.
        for (const c of node.children ?? []) if (c.v === undefined && c.grows === undefined) c.v = e.full
        const before = e.forms.filter((f) => f.v < op.from).map((f) => ({ v: f.v, a: f.a || node.title, ...(f.needs.length ? { needs: f.needs } : {}) }))
        delete node.v
        node.grows = [...before, { v: op.from }]
      }
      node.a = op.a
      if (op.on !== undefined) { node.needs = many(op.on).map((x) => keyOf(branch(x))); if (!node.needs.length) delete node.needs }
      because(node, op.why)
      return () => `~ ${node.n} changes from version ${op.from}`
    },
    drop(op) {
      const node = branch(op.n)
      ahead(op.from)
      const e = entry(node)
      if (e.first === null || e.first >= op.from) { take(node); return () => `− ${op.n} ${node.title} (it never lived)` }
      node.gone = op.from
      because(node, op.why)
      return () => `− ${node.n} ${node.title} from version ${op.from}`
    },
    version(op) {
      const list = versions(quiz)
      const found = list.find((s) => s.n === op.n)
      const set = Object.fromEntries(['name', 'works', 'ready', 'items', 'nature'].filter((f) => op[f] !== undefined).map((f) => [f, op[f]]))
      if (found) {
        open(op.n)
        Object.assign(found, set)
        // Edited after the person's yes — a draft again, like any confirmed item.
        if (found.status === 'confirmed') { found.status = 'draft'; delete found.confirmed }
        return () => `~ version ${op.n} «${found.name}»`
      }
      const expected = list.length ? list.at(-1).n + 1 : 1
      must(op.n === expected, `the next version is ${expected}, not ${JSON.stringify(op.n)} (between two versions — «insert»)`)
      must(filled(op.name) && filled(op.works) && filled(op.ready), 'a version has a name, «works» — what works by itself in it, and «ready» — the sign a person sees')
      quiz.stages.push({ n: op.n, items: [], ...set, status: 'draft', proofs: [] })
      return () => `+ version ${op.n} «${op.name}»`
    },
    insert(op) {
      const now = currentVersion(quiz)
      const target = open(op.before)
      must(op.before > now || (target.status !== 'confirmed' && !versions(quiz).some((s) => s.done)), `version ${op.before} is being built: a new one goes after it`)
      must(filled(op.name) && filled(op.works) && filled(op.ready), 'a version has a name, «works» and «ready»')
      shift(op.before, 1)
      quiz.stages.splice(quiz.stages.indexOf(target), 0, { n: op.before, name: op.name, works: op.works, ready: op.ready, items: [], status: 'draft', proofs: [] })
      return () => `+ version ${op.before} «${op.name}», the later ones moved up by one`
    },
    cut(op) {
      const target = open(op.n)
      must(op.n > currentVersion(quiz), `version ${op.n} is being built: it is not cut`)
      const still = entries(quiz).filter((e) => e.node.gone === op.n || e.forms.some((f) => f.v === op.n)).map((e) => e.node.n)
      must(!still.length, `version ${op.n} still changes ${still.slice(0, 12).join(', ')}${still.length > 12 ? '…' : ''}: give them another version first (set … v)`)
      must(!(target.proofs ?? []).length && !(target.items ?? []).length, `version ${op.n} still has proofs or items: move them first`)
      must(!(quiz.references?.scenarios ?? []).some((o) => o?.stage === op.n), `scenarios of the references go to version ${op.n}: move them first`)
      quiz.stages.splice(quiz.stages.indexOf(target), 1)
      shift(op.n, -1)
      return () => `− version ${op.n} «${target.name}», the later ones moved down by one`
    },
    proof(op) {
      const s = open(op.v)
      must(filled(op.text), '«text» says what this version must prove')
      const about = many(op.about ?? []).map(branch).map(keyOf)
      const id = next('P', versions(quiz).flatMap((x) => x.proofs ?? []))
      s.proofs = [...(s.proofs ?? []), { id, text: op.text, ...(about.length ? { about } : {}) }]
      return () => `+ ${id} of version ${op.v}`
    },
    unproof(op) {
      const s = versions(quiz).find((x) => (x.proofs ?? []).some((p) => p.id === op.id))
      must(s, `no proof ${op.id}`)
      must(s.proofs.find((p) => p.id === op.id).result === undefined, `${op.id} has a result: it is history`)
      s.proofs = s.proofs.filter((p) => p.id !== op.id)
      return () => `− ${op.id}`
    },
    result(op) {
      const s = versions(quiz).find((x) => (x.proofs ?? []).some((p) => p.id === op.id))
      must(s, `no proof ${op.id}`)
      open(s.n)
      must(op.result === 'confirmed' || op.result === 'refuted', '«result» is «confirmed» or «refuted»')
      must(op.result !== 'refuted' || filled(op.effect), '«effect» says what a refuted proof changes in the later versions (nothing — say why)')
      const p = s.proofs.find((x) => x.id === op.id)
      Object.assign(p, { result: op.result, date: today, said: words(op.said) })
      if (filled(op.effect)) p.effect = op.effect; else delete p.effect
      return () => `~ ${op.id}: ${op.result}`
    },
    confirm(op) {
      const s = open(op.v)
      Object.assign(s, { status: 'confirmed', confirmed: { date: today, said: words(op.said) } })
      return () => `✓ version ${op.v} confirmed`
    },
    done(op) {
      const s = open(op.v)
      must(op.v === currentVersion(quiz), `version ${currentVersion(quiz)} is being built: it works first`)
      must(s.status === 'confirmed', `version ${op.v} was never confirmed`)
      s.done = { date: today, said: words(op.said), ...(op.openObligations === undefined ? {} : { openObligations: many(op.openObligations) }) }
      past.set(op.v, history(quiz).get(op.v))
      return () => `✓ version ${op.v} works`
    },
    put(op) {
      must(op.value && typeof op.value === 'object', '«value» is the item to keep')
      const list = partOf(op.part)
      const value = op.part === 'decisions' ? { date: today, ...op.value } : { ...op.value, id: op.value.id ?? next(PARTS[op.part], list) }
      if (op.part === 'decisions') words(value.said)
      const at = value.id ? list.findIndex((x) => x?.id === value.id) : -1
      if (at >= 0) list[at] = { ...list[at], ...value }; else list.push(value)
      return () => `${at >= 0 ? '~' : '+'} ${op.part} ${value.id ?? value.date}`
    },
    take(op) {
      must(op.part !== 'decisions', 'a decision is the person\'s word: it stays')
      const list = partOf(op.part)
      must(list.some((x) => x?.id === op.id), `no ${op.id} in ${op.part}`)
      list.splice(list.findIndex((x) => x?.id === op.id), 1)
      return () => `− ${op.id}`
    },
    vision(op) {
      must(filled(op.text) || filled(op.said), '«text» is the vision, «said» — the person\'s words that confirm it')
      if (filled(op.text)) quiz.vision = { text: op.text, status: 'draft' }
      if (filled(op.said)) quiz.vision = { ...quiz.vision, status: 'confirmed', confirmed: { date: today, said: words(op.said) } }
      return () => `~ vision (${quiz.vision.status})`
    },
    quiz(op) {
      const set = Object.entries(op).filter(([k]) => k !== 'op')
      must(set.length, 'nothing to set')
      must(op.modules === undefined || (Array.isArray(op.modules) && op.modules.every((x) => /^[a-z0-9][a-z0-9-]{0,63}$/.test(x))), '«modules» lists the files of modules/ by name, without «.json»')
      for (const [k, v] of set) quiz[k] = v
      return () => `~ ${set.map(([k, v]) => `${k} ${v}`).join(', ')}`
    },
  }

  const said = []
  for (const [i, op] of ops.entries()) {
    try {
      must(op && typeof op === 'object' && Object.hasOwn(DO, op.op), `«op» is one of ${Object.keys(DO).join(' · ')}`)
      const extra = Object.keys(op).filter((k) => k !== 'op' && !FIELDS[op.op].includes(k))
      must(!extra.length, `${op.op} has no field ${extra.map((k) => `«${k}»`).join(', ')} (it has ${FIELDS[op.op].join(', ')})`)
      said.push(DO[op.op](op))
    } catch (e) {
      return { ok: false, refused: [`operation ${i + 1}${op?.op ? ` (${op.op})` : ''} — ${e.message}`] }
    }
  }
  renumber(quiz.tree)

  const now = history(quiz)
  // A version called working before its branches had versions (a product that was being built before 871) has no tree to protect yet.
  const rewritten = [...past].filter(([, was]) => was.size).flatMap(([v, was]) => {
    const is = now.get(v) ?? new Map()
    const changed = [...new Set([...was.keys(), ...is.keys()])].filter((node) => was.get(node) !== is.get(node))
    return changed.length ? [`version ${v} works, its tree is history, and this would change ${changed.slice(0, 8).map((x) => `${x.n} «${x.title}»`).join(', ')}: use «change» or «drop» from version ${currentVersion(quiz) ?? 'N'}`] : []
  })
  if (rewritten.length) return { ok: false, refused: rewritten }
  const wrong = quizProblems(quiz)
  if (wrong.length > wrongBefore.length) return { ok: false, refused: wrong.filter((x) => !wrongBefore.includes(x)) }
  return { ok: true, quiz, said: said.map((line) => line()), wrong }
}

/** One line of the plan: what every version adds, grows and drops. */
export function planLine(quiz) {
  const { versions: list, total } = versionCounts(quiz)
  const branches = entries(quiz).length
  if (!list.some((c) => c.alive)) return `${branches} branches, no versions yet`
  return `${branches} branches · ${list.map((c, i) => `v${c.n} ${i ? `+${c.added}` : c.alive}${c.grown ? ` ↑${c.grown}` : ''}${c.dropped ? ` −${c.dropped}` : ''}`).join(' · ')} = ${total}`
}

const isMain = (() => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] ?? '') } catch { return false } })()
if (isMain) {
  const refuse = (lines) => { console.log(`===QUIZ_EDIT_REFUSED=== nothing is changed\n${lines.map((x) => `  ✗ ${x}`).join('\n')}`); process.exit(1) }
  const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'development-docs', 'product', 'quiz.json')
  let ops = null
  try { ops = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8')) } catch (e) { refuse([`the operations are not JSON: ${e.message}`]) }
  let quiz = null
  if (existsSync(file)) { try { quiz = JSON.parse(readFileSync(file, 'utf8')) } catch (e) { refuse([`quiz.json is not JSON: ${e.message}`]) } }
  const r = applyOps(quiz ?? EMPTY, ops)
  if (!r.ok) refuse(r.refused)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(`${file}.tmp`, JSON.stringify(r.quiz, null, 2) + '\n')
  renameSync(`${file}.tmp`, file)
  console.log([...r.said, `===QUIZ_EDIT_OK=== ${r.said.length} operation(s) · ${planLine(r.quiz)}`, ...(r.wrong.length ? [`${r.wrong.length} problem(s) were there before — npm run check:product`] : [])].join('\n'))
}
