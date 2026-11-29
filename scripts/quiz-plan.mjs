// THE PRODUCT GROWS BY VERSIONS (core step 871; Roma 2026-11-29: «Каждая ветка получает не только свой номер но и версию в которой она
// должна появиться по плану а потом эта версия обновляется … приступать к разработке большого дерева нам нельзя … запустить … на
// минимальных жизнеспособных стадиях от тестировать и на основе теста внести корректировки во все следующие деревья … дерево должно
// быть … граф?»).
//
// ONE TREE, MANY VERSIONS. `quiz.json` holds one tree, the final plan. A version of the product is a stage (`stages[].n`); its tree is
// COMPUTED from the branches and never copied, so a correction made once is in every later tree at the same moment. A branch says:
//   v       the version it first appears in, whole; or instead
//   grows   it starts simpler: [{ v, a, needs? }, …, { v }] — what it is from each version on. The last entry has no `a`: from there on
//           the branch is its own answer (`a`) and needs what `needs` says
//           (neither: it comes with its parent, in the version where the parent becomes whole)
//   gone    the version from which it is no more — a test refuted it; the earlier trees keep it
//   key     four letters or digits, only on a branch something points at: a number follows the place and shifts, a key never does
//   needs   the keys of the branches it cannot work without — the edges that make the tree a graph
//   why     the proofs (`P-NN`) whose result changed its plan
// A version says what it must PROVE: `proofs` [{ id "P-NN", text, about: [keys], result?: "confirmed" | "refuted", date?, said?, effect? }].
//
// 🔒 ONE SOURCE. This file lives in the core (lib/web4-items/quiz-plan.mjs); both element templates carry a byte copy (scripts/quiz-plan.mjs).
// `quiz-plan.test.mjs` of the core compares them where the workshops are. No imports: it runs in Node, on the server and in the browser.

export const KEY = /^[a-z0-9]{4}$/
export const PROOF = /^P-\d{2,}$/
/** A tree this big is never built at once: check:product asks for its versions before the first step. */
export const BIG_TREE = 10

/**
 * @typedef {{ v: number, a?: string, needs?: string[] }} GrowthEntry
 * @typedef {{ id: string, text: string, about?: string[], result?: string, date?: string, said?: string, effect?: string }} Proof
 * @typedef {{ n?: string, title?: string, q?: string, a?: string, mark?: string, key?: string, v?: number | null, grows?: GrowthEntry[],
 *   gone?: number | null, needs?: string[], why?: string[], children?: PlanNode[] }} PlanNode
 * @typedef {{ n: number, name?: string, works?: string, ready?: string, status?: string, confirmed?: unknown, done?: unknown, proofs?: Proof[] }} PlanStage
 * @typedef {{ tree?: PlanNode[], stages?: PlanStage[] }} PlanQuiz
 * @typedef {{ v: number, a: string, needs: string[], whole: boolean }} Form
 * @typedef {{ node: PlanNode, parent: Entry | null, level: number, forms: Form[], first: number | null, full: number | null, gone: number | null }} Entry
 * @typedef {"new" | "grown" | "same"} Change
 * @typedef {{ n: string, key: string, title: string, q: string, mark: string, text: string, before: string, whole: boolean, change: Change,
 *   path: number[], needs: string[], why: string[], children: VersionNode[] }} VersionNode
 * @typedef {{ n: number, added: number, grown: number, dropped: number, alive: number }} VersionCount
 */

const whole = (v) => (Number.isInteger(v) ? v : null)
const text = (v) => (typeof v === 'string' ? v : '')
const filled = (v) => typeof v === 'string' && v.trim() !== ''
const keys = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [])
const listOf = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [])

