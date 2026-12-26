// The work of the door POST /api/hq (core step 974-3; Roma, 2026-12-15, Telegram 1531: «не просто рекомендовал бы перейти а настойчиво
// требовал … и рисует кнопку перейти в личный штаб … чтобы у нас не было потерянных заданий»; 2026-12-19, 3002: «вся наша конструкции
// должна работать только через чат элемента Личный Штаб»). The core's main agent hands a matter of the person to these Projects itself,
// so nothing is typed twice and nothing is lost on the way; no model here, this element's agent is not woken:
//   { do: 'probe' }                                          → { ok, projects: true, map: { <group>: [[<item slug>, <its title>], …] } }
//   { do: 'find', words }                                   → { ok, files: [{ id, title, project, state }] } — at most 3, by meaning and words
//   { do: 'propose', project, title, text, choice, recommend } → { ok, id } — a PROPOSAL (972): the person's press in its start window
//                                                               («В работу / Позже / Обсудить / Удалить») bears the file or drops it
//   { do: 'account' }                                       → { ok, heard } — the Claude account of the browser was changed: this element's bot says whether it still answers (core step 1015,
//                                                               `lib/browser/moved.mjs`); answered at once, the check goes on by itself
// Only the core calls it (this element's own key) — 403 to a neighbour. A place is an existing <group>/<item> of the map: an item is a
// line of this element's code (it rides a commit), so this door never adds one.
import { find } from '../../../lib/projects/mirror.mjs'
import { proposeMatter } from '../../../lib/projects/choices.mjs'

const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const refuse = (status, error, reason) => ({ status, body: { error, reason } })

/** @param {any} input @param {{ kind: string, id?: string } | null | undefined} caller
 *  @param {{ sql?: (text: string, params?: unknown[]) => Promise<Record<string, any>[]>, ask?: Function, map?: () => Record<string, Array<[string, string]>>, moved?: () => Promise<any> }} [deps] */
export async function handle(input, caller, { sql, ask, map = () => ({}), moved } = {}) {
  if (caller?.kind !== 'node') return refuse(403, 'forbidden', 'only the core hands matters to these Projects')
  const act = input && typeof input === 'object' ? input.do : null
  if (act === 'probe') return { status: 200, body: { ok: true, projects: true, map: map() } }
  if (act === 'find') {
    const words = clip(input.words, 300)
    if (!words) return refuse(400, 'bad_request', 'find needs the person\'s words')
    const r = await find({ sql, ask, text: words, limit: 3 })
    const files = r.candidates.map((c) => ({ id: c.thread.id, title: c.thread.title, project: c.thread.project, state: c.thread.state }))
    return { status: 200, body: { ok: true, files, ...(r.graph === 'ok' ? {} : { by: 'words' }) } }
  }
  if (act === 'propose') {
    const [group, item] = String(input.project ?? '').split('/')
    if (!(map()[group] ?? []).some(([slug]) => slug === item)) return refuse(422, 'no-place', `no item «${clip(input.project, 80)}» in these Projects — take one of probe's map`)
    const r = await proposeMatter(sql, { project: `${group}/${item}`, title: input.title, text: input.text, retold: input.choice, recommend: input.recommend })
    if (r.error) return refuse(422, 'refused', r.error)
    return { status: 200, body: { ok: true, id: r.id } }
  }
  if (act === 'account' && moved) {
    void moved().catch(() => {})
    return { status: 200, body: { ok: true, heard: true } }
  }
  return refuse(400, 'bad_request', 'do is probe | find | propose | account')
}
