// Samples of the day's question from the hour set to the press (core step 1009; npm run test:day): a real SQLite in memory, a real calendar file in a
// temporary folder, the engine a stand-in by its contract. A set hour is said once — a line or a question; a press moves the matter's own entry with its
// place and minutes, tells what came of it, and is taken back; an hour set anew ends the question about the old one. Negative controls: a silent engine
// keeps no hour off the calendar; a check, a day with no minute and an agent's own work ask nobody; a closed matter does not move and says so; one move
// of several that cannot be made moves none. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { ensureChatTables } from '../chat/store.mjs'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { planCheck, planNext, planStep } from '../projects/clock.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { NextRefused } from '../projects/next.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setState } from '../projects/threads.mjs'
import { endAsksOf, leaveTime, takeTime } from './answer.mjs'
import { dayAsks, getDayAsk } from './asks.mjs'
import { tookWords } from './fit-words.mjs'
import { moveAll } from './move.mjs'
import { entrySaid, saidNow, takeSaid } from './say.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
// a Monday far ahead: the samples never meet the day they run on
const at = (h, m = 0) => Math.floor(new Date(2031, 5, 16, h, m).getTime() / 1000)
const NOW = new Date(2031, 5, 15, 12, 0)
const Q = { env: {}, lang: 'ru', now: Math.floor(NOW.getTime() / 1000) }
const iso = (t) => new Date(t * 1000).toISOString()

