// Samples of the day made lighter (core step 1009, line 4; npm run test:day), on Roma's own case (2026-12-23, Telegram 4088): two hours at a doctor's, ten minutes
// of them the doctor; the mockups and the candidates have a day and no hour. A real SQLite in memory, a real calendar in a temporary folder, the engine a
// stand-in by its contract. One press sets everything it names, one takes it back; what was refused is never offered again. Negative controls: no title, place
// name or id goes out; a doctor with no hour is not laid anywhere; a silent engine proposes nothing and ends nothing; a proposal the calendar cannot carry out
// whole moves nothing and says the day is another one; a repeating matter is told as standing. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { ensureChatTables } from '../chat/store.mjs'
import { entryOf, newEntry, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { planNext } from '../projects/clock.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { getNode, addEvent, addThread, ensureTables, listEvents, setNext, setState } from '../projects/threads.mjs'
import { dayAsks, getDayAsk } from './asks.mjs'
import { dayOf } from './day.mjs'
import { fitIn } from './fit.mjs'
import { offerIn } from './offer.mjs'
import { leavePlan, offerFor, takePlan } from './plan.mjs'
import { entrySaid, takeSaid } from './say.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task'], dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const at = (h, m = 0) => Math.floor(new Date(2031, 5, 16, h, m).getTime() / 1000)
const iso = (t) => new Date(t * 1000).toISOString()
const NOW = new Date(2031, 5, 15, 12, 0), Q = { env: {}, lang: 'ru', now: Math.floor(NOW.getTime() / 1000) }
const HOW = { env: {}, lang: 'ru', now: NOW }, plain = (s) => s.replace(/\u00a0/g, ' ')

async function world({ hour = '10:00' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'day-plan-'))
  dirs.push(dir)
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  await ensureChatTables(sql)
  await addMyPlace(sql, { name: 'Дом', lat: 28.0925, lon: -16.7335, kind: 'home' })
  const plan = { repeatsPaused: false, schedules: [] }
  const matter = async (title, time, more) => {
    const { id } = await addThread(sql, { project: 'business/product', title, text: title })
    const r = await planNext(plan, await getNode(sql, id), { step: title, at: { start: '2031-06-16', time: time ?? '10:00', ...(time ? {} : { timeless: true }) }, ...more }, { events: EVENTS, now: NOW })
    await setNext(sql, id, { step: title, entry: r.entry.id })
    return { id, entry: r.entry.id }
  }
  const doctor = await matter('Приём у врача', hour, { minutes: 120, wait: 110, what: 'visit', place: { name: 'Hospiten Sur', lat: 28.0607, lon: -16.7306 } })
  const mockups = await matter('Согласовать макеты', null, { minutes: 60, what: 'desk' })
  const people = await matter('Отбор кандидатов', null, { what: 'read' })
  saveSchedule(dir, plan)
  return { dir, sql, doctor, mockups, people, matter, plan }
}
/** The engine: whatever has minutes and no hour is laid beside the first queue, one after another. */
const engine = (asked = [], more = {}) => ({ day: async (body) => {
  asked.push(body)
  const queue = body.matters.find((m) => m.what === 'wait'), free = body.matters.filter((m) => !m.from)
  if (!queue || !free.length) return { ok: true, thread: [], proposals: [] }
  let t = Date.parse(queue.from) / 1000
  const moves = free.map((m) => { const x = { id: m.id, from: iso(t), to: iso(t + m.minutes * 60) }; t += (m.minutes + 5) * 60; return x })
  return { ok: true, thread: [], proposals: [{ id: `p-${free.length}`, kind: 'bundle', group: free.map((m) => m.id), moves, beside: free.map((m) => ({ id: m.id, with: queue.id })), road: { before: 16, after: 16 }, trips: { before: 1, after: 1 }, assumed: ['hours'] }], ...more }
} })
/** The records stand in the samples' own time: a day reads its story from the day before on, and a record of the real clock would never be read. */
const heardThen = (sql) => sql('UPDATE tg_thread_events SET at = ?', [Q.now])
const minuteOf = (dir, id) => { const s = entryOf(readSchedule(dir), id); return `${s.time}${s.timeless ? ' day' : ''}` }

