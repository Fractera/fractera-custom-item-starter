// Where Telegram's Back button leads (node step 840-4; core step 950-4) — one pure function for every branch that opens inside the Mini
// App: the Mini App itself (`/tg`) and the design studio (`/design`). Never `history.back()`: it does nothing when the screen was the
// first one opened (a chat button opens a screen directly).
//   - `home`  — the branch's own home; Back is hidden there unless `top` is given.
//   - `under` — `{ <screen>: <the screen it opens from> }`, read from the menu's `rows` (`tg/_data/menu.json`): «Ключи» lives at
//               `/tg/keys` but opens from «Настройки», so its Back leads to `/tg/settings`, not home.
//   - `top`   — where Back leads from `home` itself: the studio's hub opens from «Строительство» of the Mini App.

const own = (map, key) => map !== null && typeof map === 'object' && Object.prototype.hasOwnProperty.call(map, key) && typeof map[key] === 'string' && map[key] !== ''

/** The address Back leads to from `path`.
 *  @param {string} path @param {string} home @param {Record<string, string>} [under] @param {string | null} [top] @returns {string} */
export function parentOf(path, home, under = {}, top = null) {
  if (path === home) return top || home
  if (typeof path !== 'string' || !path.startsWith(`${home}/`)) return home
  const up = path.slice(0, path.lastIndexOf('/')) || home
  if (up !== home) return up
  const screen = path.slice(home.length + 1)
  return own(under, screen) ? `${home}/${under[screen]}` : home
}

/** Telegram's Back button shows on every screen but the branch's home — and there too when the home has a `top`.
 *  @param {string} path @param {string} home @param {string | null} [top] @returns {boolean} */
export const backVisible = (path, home, top = null) => path !== home || Boolean(top)