/** Anna at the airport 11:30–12:00 is kept; the boat waits to be set at 12:20 for two hours — or a shop there, whose hour is the person's own. */
async function world(what = 'event') {
  const dir = mkdtempSync(join(tmpdir(), 'day-say-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  await ensureChatTables(sql)
  await addMyPlace(sql, { name: 'Дом', lat: 28.0925, lon: -16.7335, kind: 'home' })
  const plan = { repeatsPaused: false, schedules: [] }
  const matter = async (title, time, more) => {
    const { id } = await addThread(sql, { project: 'family/anna', title, text: title })
    const r = await planNext(plan, await getNode(sql, id), { step: title, at: { start: '2031-06-16', time }, ...more }, { events: EVENTS, now: NOW })
    await setNext(sql, id, { step: title, entry: r.entry.id })
    return { id, entry: r.entry.id }
  }
  const anna = await matter('Встретить Анну', '11:30', { minutes: 30, place: { name: 'аэропорт', lat: 28.0445, lon: -16.5725 }, what: 'fetch' })
  const boat = await matter('Катер к китам', '12:20', { minutes: 120, place: { name: 'Лос-Гигантес', lat: 28.2436, lon: -16.8413 }, what })
  saveSchedule(dir, plan)
  return { dir, sql, anna, boat, plan }
}
/** The engine: 47 minutes to the boat; from 13:00 it fits. */
const engine = (asked = []) => ({ day: async (body) => {
  asked.push(body)
  const me = body.matters.at(-1), late = Date.parse(me.from) / 1000 < at(13)
  const trip = { kind: 'trip', between: ['0', me.id], minutes: 47, source: 'map', buffer: 10, leaveBy: iso(Date.parse(me.from) / 1000 - 57 * 60), spare: late ? -27 : 13, short: late ? 37 : 0, state: late ? 'late' : 'fits' }
  return { ok: true, thread: [trip], asked: { id: me.id, fits: !late, against: late ? [{ trip: ['0', me.id], why: 'road', short: 37 }] : [], leaveBy: late ? null : trip.leaveBy, free: late ? [{ from: iso(at(13)) }, { from: iso(at(15, 30)) }] : [] } }
} })
const entryIn = (dir, id) => readSchedule(dir).schedules.find((s) => s.id === id)
const plain = (s) => s?.replace(/\u00a0/g, ' ') ?? null

test('an hour that does not fit is a question of its own with the hours that do; one that fits is a line, and each is said once', async () => {
  const { sql, dir, boat, anna } = await world()
  const asked = []
  const r = await entrySaid(sql, dir, boat.entry, Q, engine(asked))
  assert.equal(plain(r.line), '⚠️ «Катер к китам» в 12:20: не успеваешь. 47 мин в пути от «Встретить Анну», а у тебя 20 мин. Чтобы успеть, выезжай в 11:23. Если время можно сдвинуть, подойдёт 13:00 или 15:30.')
  assert.deepEqual(r.buttons.map((b) => [b.label, b.href]), [['🚗 Выеду в 11:23', `/ru/tg/day/${r.ask}?keep=1`], ['Другое время', `/ru/tg/day/${r.ask}`]], 'a boat goes at its hour: they leave earlier')
  const shop = await world('errand')
  const own = await entrySaid(shop.sql, shop.dir, shop.boat.entry, Q, engine())
  assert.ok(plain(own.line).endsWith('а у тебя 20 мин. Успеваешь в 13:00 или в 15:30.'), 'a shop waits: only its hour moves')
  assert.deepEqual(own.buttons.map((b) => [b.label, b.href]), [['🕐 На 13:00', `/ru/tg/day/${own.ask}?to=${at(13)}`], ['Другое время', `/ru/tg/day/${own.ask}`]])
  assert.deepEqual([asked[0].matters.length, asked[0].matters[1].what, asked[0].ask], [2, 'event', '1'], 'the matter itself is asked about once, never as its own neighbour')
  assert.deepEqual((await takeSaid(sql, { files: [anna.id], lang: 'ru' })), { lines: [], asks: [] }, 'another matter’s answer does not carry it')
  const said = await takeSaid(sql, { files: [boat.id], lang: 'ru' })
  assert.deepEqual([said.lines, said.asks.map((a) => a.id)], [[], [r.ask]])
  const calm = await world()
  await moveAll(calm.sql, calm.dir, [{ entry: calm.boat.entry, at: at(13) }], NOW)
  await entrySaid(calm.sql, calm.dir, calm.boat.entry, Q, engine())
  const line = await takeSaid(calm.sql, { files: [calm.boat.id], lang: 'ru' })
  assert.deepEqual(line.lines.map(plain), ['🚗 Выезжай в 12:03: 47 мин в пути от «Встретить Анну».'])
  assert.deepEqual(await takeSaid(calm.sql, { files: [calm.boat.id], lang: 'ru' }), { lines: [], asks: [] }, 'said once')
  // a place the map gave to their words is told with the answer whatever the day says of the hour — and even when it says nothing
  const took = tookWords({ lang: 'ru', word: 'Лос-Гигантес', name: 'Los Gigantes', address: 'Santiago del Teide' })
  const named = await world()
  await entrySaid(named.sql, named.dir, named.boat.entry, { ...Q, took }, engine())
  const both = await takeSaid(named.sql, { files: [named.boat.id], lang: 'ru' })
  assert.deepEqual([both.lines, both.asks.length], [['📍 «Лос-Гигантес» взял на карте: Los Gigantes, Santiago del Teide. Не то место? Напиши, какое.'], 1])
  const deaf = await world()
  await entrySaid(deaf.sql, deaf.dir, deaf.boat.entry, { ...Q, took }, { day: async () => ({ ok: false, away: 'silent' }) })
  assert.deepEqual(await takeSaid(deaf.sql, { files: [deaf.boat.id], lang: 'ru' }), { lines: [took], asks: [] })
})

test('a press moves the matter’s own entry with all it holds, says when to leave, is written in its story — and is taken back', async () => {
  const { sql, dir, boat } = await world()
  const { ask } = await entrySaid(sql, dir, boat.entry, Q, engine())
  const how = { env: {}, lang: 'ru', now: NOW }
  const r = await takeTime(sql, dir, { id: ask, to: at(13) }, how, engine())
  assert.equal(plain(r.line), '✅ «Катер к китам» теперь в 13:00.\n🚗 Выезжай в 12:03: 47 мин в пути от «Встретить Анну».')
  const s = entryIn(dir, boat.entry)
  assert.deepEqual([s.time, s.minutes, s.place.name, s.what, s.thread], ['13:00', 120, 'Лос-Гигантес', 'event', boat.id])
  assert.deepEqual([(await getNode(sql, boat.id)).next_entry, (await getDayAsk(sql, ask)).state], [boat.entry, 'taken'])
  assert.equal((await listEvents(sql, boat.id))[0].text, 'Перенесено: 12:20 → 13:00')
  assert.deepEqual(await dayAsks(sql, { kind: 'time' }), [], 'what the day said of the new hour is said here: nothing waits')
  assert.equal((await takeTime(sql, dir, { id: ask, to: at(13) }, how, engine())).again, true, 'the same press twice moves once')
  assert.equal(plain((await leaveTime(sql, dir, { id: ask }, how)).line), '👌 «Катер к китам» остаётся в 12:20.\n🚗 Выезжай в 11:23.')
  assert.deepEqual([entryIn(dir, boat.entry).time, (await listEvents(sql, boat.id))[0].text], ['12:20', 'Перенесено: 13:00 → 12:20'])
})

test('two quick presses are one: both came before the first was kept, the matter moves once and its story says it once', async () => {
  const { sql, dir, boat } = await world(), how = { env: {}, lang: 'ru', now: NOW }
  const { ask } = await entrySaid(sql, dir, boat.entry, Q, engine())
  const before = (await listEvents(sql, boat.id)).length
  const two = await Promise.all([1, 2].map(() => takeTime(sql, dir, { id: ask, to: at(13) }, how, engine())))
  assert.deepEqual(two.map((r) => r.again === true).sort(), [false, true])
  assert.deepEqual([entryIn(dir, boat.entry).time, (await listEvents(sql, boat.id)).length - before, (await getDayAsk(sql, ask)).state], ['13:00', 1, 'taken'])
})

test('an hour set anew ends the question about the old one; a matter that went another way says so and moves nothing', async () => {
  const { sql, dir, boat } = await world()
  const how = { env: {}, lang: 'ru', now: NOW }
  const { ask } = await entrySaid(sql, dir, boat.entry, Q, engine())
  assert.equal(await endAsksOf(sql, boat.id, how), 1)
  assert.equal((await getDayAsk(sql, ask)).state, 'gone')
  const b = await world()
  const q = await entrySaid(b.sql, b.dir, b.boat.entry, Q, engine())
  await setState(b.sql, b.boat.id, 'done', 'Сплавали')
  assert.deepEqual(await takeTime(b.sql, b.dir, { id: q.ask, to: at(13) }, how, engine()), { line: '⏳ «Катер к китам»: время уже другое.', gone: true })
  assert.equal(entryIn(b.dir, b.boat.entry).time, '12:20')
})

test('several moves go together: a step keeps its entry, a day with no minute gets one; one that cannot be made moves none', async () => {
  const { sql, dir, boat, anna, plan } = await world()
  const step = await planStep(plan, await getNode(sql, anna.id), { text: 'Купить цветы', at: { start: '2031-06-16', time: '10:00', timeless: true }, place: { name: 'рынок', lat: 28.1, lon: -16.7 } }, { events: EVENTS, now: NOW })
  saveSchedule(dir, plan)
  await addEvent(sql, { thread: anna.id, id: step.stepId, kind: 'said', text: 'Купить цветы', status: 'planned', entry: step.entry.id })
  const r = await moveAll(sql, dir, [{ entry: step.entry.id, at: at(10, 45), said: 'По пути' }, { entry: boat.entry, at: at(13) }], NOW)
  assert.deepEqual(r.map((x) => [x.title, x.was]), [['Купить цветы', null], ['Катер к китам', at(12, 20)]])
  const s = entryIn(dir, step.entry.id)
  assert.deepEqual([s.time, 'timeless' in s, s.step], ['10:45', false, step.stepId])
  const before = JSON.stringify(readSchedule(dir))
  await assert.rejects(moveAll(sql, dir, [{ entry: step.entry.id, at: at(9) }, { entry: 'no-such-entry', at: at(9) }], NOW), (e) => e instanceof NextRefused && e.code === 'no-entry')
  await assert.rejects(moveAll(sql, dir, [{ entry: boat.entry, at: at(9) - 30 * 86_400 }], NOW), (e) => e instanceof NextRefused && e.code === 'past')
  assert.equal(JSON.stringify(readSchedule(dir)), before)
})

test('NEGATIVE: a silent engine leaves the hour as it was set and says nothing; a check, a bare day and an agent’s own work ask nobody', async () => {
  const { sql, dir, boat, anna, plan } = await world()
  const silent = { day: async () => ({ ok: false, reason: 'away', away: 'silent' }) }
  assert.deepEqual(await entrySaid(sql, dir, boat.entry, Q, silent), { line: null, alarm: false, buttons: [], ask: null, away: 'silent' })
  assert.equal(entryIn(dir, boat.entry).time, '12:20')
  assert.equal(await saidNow([sql, dir, boat.entry, Q, { day: () => new Promise(() => {}) }], 30), null, 'a screen waits a moment and goes on')
  const never = { day: async () => { throw new Error('asked') } }
  const check = planCheck(plan, await getNode(sql, anna.id), { at: { start: '2031-06-17', time: '10:00' } }, { events: EVENTS, now: NOW }).entry
  const work = (await planStep(plan, await getNode(sql, anna.id), { text: 'Написать', at: { start: '2031-06-16', time: '10:00' }, mode: 'work', what: 'desk' }, { events: EVENTS, now: NOW })).entry
  const bare = (await planStep(plan, await getNode(sql, anna.id), { text: 'Подумать', at: { start: '2031-06-16', time: '10:00' } }, { events: EVENTS, now: NOW })).entry
  const day = (await planStep(plan, await getNode(sql, anna.id), { text: 'Цветы', at: { start: '2031-06-16', time: '10:00', timeless: true }, what: 'errand' }, { events: EVENTS, now: NOW })).entry
  saveSchedule(dir, plan)
  for (const s of [check, work, bare, day]) assert.equal(await entrySaid(sql, dir, s.id, Q, never), null)
})