test('his case: the queue goes out apart from the doctor, the two others with their minutes; nothing of whose they are', async () => {
  const w = await world(), asked = []
  const { offer } = await offerFor(w.sql, w.dir, { at: at(10), ...Q }, engine(asked))
  const spot = { lat: 28.0607, lon: -16.7306 }
  assert.deepEqual(asked[0].matters, [
    { id: '0w', place: spot, what: 'wait', from: iso(at(10)), to: iso(at(11, 50)), settled: true }, { id: '0', place: spot, what: 'visit', from: iso(at(11, 50)), to: iso(at(12)), settled: true },
    { id: '1', what: 'desk', minutes: 60 }, { id: '2', what: 'read', minutes: 30, least: 15 }])
  assert.equal(asked[0].propose, true)
  assert.doesNotMatch(JSON.stringify(asked), /врач|макеты|кандидат|Hospiten|business/i)
  assert.deepEqual([offer.title, plain(offer.line), offer.foot, offer.sign], ['Два дела, пока ждёшь в очереди', 'Приём у врача: очередь 1 ч 50 мин', null, 'wait'])
  assert.deepEqual(offer.rows.map((r) => `${r.time} ${r.moved ? '●' : '○'} ${r.title}: ${r.hint}`), [
    '10:00 ○ Приём у врача: Hospiten Sur, очередь до 11:50', '10:00 ● Согласовать макеты: в очереди, до 11:00', '11:05 ● Отбор кандидатов: в очереди, до 11:35'])
})

test('one line in the chat, once, with one button to that day; the same proposal keeps its question', async () => {
  const w = await world(), io = engine()
  const a = await offerFor(w.sql, w.dir, { at: at(10), state: 'new', file: w.people.id, ...Q }, io)
  assert.equal(a.offer.fresh, true)
  const said = await takeSaid(w.sql, { files: [w.people.id], lang: 'ru' })
  assert.deepEqual([said.lines, said.asks.length], [[], 1])
  assert.match(said.asks[0].text, /^💡 .+, пока ждёшь в очереди, успеешь «Согласовать макеты» и «Отбор кандидатов»\.$/)
  assert.deepEqual(said.asks[0].buttons, [{ label: '🗺 Посмотреть и решить', href: '/ru/tg/geochron?day=2031-06-16' }])
  const b = await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)
  assert.deepEqual([b.offer.id, b.offer.fresh], [a.offer.id, false])
})

test('«Принять» sets both, «Вернуть» gives them their day with no hour again, and it is never offered a second time', async () => {
  const w = await world(), io = engine()
  const { offer } = await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)
  const done = await takePlan(w.sql, w.dir, { id: offer.id }, HOW)
  assert.equal(done.line, '✅ Готово, день переставлен:\n10:00 Согласовать макеты\n11:05 Отбор кандидатов')
  assert.deepEqual([minuteOf(w.dir, w.mockups.entry), minuteOf(w.dir, w.people.entry), minuteOf(w.dir, w.doctor.entry)], ['10:00', '11:05', '10:00'])
  assert.equal((await listEvents(w.sql, w.people.id)).filter((e) => e.text === 'Встало на 11:05').length, 1)
  // ✗ 2026-12-24: the story's event carried the entry, and a matter moved by a press stood in its day as done
  await heardThen(w.sql)
  const day = await dayOf(w.sql, readSchedule(w.dir), { from: at(0), to: at(24), now: Q.now })
  assert.deepEqual(day.matters.map((m) => [m.title, m.done]), [['Согласовать макеты', false], ['Приём у врача', false], ['Отбор кандидатов', false]])
  assert.equal((await takePlan(w.sql, w.dir, { id: offer.id }, HOW)).again, true)
  assert.equal((await leavePlan(w.sql, w.dir, { id: offer.id }, HOW)).line, '↩️ Вернул как было.')
  assert.deepEqual([minuteOf(w.dir, w.mockups.entry), minuteOf(w.dir, w.people.entry)], ['10:00 day', '10:00 day'])
  assert.equal((await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)).offer, null)
})

