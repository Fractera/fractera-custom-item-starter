// Where Telegram's Back button leads (node step 840-4; core step 950-4) — one pure function for every branch that opens inside the Mini
// App: the Mini App itself (`/tg`) and the design studio (`/design`). Never `history.back()`: it does nothing when the screen was the
// first one opened (a chat button opens a screen directly).
//   - `home`  — the branch's own home; Back is hidden there unless `top` is given.
//   - `under` — `{ <screen>: <the screen it opens from> }`, read from the menu's `rows` (`tg/_data/menu.json`): «Ключи» lives at
//               `/tg/keys` but opens from «Настройки», so its Back leads to `/tg/settings`, not home.
//               A folder that has no screen of its own names the one its records open from: `{ letters: '/' }` — a letter leads to the branch's home (1015).
//               `'..'` — a screen that opens from outside the branch and must not fall back into its home: `{ connect: '..' }` — the mail that is not
//               connected yet sends its home here, so Back leads to the branch's `top`, never round in a circle (1015).
//   - `top`   — where Back leads from `home` itself: the studio's hub opens from «Строительство» of the Mini App.

const own = (map, key) => map !== null && typeof map === 'object' && Object.prototype.hasOwnProperty.call(map, key) && typeof map[key] === 'string' && map[key] !== ''

/** The address Back leads to from `path`.
 *  @param {string} path @param {string} home @param {Record<string, string>} [under] @param {string | null} [top] @returns {string} */
export function parentOf(path, home, under = {}, top = null) {
  if (path === home) return top || home
  if (typeof path !== 'string' || !path.startsWith(`${home}/`)) return home
  const up = path.slice(0, path.lastIndexOf('/')) || home
  const to = (screen) => (under[screen] === '/' ? home : under[screen] === '..' ? top || home : `${home}/${under[screen]}`)
  // a folder that IS a screen keeps its records («quiz/1» → «quiz»), whatever screen it opens from itself
  if (up !== home) return own(under, up.slice(home.length + 1)) && under[up.slice(home.length + 1)] === '/' ? home : up
  const screen = path.slice(home.length + 1)
  return own(under, screen) ? to(screen) : home
}

/** @type {{ path: string, feed: string } | null} */
let from = null
/** A feed opened this very screen (core step 1015, «Ждут вас»): Back from it returns to the feed, so whatever waits is decided one after another. One step, for this window alone, kept nowhere.
 *  @param {string} path @param {string} feed */
export const openedBy = (path, feed) => { from = { path, feed } }
/** The bridge tells every screen the person stands on: any third one ends it — the same screen opened from its own list walks its own way back. @param {string} path */
export const standsOn = (path) => { if (from && path !== from.path && path !== from.feed) from = null }
/** The feed that opened this screen, or null. @param {string} path @returns {string | null} */
export const feedOf = (path) => (from?.path === path ? from.feed : null)

/** Telegram's Back button shows on every screen but the branch's home — and there too when the home has a `top`.
 *  @param {string} path @param {string} home @param {string | null} [top] @returns {boolean} */
export const backVisible = (path, home, top = null) => path !== home || Boolean(top)
