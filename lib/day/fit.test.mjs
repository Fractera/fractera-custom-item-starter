// Samples of the question asked before a time is set (core step 1009; npm run test:day): what goes to the engine, what is made of its answer, what the
// person hears. Negative controls: no title, place name or id leaves this element; nothing known — nobody is asked; a silent engine is no verdict; a
// matter with no road and no clash says nothing. Exit code 1 on a miss.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fitIn } from './fit.mjs'
import { fitDone, fitStory, fitWords, hourIn } from './fit-words.mjs'
import { kindOf, KINDS, usualOf } from './kinds.mjs'
import { lastsOf } from './day.mjs'

const FROM = Date.parse('2026-12-28T00:00:00Z') / 1000
const at = (h, m = 0) => FROM + h * 3600 + m * 60
const iso = (t) => new Date(t * 1000).toISOString()
const ZONE = 'Atlantic/Canary'
const HOME = { lat: 28.0925, lon: -16.7335 }
const P = { airport: { lat: 28.0445, lon: -16.5725 }, port: { lat: 28.2436, lon: -16.8413 } }
const row = (id, title, point, from, to, more = {}) => ({ id, entry: id, title, point, place: point ? { name: `Hidden ${id}`, ...point } : null, from, to, what: null, itself: false, done: false, movedTo: null, ...more })
const Q = { from: FROM, now: at(-10), zone: ZONE, home: HOME, road: { by: 'car', spare: 10, count: 'streets' } }
const DAY = [row('e1', 'Встретить Анну', P.airport, at(11, 30), at(12)), row('e2', 'Позвонить маме', null, at(9), at(9, 15), { what: 'call' }), row('e3', 'Просто мысль', null, at(9), at(9, 15))]
const BOAT = { from: at(12, 20), to: at(14, 20), point: P.port, what: 'event' }
const trip = (a, b, minutes, more = {}) => ({ kind: 'trip', between: [a, b], by: 'car', minutes, source: 'map', buffer: 10, leaveBy: null, spare: null, short: 0, state: 'fits', ...more })
const engine = (answer, asked = []) => ({ day: async (body) => { asked.push(body); return { ok: true, thread: [], ...answer } } })

test('the day goes out as points, hours and kinds, the matter about to be set last; its hour is asked about', async () => {
  const asked = []
  const f = await fitIn(DAY, BOAT, Q, engine({ thread: [trip('0', '2', 47, { state: 'late', short: 37, spare: -27 })], asked: { id: '2', fits: false, against: [{ trip: ['0', '2'], why: 'road', short: 37 }], leaveBy: null, free: [{ from: iso(at(13)) }, { from: iso(at(9, 30)) }] } }, asked))
  assert.equal(asked[0].ask, '2')
  assert.deepEqual(asked[0].matters, [
    { id: '0', place: P.airport, from: iso(at(11, 30)), to: iso(at(12)) }, { id: '1', what: 'call', from: iso(at(9)), to: iso(at(9, 15)) }, { id: '2', place: P.port, what: 'event', from: iso(at(12, 20)), to: iso(at(14, 20)) }])
  assert.deepEqual([asked[0].date, asked[0].awake, asked[0].buffer, 'now' in asked[0]], ['2026-12-28', { from: '08:00', to: '22:00' }, 10, false])
  assert.doesNotMatch(JSON.stringify(asked), /Анну|маме|мысль|Hidden|e1|e2/)
  assert.deepEqual([f.fits, f.why, f.other.title, f.minutes, f.gap, f.free], [false, 'late', 'Встретить Анну', 47, 20, [at(13), at(9, 30)]])
  const w = fitWords({ lang: 'ru', zone: ZONE, title: 'Катер к китам', at: BOAT.from, fit: f })
  assert.equal(w.line.replace(/\u00a0/g, ' '), '⚠️ «Катер к китам» в 12:20: не успеваешь. 47 мин в пути от «Встретить Анну», а у тебя 20 мин. Успеваешь в 13:00 или в 09:30.')
  assert.deepEqual(w.buttons, [{ label: '🕐 На 13:00', to: at(13) }, { label: 'Другое время', to: null }])
})

