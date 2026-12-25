// WHICH PAGES A MINI APP SCREEN LOADS AHEAD (core step 1013-3): nothing while it wakes; once it has been quiet — at most FEW links that stand in
// sight, one after another. A person who saves data gets none.
export const FEW = 4
export const QUIET_MS = 1500

/** The links to load, in the order they stand on the screen: in sight, each address once, never the screen itself. Pure. */
export function choose(links, { height, here }) {
  const out = []
  for (const l of [...links].sort((a, b) => a.top - b.top)) {
    if (out.length === FEW) break
    if (l.bottom <= 0 || l.top >= height || l.href === here || !l.href.startsWith('/') || out.some((x) => x.href === l.href)) continue
    out.push(l)
  }
  return out
}

const waiting = new Map() // the element of a link → { href, load }
let timer = null

function start() {
  timer = null
  if (document.hidden || navigator.connection?.saveData) return
  const links = [...waiting].map(([el, w]) => { const r = el.getBoundingClientRect(); return { ...w, top: r.top, bottom: r.bottom } })
  choose(links, { height: window.innerHeight, here: location.pathname }).forEach((l, i) => setTimeout(l.load, i * 250))
}

/** A link says it is on the screen; → how it says it is gone. The clock starts anew with every link that comes. */
export function ahead(el, href, load) {
  waiting.set(el, { href, load })
  const wait = () => { clearTimeout(timer); timer = setTimeout(start, QUIET_MS) }
  if (document.readyState === 'complete') wait()
  else window.addEventListener('load', wait, { once: true })
  return () => { waiting.delete(el); window.removeEventListener('load', wait) }
}
