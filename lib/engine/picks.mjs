// THE PERSON ANSWERS IN THE PLANNER'S CHAT (core step 1011-11): several may be chosen and «Дальше» ends the question, a place comes from the finder or the phone, words name what stands on the keys.
// One hand for a press and for words, so that both leave the same rows. 🔒 A shop is never chosen by the first press: the screen shows it, `pick:` is sent by «Принять» there.
import { addMyPlace } from '../projects/my-places.mjs'
import { hereOf, homeOf, personIn } from './choices.mjs'
import { eventById, inMatter, LIVE } from './events.mjs'
import { namedIn } from './guests.mjs'
import { newId } from '../projects/threads.mjs'
import { tell } from './hand.mjs'
import { over, settleIn } from './moves.mjs'
import { cardOf, endQuestion, hold, wordsOf } from './questions.mjs'

/** The questions of the planner's own chat that its order asks beside `where` and `when`. */
export const OWN = new Set(['here', 'spot', 'near', 'guests'])
const POINT = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
export const placeOf = (p) => (POINT(p) ? { name: clean(p.name, 80), lat: p.lat, lon: p.lon, ...(clean(p.address, 160) ? { address: clean(p.address, 160) } : {}) } : null)

/** What the keys «Дом» and «Работа» mean, for a head that reads their words. */
const NAMED = { home: '🏠 at home', work: '💼 at work' }
/** What may be named by words or pressed: `id` — as it is kept in `picked`, `label` — as it stands on the key. Pure. */
export function optionsOf(q) {
  const a = q?.about ?? {}, key = (id) => q.buttons.find(([v]) => v === id)?.[1]
  if (q?.kind === 'near') return (a.anchors ?? []).map((x) => ({ id: x.id, label: key(x.id) ?? x.id }))
  if (q?.kind === 'where' && a.anchors) return (a.places ?? []).map((p, i) => ({ id: i, label: p.name }))
  if (q?.kind === 'guests') return (a.people ?? []).map((p, i) => ({ id: i, label: p.name }))
  if (q?.kind === 'spot' && a.home) return [{ id: 'home', label: key('home') }]
  if (q?.kind === 'here') return ['home', 'work'].filter(key).map((id) => ({ id, label: NAMED[id] }))
  return []
}

const HOME = /(?:^|[^\p{L}])(?:дом|дома|дому|домом|home)(?=$|[^\p{L}])/iu, HERE = /(?:^|[^\p{L}])(?:сейчас|здесь|тут|here|now)(?=$|[^\p{L}])/iu, THERE = /(?:^|[^\p{L}])(?:там|there)(?=$|[^\p{L}])/iu, NOT = /(?:^|[^\p{L}])(?:не|кроме|not|except)(?=$|[^\p{L}])/iu
/** «Вот я сейчас дома», «на работе» — inside a longer phrase too; «недалеко от дома», «не дома» is another place. */
const AT = { home: /^(?:дом|дома|(?:at )?home)[.!]?$|(?:^|[^\p{L}])(?:(?:я|мы)(?:\s+(?:уже|сейчас|пока|щас|прямо|нахожусь|находимся))*|сейчас(?:\s+(?:я|мы))?)\s+дома(?=$|[^\p{L}])|(?:^|[^\p{L}])(?:i am|i'm|we are|we're)\s+(?:now\s+)?(?:at )?home(?=$|[^\p{L}])/iu, work: /^(?:работа|на работе|(?:at )?work)[.!]?$|(?:^|[^\p{L}])(?:(?:я|мы)(?:\s+(?:уже|сейчас|пока|щас|прямо|нахожусь|находимся))*|сейчас(?:\s+(?:я|мы))?)\s+на работе(?=$|[^\p{L}])|(?:^|[^\p{L}])(?:i am|i'm)\s+(?:now\s+)?at work(?=$|[^\p{L}])/iu }
/** Words so plain that no head is needed: «Дома и там, где барбекю». → the ids, or null — a head reads them. Pure. */
export function plainPick(q, text) {
  const t = clean(text, 200)
  if (q.kind === 'here') { const at = Object.keys(AT).filter((id) => AT[id].test(t)); return at.length === 1 ? at : null }
  if (t.length > 60 || NOT.test(t)) return null
  // «я сейчас дома, у тебя есть координаты?» under «where will it be» is «there, at home»: its point is known (✗ Roma, 24 December 2026: he was told he was not understood)
  if (q.kind === 'spot') return q.about?.home && (/^(?:у меня\s+)?(?:дома|at home)[.!]?$/iu.test(t) || AT.home.test(t)) ? ['home'] : null
  if (q.kind !== 'near') return null
  const ids = (q.about?.anchors ?? []).map((a) => a.id), got = [['home', HOME], ['here', HERE], ['spot', THERE]].filter(([id, re]) => ids.includes(id) && re.test(t)).map(([id]) => id)
  return got.length ? got : null
}

const SMALL = /^(?:и|или|а|да|нет|давай|лучше|ближе|к|ко|с|со|у|в|возле|около|рядом|недалеко|от|где|там|дом|дома|дому|домом|моего|моему|моим|здесь|тут|сейчас|я|будет|and|or|near|close|to|by|at|my|the|where|there|here|now|home|is|will|be)$/iu
/** Asked in which shop, they say near WHAT to look: «дома и там, где барбекю» — not one word beside the places and the occasion's own name. → ids of `near`, or null. It names no shop, so it is no place of an
 *  errand: ✗ 24 December, on the bench, it became two errands «at home» and «at the barbecue». Pure. */
export function plainNear(q, text, occasion = '') {
  if (q?.kind !== 'where' || !q.about?.anchors) return null
  const words = clean(text, 200).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], own = clean(occasion, 200).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], named = (x) => own.some((o) => o.length > 3 && x.slice(0, Math.max(4, o.length - 2)) === o.slice(0, Math.max(4, o.length - 2)))
  if (!words.length || words.length > 12 || !words.every((x) => SMALL.test(x) || named(x))) return null
  const t = words.join(' '), got = [['home', HOME.test(t)], ['here', HERE.test(t)], ['spot', THERE.test(t) || words.some(named)]].filter(([, on]) => on).map(([id]) => id)
  return got.length ? got : null
}

