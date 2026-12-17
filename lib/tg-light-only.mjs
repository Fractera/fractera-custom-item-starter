// A MATTER'S SCREEN IN THE MINI APP IS LIGHT ONLY (Roma, 2026-12-17, his screenshot through kub97: the title of «Заменить главный кран…»
// dark on the dark green talk, nearly unreadable — «тёмная тема в чате и делах строго запрещена»). The element's own dark theme is the class
// `dark` on <html> (its design's `.dark` tokens, Tailwind's `dark:`), set by the theme switch or the system: while a matter is open the
// class stays off — taken away now and every time something puts it back — and comes back when the matter closes. Telegram's dark theme
// is kept away by styles/globals.css (`data-tg-file`). Guard: scripts/check-tg-light.mjs.

/** Keep <html> light while a matter's screen is open; returns the function that gives the page its theme back. */
export function lightOnly(root = document.documentElement) {
  const had = root.classList.contains('dark')
  const strip = () => { if (root.classList.contains('dark')) root.classList.remove('dark') }
  strip()
  const watch = new MutationObserver(strip)
  watch.observe(root, { attributes: true, attributeFilter: ['class'] })
  return () => {
    watch.disconnect()
    if (had) root.classList.add('dark')
  }
}