/** The forms a branch goes through, ascending; empty while it has no version. `full` of the parent is what a branch without its own takes. */
function formsOf(node, parentFull) {
  const own = { a: text(node.a), needs: keys(node.needs), whole: true }
  const grows = listOf(node.grows)
  if (grows.length) {
    return grows.filter((g) => whole(g.v) !== null).map((g, i, all) => (i === all.length - 1 ? { v: g.v, ...own } : { v: g.v, a: text(g.a), needs: keys(g.needs), whole: false }))
  }
  const v = whole(node.v) ?? parentFull
  return v === null ? [] : [{ v, ...own }]
}

/** Every branch in reading order with its forms, the version it appears in (`first`), becomes whole (`full`) and leaves (`gone`).
 * @param {PlanQuiz | null | undefined} quiz
 * @returns {Entry[]} */
export function entries(quiz) {
  /** @type {Entry[]} */
  const out = []
  const walk = (nodes, parent, level) => {
    for (const node of listOf(nodes)) {
      const forms = formsOf(node, parent ? parent.full : null)
      const ends = [whole(node.gone), parent ? parent.gone : null].filter((x) => x !== null)
      const entry = { node, parent, level, forms, first: forms[0]?.v ?? null, full: forms.at(-1)?.v ?? null, gone: ends.length ? Math.min(...ends) : null }
      out.push(entry)
      walk(node.children, entry, level + 1)
    }
  }
  walk(quiz?.tree, null, 1)
  return out
}

/** Is the branch in the tree of version `v`? A branch never outlives or precedes its parent.
 * @param {Entry} e @param {number} v @returns {boolean} */
export function aliveIn(e, v) {
  return e.first !== null && e.first <= v && (e.gone === null || v < e.gone) && (!e.parent || aliveIn(e.parent, v))
}

/** What the branch is in version `v`, or null when it is not there.
 * @param {Entry} e @param {number} v @returns {Form | null} */
export function formIn(e, v) {
  return aliveIn(e, v) ? e.forms.findLast((f) => f.v <= v) ?? null : null
}

/** How version `v` changed it. @param {Entry} e @param {number} v @returns {Change} */
export function changeIn(e, v) {
  if (e.first === v) return 'new'
  return e.forms.some((f) => f.v === v) ? 'grown' : 'same'
}

/** The versions of the product, in order. @param {PlanQuiz | null | undefined} quiz @returns {PlanStage[]} */
export const versions = (quiz) => listOf(quiz?.stages).filter((s) => whole(s.n) !== null)

/** The version being built now: the first the person has not called working; null — none, or all work.
 * @param {PlanQuiz | null | undefined} quiz @returns {number | null} */
export const currentVersion = (quiz) => versions(quiz).find((s) => !s.done)?.n ?? null

/** Has the second phase begun — does any branch name its version? @param {PlanQuiz | null | undefined} quiz */
export const isPlanned = (quiz) => entries(quiz).some((e) => whole(e.node.v) !== null || listOf(e.node.grows).length > 0)

/** The tree of version `v`: only what lives there, each branch as it is there and how it changed. `null` — the whole plan as it is written,
 * dropped and unplanned branches too.
 * @param {PlanQuiz | null | undefined} quiz @param {number | null} v @returns {VersionNode[]} */
export function versionTree(quiz, v) {
  /** @type {Map<Entry | null, VersionNode[]>} */
  const lists = new Map([[null, []]])
  for (const e of entries(quiz)) {
    const form = v === null ? e.forms.at(-1) ?? null : formIn(e, v)
    const into = lists.get(e.parent)
    if (!into || (v !== null && !form)) continue
    const change = v === null ? 'same' : changeIn(e, v)
    /** @type {VersionNode[]} */
    const children = []
    into.push({
      n: text(e.node.n), key: text(e.node.key), title: text(e.node.title), q: text(e.node.q), mark: text(e.node.mark),
      text: form ? form.a : text(e.node.a),
      before: change === 'grown' ? e.forms.findLast((f) => f.v < /** @type {number} */ (v))?.a ?? '' : '',
      whole: form ? form.whole : true, change, path: e.forms.map((f) => f.v), needs: form ? form.needs : keys(e.node.needs), why: keys(e.node.why), children,
    })
    lists.set(e, children)
  }
  return lists.get(null) ?? []
}