test('it fits — one line: when to set off and from where; from home it says home; roughly is said', async () => {
  const ok = (into, leave) => engine({ thread: [into], asked: { id: '2', fits: true, against: [], leaveBy: leave, free: [] } })
  const said = async (into, leave, q = Q) => fitWords({ lang: 'ru', zone: ZONE, title: 'Катер', at: at(15), fit: await fitIn(DAY, { ...BOAT, from: at(15), to: at(17) }, q, ok(into, leave)) }).line.replace(/\u00a0/g, ' ')
  assert.equal(await said(trip('0', '2', 47), iso(at(14, 3))), '🚗 Выезжай в 14:03: 47 мин в пути от «Встретить Анну».')
  assert.equal(await said(trip(null, '2', 26), iso(at(14, 24))), '🚗 Выезжай в 14:24: 26 мин в пути из дома.')
  assert.equal(await said(trip(null, '2', 75, { source: 'rough' }), iso(at(13, 35)), { ...Q, road: { ...Q.road, by: 'foot' } }), '🚶 Выходи в 13:35: примерно 1 ч 15 мин в пути из дома.')
})

test('what stands against it, the heaviest first: elsewhere, the next one, a talk at the wheel, two things of one attention', async () => {
  const against = async (list, more = {}, one = BOAT) => { const f = await fitIn(DAY, one, Q, engine({ thread: [trip('0', '2', 47), trip('2', '1', 30, { state: 'late', short: 12 })], pairs: more.pairs, asked: { id: '2', fits: false, against: list, leaveBy: null, free: more.free ?? [] } })); return [f.why, f.other?.title ?? null, fitWords({ lang: 'ru', zone: ZONE, title: 'Катер', at: one.from, fit: f }).line.replace(/\u00a0/g, ' ')] }
  assert.deepEqual(await against([{ trip: ['0', '2'], why: 'road', short: 5 }, { id: '0', why: 'places' }]), ['places', 'Встретить Анну', '⚠️ В 12:20 ты должен быть в другом месте: «Встретить Анну», 11:30–12:00. Свободного часа на это в тот день не осталось.'])
  const evening = [DAY[0], row('e4', 'Ужин у моря', P.airport, at(14, 40), at(16))]
  const after = await fitIn(evening, BOAT, Q, engine({ thread: [trip('0', '2', 15), trip('2', '1', 47, { state: 'late', short: 37 })], asked: { id: '2', fits: false, against: [{ trip: ['2', '1'], why: 'road', short: 37 }], leaveBy: null, free: [{ from: iso(at(12)) }] } }))
  assert.deepEqual([after.why, after.gap, fitWords({ lang: 'ru', zone: ZONE, title: 'Катер', at: BOAT.from, fit: after }).line.replace(/\u00a0/g, ' ')], ['after', 20, '⚠️ После «Катер» не успеваешь на «Ужин у моря» в 14:40: 47 мин в пути, а у тебя 20 мин. Успеваешь в 12:00.'])
  const call = { from: at(12, 20), to: at(12, 30), point: null, what: 'call' }
  const wheel = (x, ends) => ({ a: x, b: { trip: ends }, verdict: 'apart', total: 3, rule: 'wheel' })
  assert.deepEqual(await against([{ trip: ['0', '2'], why: 'channels', short: 10 }], { pairs: [wheel('2', ['0', '2'])] }, call), ['way', null, '⚠️ В 12:20 ты за рулём, а разговор забирает внимание у дороги. Свободного часа на это в тот день не осталось.'])
  assert.deepEqual(await against([{ id: '1', why: 'channels', short: 10 }], { pairs: [wheel('1', ['0', '2'])] }), ['road', 'Позвонить маме', '⚠️ «Позвонить маме» в 09:00 попадает на дорогу: ты будешь за рулём, а разговор забирает внимание. Свободного часа на это в тот день не осталось.'])
  assert.deepEqual((await against([{ id: '1', why: 'channels', short: 10 }], { pairs: [{ a: '1', b: '2', verdict: 'apart', total: 6, rule: null }, wheel('1', ['0', '2'])] }, call)).slice(0, 2), ['channels', 'Позвонить маме'])
})

