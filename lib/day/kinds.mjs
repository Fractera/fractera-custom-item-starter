// WHAT KIND OF ACTIVITY A MATTER IS (core step 1009; Roma, 2026-12-23, Telegram 4067: «можно ли быть уверенным что он группирует дела согласно теории»).
// The node's engine of time and place judges a pair of activities by what each asks of a person — eyes, ears, words, hands, voice — and knows them
// by KIND, never by a title: a title stays in this element. Whoever reads the person's words names the kind (the router, the face, the secretary:
// `--what <kind>`), it is kept on the calendar's entry, and a matter without one is never judged. ✗ 2026-12-23: the node's vectors told the kind
// from a title right in 30 of 58 — so no code guesses it. The profiles themselves are the engine's (its door `kinds`); its `traffic` is a way of a road, nobody names it for a matter.
/** How long each usually takes, in minutes — where the person did not say: the engine's own numbers of 23 December 2026, an estimate, shown as one. */
const USUAL = { call: 15, 'video-call': 45, meeting: 60, visit: 45, company: 90, lesson: 60, children: 60, errand: 20, fetch: 10, event: 120, sport: 75, desk: 60, mail: 20, read: 30, listen: 40, music: 60, watch: 90, meal: 30, rest: 30, hands: 45, wait: 120, runs: 60, walk: 40, drive: 30, cycle: 30, ride: 40 }
export const KINDS = Object.keys(USUAL)
/** @param {unknown} what @returns {number | null} */
export const usualOf = (what) => (Object.hasOwn(USUAL, String(what)) ? USUAL[String(what)] : null)

/** How many of a matter's minutes they only sit and wait before it begins (Roma, 2026-12-23, Telegram 4088: «сам прием … 10 минут а всё остальное время я
 *  просижу в очереди») — or null: nothing said, or as long as the matter itself. @param {unknown} v @param {number | null} [minutes] the whole of it */
export const waitOf = (v, minutes = null) => { const n = Number(v); return v !== null && v !== undefined && v !== '' && Number.isInteger(n) && n >= 1 && n < (minutes ?? 1440) ? n : null }

/** Whose hour is not theirs alone — a doctor, a plane, a film, somebody else: it is told how to make it, moved only if the others agree. The engine's. */
const SETTLED = new Set(['video-call', 'meeting', 'visit', 'company', 'lesson', 'fetch', 'event', 'wait', 'ride'])
/** @param {unknown} what */
export const settledOf = (what) => SETTLED.has(String(what))

/** The kind as it is kept, or null — nothing said, or a word that is no kind. @param {unknown} v @returns {string | null} */
export function kindOf(v) {
  const k = String(v ?? '').trim().toLowerCase()
  return KINDS.includes(k) ? k : null
}
/** The list for an agent that named none of them. */
export const kindsLine = () => `--what: the kind of activity, one of ${KINDS.join(' · ')} — errand: a shop, a parcel, papers; visit: a doctor, a bank, a haircut; company: a dinner or a coffee with somebody, meal: eating alone; event: a concert, a film, a boat trip; fetch: people to meet or bring; hands: a repair, cooking, cleaning; desk: writing, planning, a search; mail: answering messages; wait: be there for somebody who comes; runs: goes without them`
