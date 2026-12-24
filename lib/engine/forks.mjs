// WHERE A MATTER GOES SEVERAL WAYS (core step 1011-5; Roma, 2026-12-24, Telegram 4129, 4141, 4151). A fork comes from an event whose action brought several ways — masters who answered, five
// excursions; each way is a BRANCH OF THE TALK (`chat_branches`, the one tree, any depth), with its own events, actions and forks inside. The person chooses, code does the rest.
// 🔒 A closed branch takes everything under it with it: its events are cancelled, what runs is stopped, its forks are closed — whoever closed it, the choice, a refusal or the person's own hand.
// 🔒 Whoever wrote to us never learns from silence: a branch closed on them is a debt (`told`), and the debt is thought over into a letter that waits for the person's yes.
import { AT_WORK, matesOf, TOOLS, wayLine } from './actions.mjs'
import { eventById, LIVE } from './events.mjs'
import { over } from './moves.mjs'

const CLOSED = new Set(['done', 'cancelled'])
/** So many ways a person can choose from; the whole list stands in the matter's history. */
export const WAYS = 8
export const byId = (list, id) => list.find((x) => x.id === id) ?? null
/** Closed itself or under a closed one. @param {any[]} all */
export function dead(all, id) {
  for (let b = byId(all, id), n = 0; b && n < 64; b = byId(all, b.parent), n++) if (!b.open) return true
  return false
}
/** «Петя · 60 € · 12.06 10:00» — a way on its button. @param {any} b */
export const lineOf = (b) => { const o = b.offer ?? {}; return wayLine({ title: b.title, price: o.price, when: o.when ?? ([o.day ? `${o.day.slice(8)}.${o.day.slice(5, 7)}` : '', o.at ?? ''].filter(Boolean).join(' ') || null) }) }
/** A name no other way of this fork has. */
const titled = (mine, title, address) => (mine.some((b) => b.title === title) ? `${title} (${address})` : title).slice(0, 120)

// ── the letters of one asking ──
/** Does it wait for several answers to choose from. */
export const many = (actions, a) => Boolean(TOOLS[a.tool]?.yes) && a.gives !== 'none' && matesOf(actions, a).reduce((n, x) => n + (x.input.to?.length ?? 0), 0) > 1
const waits = (actions, a) => matesOf(actions, a).some((x) => ['draft', 'ready'].includes(x.state) || AT_WORK.has(x.state))
export const forkOf = (forks, a) => forks.findLast((f) => f.event === a.event) ?? null

/** A fork: several ways found at once. `list` — { title, address?, party?, offer?, wrote? } */
export async function forkIn(h, file, a, text, list) {
  const fork = await h.fork(file, { branch: a.branch ?? null, event: a.event, action: a.id, goal: a.goal }), named = []
  for (const x of list.slice(0, WAYS)) named.push({ ...x, title: titled(named, x.title, x.party ?? named.length + 1), parties: x.party ? [x.title] : [] })
  await h.branchesOpen(file, fork, text, named)
  return fork
}
/** One more way of a fork that waits for its choice. → the branch */
export async function wayIn(h, file, fork, text, x) {
  const mine = (await h.branches(file.id)).filter((b) => b.fork === fork.id)
  return (await h.branchesOpen(file, fork, text, [{ ...x, title: titled(mine, x.title, x.party), parties: [x.title] }]))[0]
}

/** What may be chosen in a fork: its open ways; none is open — those that were not chosen and did not refuse. */
export function optionsOf(all, fork) {
  const mine = all.filter((b) => b.fork === fork.id && !b.refused), open = mine.filter((b) => b.open)
  return open.length ? open : mine
}
/** The fork that waits for the person's choice now, or null. */
export async function toChoose(h, file) {
  const forks = await h.forks(file.id)
  if (!forks.some((f) => f.state === 'open' && !f.chosen)) return null
  const all = await h.branches(file.id), actions = await h.actions(file.id)
  return forks.find((f) => f.state === 'open' && !f.chosen && !waits(actions, { event: f.event }) && optionsOf(all, f).length) ?? null
}

/** The way these words name in the matter's newest fork that has it: { fork, value } or null. 🔒 A name that is not there chooses nothing. */
export async function wayNamed(h, file, name) {
  const key = (v) => String(v ?? '').replace(/\s*\([^)]*@[^)]*\)\s*$/, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), want = key(name)
  if (!want) return null
  const all = await h.branches(file.id)
  for (const fork of (await h.forks(file.id)).filter((f) => !dead(all, f.branch)).reverse()) {
    if (want === 'all' && fork.state === 'open' && !fork.chosen && optionsOf(all, fork).length > 1) return { fork, value: 'all' }
    const b = all.find((x) => x.fork === fork.id && !x.refused && key(x.title) === want)
    if (b && fork.chosen !== b.id) return { fork, value: b.id }
  }
  return null
}

/** The person chose: a way, or all of them. The others are closed; what follows — the event, the letters to everybody who wrote — is thought over. → the ways chosen */
export async function choose(h, file, fork, value, { words = null, why = (t) => t } = {}) {
  const all = await h.branches(file.id), mine = all.filter((b) => b.fork === fork.id), wins = value === 'all' ? optionsOf(all, fork) : mine.filter((b) => b.id === value)
  if (!wins.length) return []
  const lost = mine.filter((b) => b.open && !wins.includes(b)), tell = lost.filter((b) => b.wrote && b.told !== 'no')
  for (const b of wins) { h.branchIs(file, b, 'open'); h.sideIs(b, { told: null, visit: null }) }
  for (const b of lost) { h.branchIs(file, b, 'closed', why(wins[0].title)); if (b.wrote) h.sideIs(b, { told: 'no' }) }
  h.forkIs(fork, value === 'all' && wins.length > 1 ? { state: 'open', chosen: 'all' } : { state: 'closed', chosen: wins[0].id })
  for (const [i, b] of wins.entries()) h.later(file, { kind: 'chosen', data: { fork: fork.id, branch: b.id, all: wins.length > 1, tell: i ? [] : tell.map((x) => x.id), ...(words ? { words: String(words).slice(0, 1000) } : {}) } })
  return wins
}