/** How many branches each version adds, grows, drops and holds; `total` — the final tree's.
 * @param {PlanQuiz | null | undefined} quiz @returns {{ versions: VersionCount[], total: number, unplanned: number }} */
export function versionCounts(quiz) {
  const all = entries(quiz)
  const ns = versions(quiz).map((s) => s.n)
  const list = ns.map((n, i) => {
    const alive = all.filter((e) => aliveIn(e, n))
    return {
      n,
      added: alive.filter((e) => changeIn(e, n) === 'new').length,
      grown: alive.filter((e) => changeIn(e, n) === 'grown').length,
      dropped: i === 0 ? 0 : all.filter((e) => aliveIn(e, ns[i - 1]) && !aliveIn(e, n)).length,
      alive: alive.length,
    }
  })
  return { versions: list, total: list.at(-1)?.alive ?? 0, unplanned: all.filter((e) => e.first === null).length }
}

/** The branches by their keys. @param {Entry[]} all @returns {Map<string, Entry>} */
export const byKey = (all) => new Map(all.filter((e) => filled(e.node.key)).map((e) => [text(e.node.key), e]))

const within = (e, other) => { for (let p = e.parent; p; p = p.parent) if (p === other) return true; return false }
const label = (e) => `${text(e.node.n)} «${text(e.node.title)}»`

/** Needs that run in a circle INSIDE one version: across versions a whole form may stand on an early form of the other. */
function circles(all, map) {
  const id = new Map(all.map((e, i) => [e, i]))
  const state = new Map()
  const out = []
  const visit = (e, i, trail) => {
    const at = `${id.get(e)}:${i}`
    if (state.get(at) === 'done') return
    if (state.get(at) === 'open') {
      const loop = trail.slice(trail.findIndex((t) => t.at === at))
      out.push(`needs run in a circle in version ${e.forms[i].v}: ${[...loop.map((t) => text(t.e.node.n)), text(e.node.n)].join(' → ')}`)
      return
    }
    state.set(at, 'open')
    const next = [...trail, { at, e }]
    for (const key of e.forms[i].needs) {
      const other = map.get(key)
      const j = other ? other.forms.findLastIndex((f) => f.v <= e.forms[i].v) : -1
      if (other && j >= 0) visit(other, j, next)
    }
    if (i > 0) visit(e, i - 1, next)
    state.set(at, 'done')
  }
  for (const e of all) e.forms.forEach((_, i) => visit(e, i, []))
  return [...new Set(out)]
}

/** What is WRONG in the plan, in words — empty when it can work. A quiz without versions and without proofs is never wrong here.
 * @param {PlanQuiz | null | undefined} quiz @returns {string[]} */