/** What was chosen is written down and the question is over. Inside the hand; `picked` — ids, `place` — a point of theirs, `names` — people named by words. → was it an answer */
export async function answerIn(h, file, q, { picked = [], place = null, names = [], later = false, lang, said = null }) {
  const w = wordsOf(lang), a = q.about ?? {}, ev = eventById(await h.events(file.id), a.event), end = (answer, more = {}) => { h.questionIs(q, { about: { ...a, ...more, ...(said ? { byWords: true } : {}) } }); endQuestion(h, file, q, 'answered', answer) }
  if (later) { end('later'); if (q.kind === 'guests' && ev && LIVE.has(ev.state)) await over(h, file, ev, 'cancelled'); return true }
  if (q.kind === 'here') { if (!place) return false; end(place.name || w.home); return true }
  if (q.kind === 'spot') {
    const at = place ?? (picked.includes('home') ? a.home : null)
    if (!at || !ev) return false
    end(at.name)
    h.eventIs(ev, { place: at })
    await settleIn(h, file, ev, at, { lang, present: q.live ? 'live' : true })
    await h.record(file, { kind: 'decided', text: w.spot(ev.title, at.address ? `${at.name}, ${at.address}` : at.name) })
    return true
  }
  const options = optionsOf(q), took = options.filter((o) => picked.includes(o.id)), labels = took.map((o) => o.label)
  if (q.kind === 'near') { if (!took.length) return false; end(labels.join(', '), { picked: took.map((o) => o.id) }); return true }
  if (q.kind === 'where') {
    if (!took.length || !ev) return false
    const [first] = took.map((o) => a.places[o.id])
    end(labels.join(', '), { picked: took.map((o) => o.id) })
    h.eventIs(ev, { place: placeOf(first) })
    await settleIn(h, file, ev, first, { lang, present: q.live ? 'live' : true })
    await h.record(file, { kind: 'decided', text: w.spot(ev.title, labels.join(', ')) })
    return true
  }
  if (q.kind === 'guests') {
    const all = [...labels, ...names.filter((n) => !labels.some((l) => namedIn(l, n)))]
    if (!all.length || !ev) return false
    end(all.join(', '), { picked: took.map((o) => o.id), called: all })
    await h.record(file, { kind: 'decided', text: w.called(all.join(', ')) })
    if (LIVE.has(ev.state)) await over(h, file, ev, 'done')
    return true
  }
  return false
}

/**
 * «Где ты сейчас?» answered by words: a kept point of the phone gets the name they gave it, else the point is asked for by that name. Outside the hand: a place is written here.
 * @param {{ sql: any, dir: string, lang?: string, now?: Date }} at @param {any} q @param {{ picked?: string[], text: string, bare?: boolean }} said `bare` — a head found nothing else in these words: a short one is a name
 * @returns {Promise<{ place: any } | { as: 'home' | 'work' } | null>}
 */
export async function hereSaid({ sql, dir, lang = 'ru', now = new Date() }, q, { picked = [], text, bare = false }) {
  const w = wordsOf(lang), as = ['home', 'work'].find((id) => picked.includes(id)) ?? null, point = q.about?.here ?? await hereOf(sql, now), words = clean(text, 60).replace(/[.!]+$/, '')
  if (!as && !(point && bare && !words.includes('?') && words.split(' ').length <= 4)) return null
  if (!point) return { as }
  const person = await personIn(sql, q.matter), name = as ? w[as].replace(/^[^\p{L}]+/u, '') : words
  if (!(as === 'home' && (await homeOf({ sql, person })))) await addMyPlace(sql, { person, lat: point.lat, lon: point.lon, name, kind: as ?? 'other', source: 'here' })
  return { place: { lat: point.lat, lon: point.lon, name } }
}