/** They do not take it (any more). The way that was chosen — the choice is open again, the others may be gone back to. → was it the chosen one */
export async function refused(h, file, b, why) {
  const fork = byId(await h.forks(file.id), b.fork), chosen = Boolean(b.open && fork && (fork.chosen === b.id || fork.chosen === 'all'))
  h.sideIs(b, { refused: true, told: 'no' })
  h.branchIs(file, b, 'closed', why)
  if (!chosen) return false
  const all = await h.branches(file.id)
  if (fork.chosen === 'all' && all.some((x) => x.fork === fork.id && x.open)) return false // the others still come
  h.forkIs(fork, optionsOf(all, fork).length ? { state: 'open', chosen: null, why: b.title } : { state: 'closed', chosen: null, why: b.title })
  return true
}

/** The event that fulfils a way: replaced by another — that one. */
const visitOf = (events, b) => { let e = eventById(events, b.visit); for (let n = 0; e?.next && n < 64; n++) e = eventById(events, e.next); return e }

/** Whatever happened in a matter: closed branches take what is in them along, one of all that were called has come — the others need not, and who must hear of it is owed a word. */
export async function settleForks(h, file, words = { off: (t) => t }) {
  const forks = await h.forks(file.id)
  if (!forks.length) return
  const all = await h.branches(file.id), events = await h.events(file.id)
  if (CLOSED.has(file.state)) { for (const f of forks) if (f.state === 'open') h.forkIs(f, { state: 'closed' }); return }
  for (const f of forks) {
    if (f.state !== 'open' || f.chosen !== 'all' || f.finish !== 'one') continue
    const mine = all.filter((b) => b.fork === f.id && b.open), came = mine.find((b) => visitOf(events, b)?.state === 'done')
    if (!came) continue
    h.forkIs(f, { state: 'closed', chosen: came.id })
    for (const b of mine) if (b !== came) h.branchIs(file, b, 'closed', words.off(came.title))
  }
  for (const f of forks) if (f.state === 'open' && dead(all, f.branch)) h.forkIs(f, { state: 'closed' })
  const gone = new Set(all.filter((b) => dead(all, b.id)).map((b) => b.id))
  for (const e of events) if (LIVE.has(e.state) && gone.has(e.branch)) await over(h, file, e, 'cancelled')
  const owed = all.filter((b) => gone.has(b.id) && b.wrote && b.told !== 'no')
  for (const b of owed) h.sideIs(b, { told: 'no' })
  if (owed.length) h.later(file, { kind: 'taken-back', data: { branches: owed.map((b) => b.id) } })
}

// ── what the planner is told ──
/** The line of the branches as its bench knows it. @param {any[]} forks @param {any[]} all */
export function waysLine(forks, all) {
  const say = (b) => {
    const f = byId(forks, b.fork), o = b.offer ?? {}, up = byId(all, b.parent)
    const now = !f ? (b.open ? 'open' : 'closed') : b.refused ? 'refused' : !b.open ? (b.wrote ? 'not chosen, wrote to us' : 'closed') : f.chosen === b.id || f.chosen === 'all' ? 'chosen' : 'open, waits for the person\'s choice'
    return `${b.title}${up ? ` (inside «${up.title}»)` : ''}${b.party ? ` (${b.party})` : ''}${o.price ? ` ${o.price}` : ''}${o.day ? `, ${o.day}${o.at ? ` ${o.at}` : ''}` : o.when ? `, ${o.when}` : ''}${o.needs ? `, needs: ${o.needs}` : ''} — ${now}`
  }
  return all.length ? all.slice(-20).map(say).join('; ') : ''
}
/** What has just happened, in words the planner knows. @param {{ kind: string, data: any }} f @param {any[]} all */
export function wayFact(f, all) {
  const d = f.data, b = byId(all, d.branch), who = (x) => `${x.title}${x.party ? ` (${x.party})` : ''}`, tell = (d.tell ?? d.branches ?? []).map((id) => byId(all, id)).filter(Boolean)
  if (f.kind === 'taken-back') return `these ways are closed: ${tell.map((x) => `${who(x)} — ${x.reason ?? 'closed by the person'}`).join('; ')}. They wrote to us and count on it. Each of them must be told it is off: a letter of its own to each, no visit any more, no other event.`
  const must = b?.wrote ? ` Everybody who wrote to us must be told, a letter of its own to each: ${who(b)} — yes${tell.length ? `; ${tell.map((x) => `${who(x)} — no, thank you`).join('; ')}` : ''}.` : ''
  return `the person chose ${b ? b.title : ''}${d.words ? `, in their words: «${d.words}»` : ''}.${d.all ? ` They called several to come on their own days; now it is only about ${b?.title}.` : ''}${must}`
}

/** Who must be written to after this fact: address ids, `yes` — whether they are told yes. @param {any[]} all */
export function mustTell(f, all) {
  const b = byId(all, f.data.branch), of = (x, yes) => ({ id: x.id, address: x.address, title: x.title, yes })
  return [...(f.kind === 'chosen' && b?.wrote ? [of(b, true)] : []), ...(f.data.tell ?? f.data.branches ?? []).map((id) => byId(all, id)).filter((x) => x?.wrote).map((x) => of(x, false))].filter((x) => x.address)
}