export function planProblems(quiz) {
  const out = []
  const all = entries(quiz)
  const stages = versions(quiz)
  const ns = new Set(stages.map((s) => s.n))
  const last = stages.length ? Math.max(...ns) : null
  const map = byKey(all)
  const proofs = new Set(stages.flatMap((s) => listOf(s.proofs)).map((p) => p.id))

  const seen = new Set()
  for (const e of all) {
    const { node } = e
    const where = `tree ${text(node.n)}`
    const named = (v, what) => { if (whole(v) === null || !ns.has(v)) out.push(`${where} — ${what} ${JSON.stringify(v)} is not a version of the product (versions: ${[...ns].join(', ') || 'none yet'})`) }
    if (node.key !== undefined) {
      if (!KEY.test(text(node.key))) out.push(`${where} — its key «${node.key}» is four small letters or digits`)
      else if (seen.has(node.key)) out.push(`${where} — the key ${node.key} is used twice`)
      seen.add(node.key)
    }
    if (node.v !== undefined && node.v !== null) named(node.v, 'v')
    if (node.grows !== undefined) {
      const grows = listOf(node.grows)
      if (node.v !== undefined && node.v !== null) out.push(`${where} — «v» and «grows» at once: a branch that starts simpler has only «grows»`)
      if (!Array.isArray(node.grows) || grows.length < 2 || grows.length !== node.grows.length) out.push(`${where} — «grows» lists at least two versions; a branch that appears whole has «v»`)
      grows.forEach((g, i) => {
        named(g.v, 'grows: version')
        if (i > 0 && !(g.v > grows[i - 1].v)) out.push(`${where} — «grows» goes up: version ${g.v} after version ${grows[i - 1].v}`)
        if (i < grows.length - 1 && !filled(g.a)) out.push(`${where} — version ${g.v} of «grows» does not say what the branch is there`)
        if (i === grows.length - 1 && filled(g.a)) out.push(`${where} — the last entry of «grows» has no «a»: from version ${g.v} on the branch is its own answer`)
      })
    }
    if (node.gone !== undefined && node.gone !== null) {
      named(node.gone, 'gone')
      if (e.first === null || !(node.gone > e.first)) out.push(`${where} — gone from version ${node.gone}, but it ${e.first === null ? 'never appears' : `appears only in version ${e.first}`}: a branch that never lived is removed`)
    }
    if (e.parent && e.first !== null && (e.parent.first === null || e.first < e.parent.first)) {
      out.push(`${where} — appears in version ${e.first}, before its parent ${text(e.parent.node.n)} (${e.parent.first === null ? 'no version' : `version ${e.parent.first}`})`)
    }
    for (const id of keys(node.why)) if (!proofs.has(id)) out.push(`${where} — its plan was changed by ${id}, which no version has`)

    const simpler = listOf(node.grows).slice(0, -1).flatMap((g) => keys(g.needs))
    for (const key of new Set([...keys(node.needs), ...simpler])) {
      const other = map.get(key)
      if (!other) out.push(`${where} — needs «${key}», which is no branch of the tree`)
      else if (other === e) out.push(`${where} — needs itself`)
      else if (within(e, other) || within(other, e)) out.push(`${where} — needs ${text(other.node.n)}, its own ${within(e, other) ? 'parent' : 'part'}: the tree says that already`)
    }
    e.forms.forEach((f, i) => {
      // A form lives until the next one, or until the branch leaves, or to the last version.
      const ends = Math.min(e.forms[i + 1]?.v ?? Infinity, e.gone ?? Infinity, last === null ? Infinity : last + 1)
      for (const key of f.needs) {
        const other = map.get(key)
        if (!other || other === e || ends <= f.v) continue
        if (other.first === null) out.push(`${where} — in version ${f.v} it needs ${label(other)}, which has no version`)
        else if (other.first > f.v) out.push(`${where} — in version ${f.v} it needs ${label(other)}, which appears only in version ${other.first}: move one of them, or let ${text(node.n)} start simpler («grows»)`)
        else if (other.gone !== null && other.gone < ends) out.push(`${where} — it needs ${label(other)}, which is gone from version ${other.gone}: name what replaces it`)
      }
    })
  }
  out.push(...circles(all, map))

  const ids = new Set()
  const current = currentVersion(quiz)
  const planned = isPlanned(quiz)
  const counts = new Map(versionCounts(quiz).versions.map((c) => [c.n, c]))
  for (const s of stages) {
    const list = listOf(s.proofs)
    for (const p of list) {
      const where = `version ${s.n}, proof ${p.id ?? '(no number)'}`
      if (!PROOF.test(text(p.id))) out.push(`${where} — numbered P-NN`)
      else if (ids.has(p.id)) out.push(`${where} — the number is used twice`)
      ids.add(p.id)
      if (!filled(p.text)) out.push(`${where} — does not say what must be proven`)
      for (const key of keys(p.about)) if (!map.has(key)) out.push(`${where} — is about «${key}», which is no branch of the tree`)
      if (p.result === undefined) continue
      if (p.result !== 'confirmed' && p.result !== 'refuted') out.push(`${where} — its result is «confirmed» or «refuted», not «${p.result}»`)
      if (!filled(p.date) || !filled(p.said)) out.push(`${where} — a result without its date and the person's words`)
      if (p.result === 'refuted' && !filled(p.effect)) out.push(`${where} — refuted, and nothing says what it changes in the later versions («effect»; nothing — say why)`)
      if (current !== null && s.n > current) out.push(`${where} — has a result before version ${current} is called working`)
    }
    if (s.done && list.some((p) => p.result === undefined)) out.push(`version ${s.n} — called working while ${list.filter((p) => p.result === undefined).map((p) => p.id).join(', ')} has no result`)
    if (planned && s.status === 'confirmed' && !s.done) {
      if (!list.length) out.push(`version ${s.n} — confirmed, but it proves nothing («proofs»)`)
      const c = counts.get(s.n)
      if (c && c.added + c.grown + c.dropped === 0) out.push(`version ${s.n} — confirmed, but it changes no branch`)
    }
  }
  return out
}