test('one is taken, the next is offered: the engine numbers a day anew, so its id says nothing of who was refused', async () => {
  const w = await world()
  const one = { day: async (b) => { const r = await engine().day(b), p = r.proposals[0]; return p ? { ...r, proposals: p.moves.map((m, i) => ({ ...p, id: 'the-same-id', group: ['0w', m.id], moves: [m], beside: [p.beside[i]] })) } : r } }
  const first = (await offerFor(w.sql, w.dir, { at: at(10), ...Q }, one)).offer
  assert.deepEqual([first.title, first.rows.map((r) => `${r.time} ${r.title}: ${r.hint}`)], ['Одно дело, пока ждёшь в очереди', ['10:00 Приём у врача: Hospiten Sur, очередь до 11:50', '10:00 Согласовать макеты: в очереди, до 11:00']])
  await takePlan(w.sql, w.dir, { id: first.id }, HOW)
  const second = (await offerFor(w.sql, w.dir, { at: at(10), ...Q }, one)).offer
  assert.equal(second.rows.at(-1).title, 'Отбор кандидатов')
})

test('a record of v0.3.330 — an hour moved, the entry named in it — is not «Выполнено»; the button of the day is', async () => {
  const w = await world(), day = async () => (await dayOf(w.sql, readSchedule(w.dir), { from: at(0), to: at(24), now: Q.now })).matters.find((m) => m.entry === w.doctor.entry).done
  const say = async (more) => { await addEvent(w.sql, { thread: w.doctor.id, kind: 'decided', entry: w.doctor.entry, source: { channel: 'day', entry: w.doctor.entry }, ...more }); await heardThen(w.sql) }
  await say({ text: 'Перенесено: 17:00 → 10:00' })
  assert.equal(await day(), false)
  await say({ text: 'Выполнено: Приём у врача', status: 'done' })
  assert.equal(await day(), true)
})

test('«Не надо» ends it for good; another set of matters is another proposal and ends the open one', async () => {
  const w = await world(), io = engine()
  const first = (await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)).offer
  const more = await w.matter('Прочитать договор', null, { what: 'read' })
  saveSchedule(w.dir, w.plan)
  const second = (await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)).offer
  assert.notEqual(second.id, first.id)
  assert.equal((await getDayAsk(w.sql, first.id)).state, 'gone')
  assert.equal((await takePlan(w.sql, w.dir, { id: first.id }, HOW)).gone, true)
  assert.equal((await leavePlan(w.sql, w.dir, { id: second.id }, HOW)).line, '👌 Оставил всё как есть.')
  assert.equal((await offerFor(w.sql, w.dir, { at: at(10), ...Q }, io)).offer, null)
  assert.equal(minuteOf(w.dir, more.entry), '10:00 day')
})

test('NEGATIVE: a silent engine proposes nothing and ends nothing; a matter closed meanwhile — nothing moves, the day is another one', async () => {
  const w = await world()
  const { offer } = await offerFor(w.sql, w.dir, { at: at(10), ...Q }, engine())
  assert.deepEqual(await offerFor(w.sql, w.dir, { at: at(10), ...Q }, { day: async () => ({ ok: false, away: 'silent' }) }), { offer: null, away: 'silent' })
  assert.equal((await dayAsks(w.sql, { kind: 'plan' })).length, 1)
  await setState(w.sql, w.people.id, 'done')
  const r = await takePlan(w.sql, w.dir, { id: offer.id }, HOW)
  assert.deepEqual([r.gone, r.line], [true, '⏳ День уже другой: это предложение не подходит.'])
  assert.equal(minuteOf(w.dir, w.mockups.entry), '10:00 day')
})

