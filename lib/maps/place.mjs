// A PLACE BY WORDS OR BY A FINGER (core step 996-2; Roma, 2026-12-21, Telegram 3440: a tap on the map gives the point; 2026-12-22, 3675: every
// screen is the cabin's). What the person wrote or pressed becomes one question to the engine, and its answer becomes rows a screen can show:
//   words                 — a name, an address or a kind of place («строительный магазин»), looked for around `near`;
//   words with a map link — the link alone is asked: a shared card says its name beside it («Leroy Merlin https://maps…»);
//   a point               — a tap or the phone: what stands there, or the nearest street and how far it is.
// `guess` — met only by a forgiven letter: the screen asks «Похоже на это?», it never chooses for the person. `exact: false` — the street, not
// the door: the screen says to correct the point. `kind` — met by the word for such places («стоматолог»), not by its own name: the nearest one is not
// their one. Pure but for one call; the person's words and points are kept nowhere on the way.
import { pointOf } from '../projects/geo.mjs'
import { findPlaces } from './engine.mjs'

const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const LINK = /https?:\/\/[^\s<>"«»]+/i
/** A name that is only the numbers of a point says nothing to a person: its address is the name then. */
const NUMBERS = /^-?\d+([.,]\d+)?\s*[,;]\s*-?\d+([.,]\d+)?$/

/** A place of the engine as a screen reads it, or null. */
export function foundOf(p) {
  const at = pointOf(p?.point?.lat, p?.point?.lon)
  if (!at) return null
  const named = text(p.name, 120)
  const address = text(p.address, 160)
  const name = named && !NUMBERS.test(named) ? named : address.split(', ')[0]
  if (!name) return null
  return { ...at, name, address: address && address !== name ? address : null, exact: p.exact !== false, guess: p.guess === true, kind: p.kind === true, away: Number.isFinite(p.away) && p.away > 0 ? Math.round(p.away) : null }
}

/** What to ask the engine for these words, this point; null — nothing to ask. */
export function questionOf({ words = '', point = null, near = null, lang = 'en' }) {
  const at = point ? pointOf(point.lat, point.lon) : null
  if (at) return { point: at, lang }
  const said = text(words, 300)
  const link = said.match(LINK)?.[0]
  if (link) return { link, lang }
  if (said.length < 2) return null
  const by = near ? pointOf(near.lat, near.lon) : null
  return { text: said.slice(0, 120), ...(by ? { near: by } : {}), lang }
}

const REASONS = ['not-found', 'no-area', 'link-unreadable', 'wait', 'away']
/**
 * @param {{ words?: string, point?: { lat: number, lon: number } | null, near?: { lat: number, lon: number } | null, lang?: string }} q
 * @param {{ find?: typeof findPlaces }} [io]
 * @returns {Promise<{ found: NonNullable<ReturnType<typeof foundOf>>[], reason: string | null, away: string | null, area: string | null }>}
 *   reason — why nothing was found (a word nobody taught us reads as «not-found»); area — the name of the area whose map is missing
 */
export async function placesBy(q, { find = findPlaces } = {}) {
  const none = (reason, more = {}) => ({ found: [], reason, away: null, area: null, ...more })
  const ask = questionOf(q)
  if (!ask) return none('not-found')
  const r = await find(ask)
  if (!r.ok) return none(REASONS.includes(r.reason) ? r.reason : 'not-found', { away: r.reason === 'away' ? r.away ?? 'silent' : null, area: r.reason === 'no-area' ? text(r.area?.name, 80) || null : null })
  const found = (Array.isArray(r.places) ? r.places : []).map(foundOf).filter(Boolean).slice(0, 5)
  return found.length ? { found, reason: null, away: null, area: null } : none('not-found')
}

/** The place these words NAME, taken with nobody asked (core step 1009): the nearest thing that carries the name, or null — a kind of place, a guess by
 *  a forgiven letter, nothing found, no map. Whoever takes it says which one it is. @param {{ words: string, near?: { lat: number, lon: number } | null, lang?: string }} q @param {{ find?: typeof findPlaces }} [io] */
export async function placeByName(q, io = {}) {
  const [p] = (await placesBy(q, io)).found
  return p && !p.guess && !p.kind ? p : null
}
