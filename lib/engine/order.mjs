// WHAT IS ASKED NEXT (core step 1011-11; Roma, 2026-12-24, Telegram 4239, 4270: the order of the talk must hold on a weak model). Code looks at what is known and names the first thing that is not:
// where the person is → where the occasion is → near what to look for the shops → which shops → whom to call → how long what has its hour → when. A head reads words and never chooses the question. Pure: nothing is read here.
import { DECIDE, INVITE, LIVE } from './events.mjs'
import { ROAD_DEFAULT } from '../maps/road-ends.mjs'
import { distanceM } from '../projects/geo.mjs'

/** An occasion that is somewhere: its place is asked. A meal or a day with the children is asked only when something is bought or somebody is called for it. */
const SOMEWHERE = new Set(['company', 'meeting', 'event']), WITH_OTHERS = new Set(['meal', 'children', 'rest', 'music', 'watch'])
/** Two points nearer than this are one place to look around. */
export const ONE_PLACE = 400
const pointed = (p) => Boolean(p && Number.isFinite(p.lat) && Number.isFinite(p.lon))

/** The event the errands are for, or null. */
export function occasionOf(events) {
  const live = events.filter((e) => LIVE.has(e.state)), beside = live.some((e) => e.what === 'errand' || e.what === INVITE)
  return live.find((e) => SOMEWHERE.has(e.what)) ?? (beside ? live.find((e) => WITH_OTHERS.has(e.what)) : null) ?? null
}

/** Where shops may be looked for: home, here, the occasion's place — each once. @returns {{ id: 'home' | 'here' | 'spot', lat: number, lon: number, name: string | null }[]} */
export function anchorsOf({ home = null, here = null, spot = null }) {
  const out = []
  for (const [id, p] of [['home', home], ['here', here], ['spot', spot]]) if (pointed(p) && !out.some((x) => distanceM(x, p) < ONE_PLACE)) out.push({ id, lat: p.lat, lon: p.lon, name: p.name ?? null })
  return out
}

/**
 * The next question, or null — nothing is missing that the order knows. `ahead(e)` — this event has its hour already; `answers` — the questions answered in this matter.
 * `unknown(e)` — nobody said how long this one takes (`lasts.mjs`). `shop(e)` — its place is one of a kind to be looked for on the map; papers, a parcel, the police are no shop: their place is asked as it is (1011-14).
 * @param {{ events: any[], answers?: any[], home?: any, here?: any, ahead: (e: any) => boolean, unknown?: (e: any) => false | 'now' | 'early', shop?: (e: any) => boolean }} q @returns {{ kind: string, event: any | null } | null}
 */
export function nextAsk({ events, answers = [], home = null, here = null, ahead, unknown = () => false, shop = () => true }) {
  const live = events.filter((e) => LIVE.has(e.state)), asked = (kind, id = null) => answers.some((a) => a.kind === kind && (!id || a.about?.event === id))
  const goes = live.filter((e) => e.what === 'errand' && !e.place && !asked('where', e.id)), errand = goes.find(shop) ?? null, plain = goes.find((e) => !shop(e) && !asked('spot', e.id)) ?? null, main = occasionOf(live), spot = main && !main.place && !asked('spot', main.id) ? main : null
  if ((errand || spot) && !home && !asked('here')) return { kind: 'here', event: null }
  if (spot) return { kind: 'spot', event: spot }
  if (errand && !asked('near') && anchorsOf({ home, here, spot: main?.place }).length > 1) return { kind: 'near', event: errand }
  if (errand) return { kind: 'where', event: errand }
  if (plain) return { kind: 'spot', event: plain }
  const invite = live.find((e) => e.what === INVITE && !asked('guests', e.id))
  if (invite) return { kind: 'guests', event: invite }
  // its hour stands: how long it takes is asked at once, before the hour of another thing is counted from it
  const long = live.find((e) => { if (asked('long', e.id)) return false; const u = unknown(e); return u === 'early' || (u && ahead(e)) })
  if (long) return { kind: 'long', event: long }
  // the hour of what is bought; the occasion keeps its day, and is asked about its hour only when nothing else is ahead
  const waits = live.filter((e) => !ahead(e) && e.what !== DECIDE && e.what !== INVITE && !asked('when', e.id)), first = waits.find((e) => e.what === 'errand') ?? waits.find((e) => !(e === main && e.day && live.some((x) => x !== e && ahead(x))))
  return first ? { kind: 'when', event: first } : null
}

/** How long one shop takes when several share the time that was said, and the road between two points by car — an estimate, shown as one. */
export const shareOf = (minutes, n) => (n < 2 ? minutes : Math.max(20, Math.ceil((minutes ?? 60) / n / 5) * 5))
/** What a day keeps between two places beside the road itself: with less the map of the day says «Впритык» about our own plan. */
export const SPARE = ROAD_DEFAULT.spare
export const roadMinutes = (a, b) => (pointed(a) && pointed(b) ? Math.max(5, Math.ceil((distanceM(a, b) * 1.35 / 1000 / 32) * 60 / 5) * 5) : 15)

/** The kind of shop an errand's own name speaks of, for a head that left it out (✗ Roma, 24 December 2026, 4354: «закупить продукты» found no shop at all). Unknown — null: nothing is guessed. Pure. */
const SHOP_OF = [
  [/(?:^|[^\p{L}])(?:продукт|еду(?!\p{L})|еды(?!\p{L})|мяс|овощ|фрукт|молок|хлеб|сыр|рыб|grocer|food|meat|vegetable|milk|bread|comida|alimento)/iu, { ru: 'супермаркет', en: 'supermarket' }],
  [/(?:^|[^\p{L}])(?:лекарств|таблетк|пластыр|medicine|pills?(?!\p{L})|medicina)/iu, { ru: 'аптека', en: 'pharmacy' }],
  [/(?:^|[^\p{L}])(?:шуруп|саморез|гвозд|краск|инструмент|доск|направляющ|screws?(?!\p{L})|paint|tools?(?!\p{L})|tornillo)/iu, { ru: 'хозяйственный магазин', en: 'hardware store' }],
]
/** Something is bought here, whatever its kind of shop is: the question may say «Где берём». Pure. */
export const buys = (title) => /(?:^|[^\p{L}])(?:куп|закуп|докуп|прикуп|заказать|buy(?!\p{L})|purchase|order(?!\p{L})|shopping|compr)/iu.test(String(title ?? ''))
export const shopOf = (title, lang = 'en') => { const kind = SHOP_OF.find(([re]) => re.test(String(title ?? '')))?.[1]; return kind ? kind[lang] ?? kind.en : null }
