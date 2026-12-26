// WHERE THE PERSON IS GOING inside the Mini App or the studio (core step 1013-4): a link says it at the press, the frame shows the screen's outline until
// the screen is here. ✗ 25 Dec 2026: `loading.tsx` never showed it — Next knows nothing of a page it has not loaded before the server answers, so on a
// slow network a press seemed to do nothing for as long as the answer took (measured with an answer held for 1.5 s).
export const SOON_MS = 120 // a screen that comes sooner never flashes an outline
export const GIVE_UP_MS = 8000 // no answer: the screen the person left stands again

const branchOf = (path) => /^(?:\/[a-z]{2}(?:-[A-Z][A-Za-z]{1,3})?)?\/(tg|design|browser|mail)(?=\/|$)/.exec(path)?.[1] ?? null

/** 1012-2, 1015: the browser and the mail open from the Mini App and lead back into it — the outline covers that way too. */
const NEAR = new Set(['tg browser', 'browser tg', 'tg mail', 'mail tg'])

/** Does this press lead to another screen of the same branch, or of the one beside it? `press` — the click event's own facts. Pure. */
export function leads(href, here, press = {}) {
  if (press.defaultPrevented || press.button || press.metaKey || press.ctrlKey || press.shiftKey || press.altKey || !href.startsWith('/')) return false
  const to = href.split(/[?#]/)[0].replace(/(.)\/$/, '$1'), at = here.replace(/(.)\/$/, '$1')
  const a = branchOf(at), b = branchOf(to)
  return to !== at && a !== null && b !== null && (a === b || NEAR.has(`${a} ${b}`))
}

const heard = new Set()
export const going = () => { for (const f of heard) f() }
/** @param {() => void} f @returns {() => void} */
export const onGoing = (f) => { heard.add(f); return () => { heard.delete(f) } }
