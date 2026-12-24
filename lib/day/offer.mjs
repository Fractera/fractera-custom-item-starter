// THE DAY MADE LIGHTER (core step 1009, line 4; Roma, 2026-12-23, Telegram 4069 «полный цикл планирования», 4084 to the still of the card: «Хорошо пусть так»).
// The node's engine of time and place looks at the whole day and proposes: matters of one trip, another thing beside a queue, a road or a wait, calls in a
// row. It proposes and moves nothing: the person presses, code moves the calendar (`plan.mjs`). His own case (4088): two hours at a doctor's, ten minutes of
// them the doctor — the mockups and the candidates go into the queue.
// 🔒 What leaves this element: points, hours, kinds, how the person goes (`shapes.mjs`). What may move: a matter of theirs that stands once, at an hour still
// ahead; whose hour is agreed with others the engine knows by its kind, and one they once left where it stands is told so.
import { createHash } from 'node:crypto'
import { countDay } from '../maps/engine.mjs'
import { ASSUMED_MINUTES } from '../projects/where.mjs'
import { AWAKE } from './fit.mjs'
import { settledOf, usualOf } from './kinds.mjs'
import { isQueue, MOST, numberOf, partOf, shapesOf } from './shapes.mjs'
import { frameOf, iso, unix } from './ways.mjs'

/** @typedef {{ kind: 'queue' | 'wait' | 'with', entry: string, title: string, from: number, to: number, till: number, place: string | null } | { kind: 'way', entry: string | null, title: string | null, from: number | null, to: number | null, till: number | null, place: string | null, minutes: number | null }} Host
 *   what another thing lies beside: `queue` — the waiting inside a matter, till its turn; `wait` — a matter that is waiting itself; `with` — any other; `way` — a road, `title` its end, null — home */
/** @typedef {{ entry: string, title: string, place: string | null, from: number, to: number, was: number | null, moved: boolean, host: Host | null }} OfferRow `was` — the hour it stood at, null — it had none */
/** @typedef {{ key: string, kind: 'route' | 'stay' | 'bundle' | 'series', rows: OfferRow[], host: Host | null, calls: boolean, road: { before: number, after: number }, home: boolean }} Offer
 *   `key` — its own name in this element, by which a refused one is known again; `rows` — everybody in it by the hour, those that stay too; `calls` — nothing but talks by phone; `home` — the road before counts a way home between two matters */

/** How long one with no hour takes: as the person said; else as such things usually do, and half of that still makes sense — a guess of ours must not keep a matter out. */
const lastsFor = (m) => { if (m.minutes) return { minutes: m.minutes }; const usual = usualOf(m.what) ?? ASSUMED_MINUTES; return { minutes: usual, least: Math.max(5, Math.round(usual / 2)) } }
/** 🔒 Never the engine's id: that one is made of the numbers of one question, and the next question numbers the day anew. ✗ 2026-12-24, the bench: the mockups taken,
 *  the candidates came under the very same id and were held for refused. Here — what moves, who is in it, beside what. */
const keyOf = (kind, moved, group, host) => createHash('sha256').update(JSON.stringify([kind, [...moved].sort(), [...group].sort(), host && [host.kind, host.entry]])).digest('hex').slice(0, 24)

/**
 * The first proposal for this day nobody refused. Pure over the engine's answer.
 * @param {{ rows: Record<string, any>[], timeless: Record<string, any>[], q: Parameters<typeof frameOf>[0] & { now: number } }} day (`dayHeld`)
 * @param {{ refused?: Set<string>, held?: Set<string> }} [said] `refused` — the proposals they left; `held` — the entries they left where they stand
 * @param {{ day?: typeof countDay }} [io] @returns {Promise<{ ok: true, offer: Offer | null } | { ok: false, away: 'none' | 'silent' }>}
 */
