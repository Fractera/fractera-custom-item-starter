// THE FIRST QUESTIONS OF A SCREEN, ASKED WITH ITS FIRST FRAME (core step 1013-2). ✗ 25 Dec 2026: the Mini App's home asked its doors only when all of
// its scripts had come and woken up — 1.7 s on a phone, while a door answers in 0.07 s; and three parts of it asked one door the same thing.
// A server widget prints a small inline start (`earlyStart`); the island takes that very answer (`askDoor`), whoever comes first or third.
export const YOUNG_MS = 3000
const EARLY_MS = 15_000

/** The inline script: asks every address at once and keeps the promises on the window. `day` — the door of a day, for the person's own today (their
 *  clock is known only to the browser; the same spans as lib/day/shown.mjs `spanOf`, `monthsOf`). `iso` — a door that is asked of today by its date: `?day=2026-12-26` (1015). */
export function earlyStart(doors) {
  const js = JSON.stringify(doors).replace(/</g, '\\u003c')
  return `(function(){var w=window.__early=window.__early||{};function u(y,m,d){return Math.floor(new Date(y,m,d).getTime()/1000)}var n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=n.getDate();${js}.forEach(function(o){var a=o.day?o.url+"?from="+u(y,m,d)+"&to="+u(y,m,d+1)+"&mfrom="+u(y,m-1,1)+"&mto="+u(y,m+3,1):o.iso?o.url+"?day="+y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0"):o.url;var p=fetch(a,{cache:"no-store"}).then(function(r){var c=performance.now();return r.json().then(function(b){return{ok:r.ok,status:r.status,body:b,came:c}})});p.catch(function(){});w[a]={at:Date.now(),got:p}})})()`
}

const kept = new Map()
const ask = (url) => fetch(url, { cache: 'no-store' }).then(async (r) => { const came = performance.now(); return { ok: r.ok, status: r.status, body: await r.json(), came } })

/** `{ ok, status, body, came }` of a door; `came` — when it came, by `performance.now()`: a moment inside the answer is older by what has run since (1036-4). One question for all who ask within a moment; `fresh` — ask again now (a refresh, after an act). */
export function askDoor(url, { fresh = false } = {}) {
  const now = Date.now(), had = kept.get(url)
  if (!fresh && had && now - had.at < YOUNG_MS) return had.got
  const early = globalThis.window?.__early?.[url]
  if (early) delete window.__early[url]
  const got = !fresh && early && now - early.at < EARLY_MS ? early.got.catch(() => ask(url)) : ask(url)
  kept.set(url, { at: now, got })
  got.catch(() => { if (kept.get(url)?.got === got) kept.delete(url) })
  return got
}
