// WHAT KIND OF ACTIVITY A MATTER IS (core step 1009; Roma, 2026-12-23, Telegram 4067: «можно ли быть уверенным что он группирует дела согласно теории»).
// The node's engine of time and place judges a pair of activities by what each asks of a person — eyes, ears, words, hands, voice — and knows them
// by KIND, never by a title: a title stays in this element. Whoever reads the person's words names the kind (the router, the face, the secretary:
// `--what <kind>`), it is kept on the calendar's entry, and a matter without one is never judged. ✗ 2026-12-23: the node's vectors told the kind
// from a title right in 30 of 58 — so no code guesses it. The profiles themselves are the engine's (`GET /api/day/kinds`).
export const KINDS = ['call', 'video-call', 'meeting', 'visit', 'errand', 'desk', 'read', 'listen', 'music', 'watch', 'hands', 'sport', 'walk', 'meal', 'fetch', 'wait', 'runs', 'event', 'rest', 'lesson', 'drive', 'cycle', 'ride', 'children']

/** The kind as it is kept, or null — nothing said, or a word that is no kind. @param {unknown} v @returns {string | null} */
export function kindOf(v) {
  const k = String(v ?? '').trim().toLowerCase()
  return KINDS.includes(k) ? k : null
}
/** The list for an agent that named none of them. */
export const kindsLine = () => `--what: the kind of activity, one of ${KINDS.join(' · ')} — errand: a shop, a parcel, papers; visit: a doctor, a bank, a haircut; fetch: people to meet or bring; hands: a repair, cooking, cleaning; desk: writing, planning, a search; wait: be there for somebody who comes; runs: goes without them`