/** What is still MISSING before anything is built — never an error while the plan is being made.
 * @param {PlanQuiz | null | undefined} quiz @returns {string[]} */
export function planGaps(quiz) {
  const all = entries(quiz)
  if (!all.length) return []
  if (!isPlanned(quiz)) return ['the tree is not cut into versions yet']
  const out = []
  const free = all.filter((e) => e.first === null && (!e.parent || e.parent.first !== null)).map((e) => text(e.node.n))
  if (free.length) out.push(`no version yet: ${free.join(', ')}`)
  const counts = versionCounts(quiz).versions
  for (const c of counts) if (c.added + c.grown + c.dropped === 0) out.push(`version ${c.n} changes no branch`)
  for (const s of versions(quiz)) if (!s.done && !listOf(s.proofs).length) out.push(`version ${s.n} does not say what it must prove`)
  if (all.length >= BIG_TREE && counts.length < 2) out.push('the whole tree is one version: the first is the smallest thing that proves the idea')
  return out
}

/** A cut that looks wrong — advice, never a refusal. A version is a WIDE slice with a use of its own (Roma 2026-11-29: «искать более
 * широкие решения … на первом варианте вообще платить не надо … в другом срезе … статических страниц в поисковом трафике»): a branch is
 * left out whole before any branch is made simpler, the first slice is very small, and a large one may hold another that works by itself.
 * @param {PlanQuiz | null | undefined} quiz @returns {string[]} */
export function planNotes(quiz) {
  const { versions: list, total } = versionCounts(quiz)
  if (!isPlanned(quiz) || total < 2 * BIG_TREE) return []
  const limit = (share) => Math.max(BIG_TREE, Math.round(total * share))
  const out = list.flatMap((c, i) => {
    const size = c.added + c.grown
    if (i === 0) return c.alive > limit(0.2) ? [`version ${c.n} holds ${c.alive} of ${total} branches: the first is the smallest slice that works by itself and proves the idea`] : []
    return size > limit(0.4) ? [`version ${c.n} changes ${size} branches at once: is there a slice inside it that works by itself?`] : []
  })
  const simpler = entries(quiz).filter((e) => e.forms.length > 1).length
  if (simpler > limit(0.1)) out.push(`${simpler} branches start simpler: cut wider — leave whole branches out of the early versions`)
  return out
}

/** What version `v` does without — the modules (level 1) that live in the final tree and are not in it yet.
 * @param {PlanQuiz | null | undefined} quiz @param {number} v @returns {{ n: string, title: string, from: number | null }[]} */
export function without(quiz, v) {
  const last = versions(quiz).at(-1)?.n ?? v
  return entries(quiz).filter((e) => e.level === 1 && !aliveIn(e, v) && aliveIn(e, last) && (e.first ?? 0) > v)
    .map((e) => ({ n: text(e.node.n), title: text(e.node.title), from: e.first }))
}