/** What comes after an answer: the next question, or the talk is over with its one card. */
export async function onward(h, file, lang) { const held = await hold(h, file, { lang, present: 'live' }); await cardOf(h, file, held); return { held } }
const questionIn = async (h, file, id) => file && (await h.questions(file.id)).find((x) => x.id === id)
/** The phone's point, taken when they open the planner: where they are is known for half an hour. */
export const keepHere = (sql, dir, { point, now = new Date() }) => (POINT(point) ? tell(sql, dir, { id: `here:${newId()}`, kind: 'here', data: { lat: point.lat, lon: point.lon }, now }, () => ({})) : null)

/**
 * A press in the planner's chat → { ok, picked? } | { ok: false, why: 'gone' | 'need-place' | 'nothing' | 'no-button' }. `need-place` — this key wants a point: `as` says whose.
 * @param {{ sql: import('./hand.mjs').Sql, dir: string, lang?: string, now?: Date }} at
 * @param {{ question: any, value: string, place?: any, keep?: boolean }} press `question` — its row; `keep` — the place goes to «Мои места»
 */
export async function pressDesk({ sql, dir, lang = 'ru', now = new Date() }, { question: q, value, place: raw = null, keep = false }) {
  if (q.state !== 'open') return { ok: false, why: 'gone' }
  const person = await personIn(sql, q.matter), w = wordsOf(lang), one = /^(pick|drop):(.+)$/.exec(value), bare = (t) => t.replace(/^[^\p{L}]+/u, '')
  let place = placeOf(raw)
  const done = (id, decide) => inMatter(sql, dir, { id, kind: 'press', matter: q.matter, data: { question: q.id, value }, now }, async (h, file) => { const mine = await questionIn(h, file, q.id); return mine ? decide(h, file, mine) : { ok: false, why: 'gone' } })
  const finish = (how) => done(`press:${q.id}`, async (h, file, mine) => {
    // a throw keeps nothing: «Дальше» pressed with nothing chosen must not end the question
    if (!(await answerIn(h, file, mine, { ...how, lang }))) throw new Error('nothing')
    return { ok: true, ...(await onward(h, file, lang)) }
  }).catch((e) => { if (e?.message === 'nothing') return { ok: false, why: 'nothing' }; throw e })
  if (value === 'later') return finish({ later: true })
  if (q.kind === 'here' && ['home', 'work', 'name', 'map'].includes(value)) {
    place ??= value === 'map' ? null : placeOf({ ...(q.about?.here ?? await hereOf(sql, now) ?? {}), name: '' })
    if (!place) return { ok: false, why: 'need-place', as: value }
    const name = value === 'home' ? bare(w.home) : value === 'work' ? bare(w.work) : place.name
    if (!name) return { ok: false, why: 'need-place', as: 'name' }
    if (!(value === 'home' && (await homeOf({ sql, person })))) await addMyPlace(sql, { person, ...place, name, kind: ['home', 'work'].includes(value) ? value : 'other', source: value === 'map' ? 'map' : 'here' })
    await keepHere(sql, dir, { point: place, now })
    return finish({ place: { ...place, name } })
  }
  if (q.kind === 'spot' && ['home', 'map'].includes(value)) {
    if (value === 'home' && q.about?.home) return finish({ picked: ['home'] })
    if (!place) return { ok: false, why: 'need-place', as: value === 'home' ? 'home' : 'spot' }
    if (value === 'home') place = { ...place, name: bare(w.home) }
    if (value === 'home' || (keep && place.name)) await addMyPlace(sql, { person, ...place, kind: value === 'home' ? 'home' : 'other', source: 'map' })
    return finish({ place })
  }
  if (q.kind === 'where' && value === 'own') {
    if (!place?.name) return { ok: false, why: 'need-place', as: 'shop' }
    if (keep) await addMyPlace(sql, { person, ...place, kind: 'other', source: 'map' })
    // their own shop stands first and is chosen: they have just put it there themselves
    return done(undefined, (h, file, mine) => { const places = [{ ...place, own: true, m: null, by: null, why: [] }, ...(mine.about.places ?? [])], picked = [0, ...(mine.about.picked ?? []).map((i) => i + 1)]; h.questionIs(mine, { about: { ...mine.about, places, picked } }); return { ok: true, picked } })
  }
  if (one) return done(undefined, (h, file, mine) => {
    const id = optionsOf(mine).find((o) => String(o.id) === one[2])?.id, had = mine.about?.picked ?? []
    if (id === undefined) return { ok: false, why: 'no-button' }
    const picked = one[1] === 'pick' ? [...had.filter((x) => x !== id), id] : had.filter((x) => x !== id)
    h.questionIs(mine, { about: { ...mine.about, picked } })
    return { ok: true, picked }
  })
  if (value === 'next') return finish({ picked: q.about?.picked ?? [] })
  return { ok: false, why: 'no-button' }
}