test('NEGATIVE: what the calendar cannot move is no proposal; a doctor with no hour goes nowhere, a repeating matter stands', async () => {
  const row = (id, more) => ({ id, entry: id, title: id, itself: false, done: false, movedTo: null, point: null, what: 'errand', from: at(9), to: at(10), ...more })
  const q = { from: at(0), now: at(-10), zone: 'UTC', home: null, road: { by: 'car', spare: 10, count: 'streets' } }, asked = []
  const says = (moves) => ({ day: async (b) => { asked.push(b); return { ok: true, proposals: [{ id: 'p', kind: 'route', group: ['0', '1'], moves, beside: [], road: { before: 60, after: 20 }, assumed: [] }] } } })
  const rows = [row('daily', { fixed: true }), row('shop', { from: at(17), to: at(18) })], timeless = [{ id: 'd', entry: 'd', title: 'd', what: 'visit', point: null, minutes: null }]
  const to = (id) => [{ id, from: iso(at(10)), to: iso(at(11)) }]
  assert.equal((await offerIn({ rows, timeless, q }, {}, says(to('0')))).offer, null)
  assert.deepEqual([asked[0].matters.length, asked[0].matters[0].settled, asked[0].matters[1].settled], [2, true, undefined])
  const ok = (await offerIn({ rows, timeless, q }, {}, says(to('1')))).offer
  assert.deepEqual(ok.rows.map((r) => [r.title, r.moved, r.was]), [['daily', false, null], ['shop', true, at(17)]])
  assert.equal((await offerIn({ rows, timeless, q }, { refused: new Set([ok.key]) }, says(to('1')))).offer, null)
  assert.equal((await offerIn({ rows, timeless, q }, { held: new Set(['shop']) }, says(to('1')))).offer, null)
})

test('a doctor «tomorrow» is asked for the hour by code; a shop with no hour is not; the queue is asked about as waiting', async () => {
  const w = await world({ hour: null }), io = engine()
  assert.equal((await entrySaid(w.sql, w.dir, w.doctor.entry, Q, io)).line, '🕐 Во сколько «Приём у врача»? Назови час, и я уложу вокруг него остальное.')
  assert.deepEqual((await takeSaid(w.sql, { files: [w.doctor.id], lang: 'ru' })).lines, ['🕐 Во сколько «Приём у врача»? Назови час, и я уложу вокруг него остальное.'])
  assert.equal(await entrySaid(w.sql, w.dir, w.mockups.entry, Q, io), null)
  const asked = [], q = { from: at(0), now: at(-10), zone: 'UTC', home: null, road: { by: 'car', spare: 10, count: 'streets' } }
  await fitIn([], { from: at(10), to: at(12), point: null, what: 'visit', wait: 110 }, q, { day: async (b) => { asked.push(b); return { ok: true, thread: [], asked: { id: '0', fits: true, against: [], free: [] } } } })
  assert.deepEqual(asked[0].matters, [{ id: '0', what: 'wait', from: iso(at(10)), to: iso(at(12)) }])
})

test('the queue is a part of the matter: shorter than it, told in words when it is not', () => {
  const make = (more) => newEntry({ schedules: [] }, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2031-06-16', ...more }, { events: EVENTS, now: NOW })
  assert.deepEqual([make({ minutes: 120, wait: 110 }).wait, make({ what: 'visit', wait: 30 }).wait, 'wait' in make({ minutes: 20 })], [110, 30, false])
  for (const bad of [{ minutes: 60, wait: 60 }, { minutes: 60, wait: 0 }, { minutes: 60, wait: 'long' }]) assert.throws(() => make(bad), /--wait: how many/)
})
