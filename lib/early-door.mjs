// THE FIRST QUESTIONS OF A SCREEN, ASKED WITH ITS FIRST FRAME (core step 1013-2). ✗ 25 Dec 2026: the Mini App's home asked its doors only when all of
// its scripts had come and woken up — 1.7 s on a phone, while a door answers in 0.07 s; and three parts of it asked one door the same thing.
// A server widget prints a small inline start (`earlyStart`); the island takes that very answer (`askDoor`), whoever comes first or third.
export const YOUNG_MS = 3000
const EARLY_MS = 15_000

/** The inline script: asks every address at once and keeps the promises on the window. `day` — the door of a day, for today; `iso` — a door that is asked of today by its date: `?day=2026-12-26` (1015).
 *  Today and its midnights are counted by the page's clock (`self.__clock`, printed by the layout above; core step 1036-5), as `spanOf` and `monthsOf` of `clock-wall.mjs` count them: one address, or the island asks twice.
 *  @param {{ url: string, day?: boolean, iso?: boolean }[]} doors */
export function earlyStart(doors) {
  const js = JSON.stringify(doors).replace(/</g, '\\u003c')
  // @person — a page nobody told whose hour it is: its visitor's own device
  return `(function(){var w=window.__early=window.__early||{},c=(window.__clock||{}).turns||[[0,-new Date().getTimezoneOffset()]],L=c.length,t=Date.now(),o=c[0][1],i;`
    + 'for(i=1;i<L&&c[i][0]<=t;i++)o=c[i][1];'
    + 'function u(y,m,d){for(var a=Date.UTC(y,m,d),i=0,t;i<L;i++){t=a-c[i][1]*6e4;if(i&&t<c[i][0])return c[i][0]/1e3;if(i==L-1||t<c[i+1][0])return t/1e3}}'
    // @utc — the wall is already added
    + `var n=new Date(t+o*6e4),y=n.getUTCFullYear(),m=n.getUTCMonth(),d=n.getUTCDate();${js}.forEach(function(o){var a=o.day?o.url+"?from="+u(y,m,d)+"&to="+u(y,m,d+1)+"&mfrom="+u(y,m-1,1)+"&mto="+u(y,m+3,1):o.iso?o.url+"?day="+n.toISOString().slice(0,10):o.url;`
    + 'var p=fetch(a,{cache:"no-store"}).then(function(r){var c=performance.now();return r.json().then(function(b){return{ok:r.ok,status:r.status,body:b,came:c}})});p.catch(function(){});w[a]={at:Date.now(),got:p}})})()'
}

const kept = new Map(), asking = new Map()
const ask = (url) => fetch(url, { cache: 'no-store' }).then(async (r) => { const came = performance.now(); return { ok: r.ok, status: r.status, body: await r.json(), came } })

/** `{ ok, status, body, came }` of a door; `came` — when it came, by `performance.now()`: a moment inside the answer is older by what has run since (1036-4). One question for all who ask within a moment; `fresh` — ask again now (a refresh, after an act). */
export function askDoor(url, { fresh = false } = {}) {
  const now = Date.now(), had = kept.get(url), same = asking.get(url)
  if (fresh && same) return same // one event, one question: the person came back, and three parts of the screen ask at once
  if (!fresh && had && now - had.at < YOUNG_MS) return had.got
  const early = globalThis.window?.__early?.[url]
  if (early) delete window.__early[url]
  const got = !fresh && early && now - early.at < EARLY_MS ? early.got.catch(() => ask(url)) : ask(url)
  kept.set(url, { at: now, got })
  if (fresh) { asking.set(url, got); setTimeout(() => asking.delete(url)) }
  got.catch(() => { if (kept.get(url)?.got === got) kept.delete(url) })
  return got
}
