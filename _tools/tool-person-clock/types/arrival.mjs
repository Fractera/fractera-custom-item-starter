// @local — «has this device come from elsewhere», of the tool `tool-person-clock` (core step 1036-6; Roma, 2026-12-29, Telegram 5901, 6053: «когда пользователь открывает Личный Штаб … должно происходить сравнение»). At every
// opening the device lays what it says of itself now — the zone it names, an hour set by hand — beside what it said at its last opening here. The same: the clock's door is asked as always, nothing more is sent. Something else:
// it tells the door, once for the whole window, and what the door says to that is the clock its screens draw. Pure: the network, the store and the device come from outside (`client/device.client.ts`).
// 🔒 The device remembers only what the door has taken: a word lost on the way is said again at the next opening.

/** @typedef {{ tz: string, off: number, own: number }} Says — the zone the device names, how far the hour it SHOWS stands from Greenwich, and how far the hour of that zone does, minutes */
/** @template T
 *  @typedef {{ ask: (fresh: boolean) => Promise<T>, device: (answer: T) => Says | null, tell: (body: { phone: { tz: string, off: number }, before: string | null }) => Promise<{ answer: T, place: string | null } | null>, read: () => string | null, write: (text: string) => void }} Io — `device` is null when the door said nothing to count by; `tell` is null when the word was lost; `place` — where the door took the device to stand */

/** What a device says of itself, in one word: «Europe/Madrid», and with an hour set by hand «Europe/Madrid -60». @param {Says} d */
export const saysOf = ({ tz, off, own }) => (off === own ? tz : `${tz} ${off - own}`)

/** @param {string | null} text @returns {{ says: string, place: string | null } | null} */
function heldIn(text) {
  try {
    const h = JSON.parse(text ?? '')
    return typeof h?.says === 'string' ? { says: h.says, place: typeof h.place === 'string' ? h.place : null } : null
  } catch { return null }
}

/** The clock's door as this device asks it. Whoever asked before the device said its word, and was answered after it, is given what came of it. @template T @param {Io<T>} io @returns {(fresh: boolean) => Promise<T>} */
export function arrivals({ ask, device, tell, read, write }) {
  /** @type {{ says: string, place: string | null } | null} */
  let mine = null // a device whose store is closed remembers for as long as its window lives
  /** @type {Promise<T | null> | null} */
  let telling = null
  /** @type {{ at: number, answer: T } | null} */
  let told = null
  let turn = 0
  return async (fresh) => {
    const began = ++turn, answer = await ask(fresh)
    if (told && told.at > began) return told.answer
    const d = device(answer), held = heldIn(read()) ?? mine
    if (!d || held?.says === saysOf(d)) return answer
    telling ??= tell({ phone: { tz: d.tz, off: d.off }, before: held?.place ?? null }).then((r) => {
      if (!r) return null
      mine = { says: saysOf(d), place: r.place }
      write(JSON.stringify(mine))
      told = { at: ++turn, answer: r.answer }
      return r.answer
    }).finally(() => { telling = null })
    return (await telling) ?? answer
  }
}