export async function offerIn({ rows, timeless, q }, { refused = new Set(), held = new Set() } = {}, { day = countDay } = {}) {
  // a day was named and no hour: the first to be laid somewhere — but a doctor's hour is the doctor's
  const free = timeless.filter((m) => m.entry && !m.check && !m.done && !m.fixed && (m.point || m.what) && !settledOf(m.what))
  const all = [...partOf(rows, q.now), ...free]
  if (all.length < 2) return { ok: true, offer: null }
  const stands = (m) => m.fixed || m.done || m.from <= q.now || held.has(m.entry)
  const today = q.now >= q.from && q.now < q.from + 86_400
  const a = await day({
    ...frameOf(q), ...(today ? { now: iso(q.now) } : {}), awake: AWAKE, propose: true,
    matters: all.flatMap((m, i) => (m.from === undefined
      ? [{ id: String(i), ...(m.point ? { place: m.point } : {}), ...(m.what ? { what: m.what } : {}), ...lastsFor(m) }]
      : shapesOf(m, i, stands(m) || m.wait ? { settled: true } : {}))).slice(0, MOST),
  })
  if (!a.ok || !Array.isArray(a.proposals)) return { ok: false, away: a.away === 'none' ? 'none' : 'silent' }
  const of = (id) => (id === null || id === undefined ? null : all[numberOf(id)] ?? null)
  const trips = (a.thread ?? []).filter((x) => x.kind === 'trip')
  /** @param {string | { trip: [string | null, string | null] }} what @returns {Host | null} */
  const hostOf = (what) => {
    if (Array.isArray(what?.trip)) {
      const [x, y] = what.trip, to = of(y), road = trips.find((t) => t.between?.[0] === x && t.between?.[1] === y) ?? null
      return { kind: 'way', entry: to?.entry ?? null, title: to?.title ?? null, from: to?.from ?? null, to: to?.to ?? null, till: to?.from ?? null, place: to?.place?.name ?? null, minutes: road?.minutes ?? null }
    }
    const m = of(what)
    if (!m || m.from === undefined) return null
    const kind = isQueue(what) ? 'queue' : m.what === 'wait' ? 'wait' : 'with'
    return { kind, entry: m.entry, title: m.title, from: m.from, to: m.to, till: kind === 'queue' ? m.from + m.wait * 60 : m.to, place: m.place?.name ?? null }
  }
  for (const p of a.proposals) {
    const moves = new Map((p.moves ?? []).map((x) => [numberOf(x.id), { from: unix(x.from), to: unix(x.to) }]))
    // only what the calendar can really move: another answer of the engine is no proposal to a person
    if (!moves.size || [...moves].some(([n, x]) => { const m = all[n]; return !m?.entry || m.wait || x.from === null || x.to === null || x.from <= q.now || (m.from !== undefined && stands(m)) })) continue
    const beside = new Map((p.beside ?? []).map((b) => [numberOf(b.id), hostOf(b.with)]))
    const members = [...new Set([...(p.group ?? []).map(numberOf), ...moves.keys()])].filter((n) => all[n])
    const list = members.map((n) => {
      const m = all[n], to = moves.get(n)
      return { entry: m.entry, title: m.title, place: m.place?.name ?? null, from: to?.from ?? m.from, to: to?.to ?? m.to, was: to ? m.from ?? null : null, moved: Boolean(to), host: beside.get(n) ?? null }
    }).filter((r) => r.from !== undefined).sort((x, y) => x.from - y.from)
    const host = [...beside.values()].find((h) => h !== null) ?? null
    const key = keyOf(p.kind, [...moves.keys()].map((n) => all[n].entry), members.map((n) => all[n].entry), host)
    if (refused.has(key)) continue
    return { ok: true, offer: { key, kind: p.kind, rows: list, host, calls: members.every((n) => ['call', 'video-call'].includes(all[n].what)), road: { before: p.road?.before ?? 0, after: p.road?.after ?? 0 }, home: (p.assumed ?? []).includes('home') } }
  }
  return { ok: true, offer: null }
}