test('an hour agreed with others: how to make it first, another hour only if it can be moved; a minute to leave that is over is never advised', async () => {
  const late = (q, one = BOAT) => fitIn(DAY, one, q, engine({ thread: [trip('0', '2', 47, { state: 'late', short: 37 })], asked: { id: '2', fits: false, against: [{ trip: ['0', '2'], why: 'road', short: 37 }], leaveBy: iso(at(11, 23)), free: [{ from: iso(at(13)) }] } }))
  const said = (fit, what) => { const w = fitWords({ lang: 'ru', zone: ZONE, title: 'Катер', at: BOAT.from, what, fit }); return [w.line.replace(/\u00a0/g, ' ').split('. ').slice(2).join('. '), w.buttons.map((b) => b.label), w.leave] }
  const f = await late(Q)
  assert.deepEqual(said(f, 'event'), ['Чтобы успеть, выезжай в 11:23. Если время можно сдвинуть, подойдёт 13:00.', ['🚗 Выеду в 11:23', 'Другое время'], at(11, 23)])
  assert.deepEqual(said(f, 'errand'), ['Успеваешь в 13:00.', ['🕐 На 13:00', 'Другое время'], null])
  const over = await late({ ...Q, now: at(11, 40) })
  assert.deepEqual([over.behind, ...said(over, 'event')], [true, 'Если время можно сдвинуть, подойдёт 13:00.', ['Другое время'], null])
  assert.deepEqual(said({ ...f, by: 'foot' }, 'visit').slice(0, 2), ['Чтобы успеть, выходи в 11:23. Если время можно сдвинуть, подойдёт 13:00.', ['🚶 Выйду в 11:23', 'Другое время']])
  assert.equal(fitDone({ lang: 'ru', zone: ZONE, title: 'Катер', at: at(12, 20), how: 'kept', leave: at(11, 23) }), '👌 «Катер» остаётся в 12:20.\n🚗 Выезжай в 11:23.')
})

test('NEGATIVE: a silent engine and an engine that does not know the question give no verdict; no road and no clash — nothing to say', async () => {
  assert.deepEqual(await fitIn(DAY, BOAT, Q, { day: async () => ({ ok: false, reason: 'away', away: 'none' }) }), { ok: false, away: 'none' })
  assert.deepEqual(await fitIn(DAY, BOAT, Q, engine({ thread: [trip('0', '2', 47)] })), { ok: false, away: 'silent' })
  const calm = await fitIn(DAY, { ...BOAT, point: null, what: 'call' }, Q, engine({ asked: { id: '2', fits: true, against: [], leaveBy: null, free: [] } }))
  assert.equal(fitWords({ lang: 'ru', zone: ZONE, title: 'Звонок', at: BOAT.from, fit: calm }).line, null)
})

test('a kind is one of the list or nothing; an hour stands on the person’s wall, not on the server’s', () => {
  assert.deepEqual([kindOf(' Call '), kindOf('phone'), kindOf(null), new Set(KINDS).size === KINDS.length], ['call', null, null, true])
  assert.deepEqual([lastsOf({ what: 'event' }), lastsOf({ what: 'event', minutes: 40 }), lastsOf({ what: 'traffic' }), lastsOf({}), usualOf('toString')], [120, 40, 30, 30, null], 'said — as said; a known kind — as such things last; else half an hour')
  assert.deepEqual([hourIn(at(12, 20), 'Europe/Madrid'), hourIn(at(0), ZONE)], ['13:20', '00:00'])
  const done = (how) => fitDone({ lang: 'ru', zone: ZONE, title: 'Катер', at: at(12, 20), to: at(13), how })
  assert.deepEqual([done('moved'), done('kept'), done('gone')], ['✅ «Катер» теперь в 13:00.', '👌 «Катер» остаётся в 12:20.', '⏳ «Катер»: время уже другое.'])
  assert.equal(fitStory({ lang: 'ru', zone: ZONE, at: at(12, 20), to: at(13) }), 'Перенесено: 12:20 → 13:00')
})
