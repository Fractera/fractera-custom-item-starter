// WHO CHOSE A MATTER'S MODEL (node step 970-2; Roma, 2026-12-16, Telegram 1634 on the router: the person's choice is sacred — the
// router never changes it, so it must never be confused with the default). One rule for the three readers: the matter's field (client),
// the chat door that keeps the person's words, and every run started later — a clock, a press, the next words (`matterModel`).
// No imports: the field runs it in the browser.

export const MODELS = ['opus', 'sonnet', 'haiku']
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
/** `person` — they touched the picker (or kept a choice they once made); `default` — the field's own value, nobody chose. */
export const BY = ['person', 'default']
/** The field's default until the person chooses (972-8: the same as `.claude/launch-model.txt`). */
export const DEFAULT_MODEL = 'sonnet'

/**
 * The person's last choice in a matter's talk → `{ model, effort, by }`; nothing chosen yet → all null (the element's default).
 * A message kept before 970-2 carries no `by`: the field then sent its default with every message, so only a model other than the
 * default proves a hand on the picker — a bare Sonnet stays `default` (never a guess in the person's favour).
 * @param {{ metadata?: Record<string, unknown> | null }[]} rows the talk, oldest first
 * @returns {{ model: string | null, effort: string | null, by: 'person' | 'default' | null }}
 */
export function lastChoice(rows) {
  const last = [...(rows ?? [])].reverse().find((r) => String(r?.metadata?.author ?? '').startsWith('person:') && MODELS.includes(/** @type {string} */ (r.metadata?.model)))
  const m = last?.metadata
  if (!m) return { model: null, effort: null, by: null }
  const model = /** @type {string} */ (m.model)
  const effort = EFFORTS.includes(/** @type {string} */ (m.effort)) ? /** @type {string} */ (m.effort) : null
  const by = BY.includes(/** @type {string} */ (m.by)) ? /** @type {'person' | 'default'} */ (m.by) : model !== DEFAULT_MODEL ? 'person' : 'default'
  return { model, effort, by }
}

/** A `by` from outside (the field's request body) → one of BY, or null: the field never speaks for the router. */
export const byOf = (v) => (BY.includes(v) ? /** @type {'person' | 'default'} */ (v) : null)
/** Who chose a RUN's model — the core's ledger words (970-1): the person, the router (970-3: the face's hand-over), the default. */
export const RUN_BY = ['person', 'router', 'default']

/**
 * 970-4 (Roma 1634: «не нравится — подними модель», one tap): the next rung above the model an answer ran on — Haiku → Sonnet → Opus
 * high → Opus max; Opus max has none (null). A full model id (`claude-opus-…`) counts as its family; unknown → null (never a guess).
 * @param {{ model?: string | null, effort?: string | null }} run
 * @returns {{ model: 'sonnet' | 'opus', effort: string } | null}
 */
export function nextRung({ model, effort } = {}) {
  const fam = /(opus|sonnet|haiku)/.exec(String(model ?? '').toLowerCase())?.[1]
  if (fam === 'haiku') return { model: 'sonnet', effort: 'medium' }
  if (fam === 'sonnet') return { model: 'opus', effort: 'high' }
  if (fam === 'opus' && effort !== 'max') return { model: 'opus', effort: 'max' }
  return null
}

/** core step 993-6 (Roma, 2026-12-21, Telegram 3399: «Если была ранее выбрана хайку … показать sonnet и опус в один ряд второй линией, а
 *  если другая модель то показать другую комбинацию»): the two OTHER models of a run, weakest first — Opus on high, the others on medium. */
export function otherRungs({ model } = {}) {
  const fam = /(opus|sonnet|haiku)/.exec(String(model ?? '').toLowerCase())?.[1]
  if (!fam) return []
  return ['haiku', 'sonnet', 'opus'].filter((m) => m !== fam).map((m) => ({ model: m, effort: m === 'opus' ? 'high' : 'medium' }))
}

/** The rung in a link (`?up=opus-max`) and back; anything else → null. */
export const rungParam = (r) => `${r.model}-${r.effort}`
export function rungOf(param) {
  // core step 993-6 (Roma 3399): Haiku too — the person may ask the same again on any of the two other models, down as well as up
  const m = /^(haiku|sonnet|opus)-(low|medium|high|xhigh|max)$/.exec(String(param ?? ''))
  return m ? { model: m[1], effort: m[1] === 'opus' ? m[2] : 'medium' } : null
}
