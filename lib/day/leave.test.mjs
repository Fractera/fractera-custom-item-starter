// Samples of the minute to set off (core step 1009, line 5; npm run test:day): a real SQLite in memory, a real calendar file, the engine a stand-in by its
// contract. A matter with a road is told when to leave and not again at its own minute; the day is counted again only when the calendar changed; what the
// person no longer makes is given once. Negative controls: an hour changed by anybody makes the minute void at once; a silent engine leaves the
// calendar as it was; a matter with no place, an agent's own work and a day with no minute learn nothing; told once — never set anew. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { markLate } from '../cron/late.mjs'
import { readSchedule, saveSchedule, scheduleFileOf } from '../cron/pen.mjs'
import { lastsWords } from '../day-words.mjs'
import { planNext, planStep } from '../projects/clock.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { getNode, addThread, ensureTables, setNext } from '../projects/threads.mjs'
import { dayMoved, keepDay } from './keep.mjs'
import { atLeave, dueAs, leaveOn, toldAtLeave } from './leave.mjs'
import { entrySaid } from './say.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const moment = (h, m = 0) => new Date(2031, 5, 16, h, m)
const at = (h, m = 0) => Math.floor(moment(h, m).getTime() / 1000)
const iso = (t) => new Date(t * 1000).toISOString()
const plain = (s) => s.replace(/\u00a0/g, ' ')

const SHOP = { id: 'shop', name: 'Полка', message: 'Леруа за полкой', time: '15:00', start: '2031-06-16', repeat: 'once', leave: { day: '2031-06-16', for: '15:00', time: '14:26', minutes: 24, by: 'car' } }
test('it is told at the minute to set off, and its own minute stays silent; an hour changed makes that minute void', () => {
  assert.deepEqual([[14, 25], [14, 26], [15, 0]].map(([h, m]) => dueAs(SHOP, moment(h, m))), [null, 'leave', 'time'])
  const ran = new Set(['shop@2031-06-16T14:26'])
  assert.deepEqual([toldAtLeave(SHOP, moment(15), ran), toldAtLeave(SHOP, moment(15), new Set())], [true, false], 'never told — its own minute speaks')
  assert.deepEqual([leaveOn(SHOP, '2031-06-17'), leaveOn({ ...SHOP, time: '17:00' }, '2031-06-16'), leaveOn({ ...SHOP, leave: undefined }, '2031-06-16')], [null, null, null])
  assert.equal(plain(atLeave(SHOP, 'ru', lastsWords).message), '🚗 Пора выезжать: 24 мин в пути, быть в 15:00.\nЛеруа за полкой')
  assert.equal(plain(atLeave({ ...SHOP, leave: { ...SHOP.leave, by: 'foot' } }, 'ru', lastsWords).message).split('\n')[0], '🚶 Пора выходить: 24 мин в пути, быть в 15:00.')
  assert.equal(markLate(atLeave(SHOP, 'en', lastsWords), moment(14, 26).getTime(), moment(14, 40).getTime()).lateFrom, '14:26', 'late after a restart — by the minute it was for')
})

/** Today: the clinic 10:45–11:30, the boat at 12:00, a talk with no place, an agent's own work. */
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'day-leave-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  await addMyPlace(sql, { name: 'Дом', lat: 28.0925, lon: -16.7335, kind: 'home' })
  const plan = { repeatsPaused: false, schedules: [] }, ctx = { events: EVENTS, now: moment(7) }
  const matter = async (title, time, more = {}) => {
    const { id } = await addThread(sql, { project: 'family/anna', title, text: title })
    const r = await planNext(plan, await getNode(sql, id), { step: title, at: { start: '2031-06-16', time }, ...more }, ctx)
    await setNext(sql, id, { step: title, entry: r.entry.id })
    return { id, entry: r.entry.id }
  }
  const clinic = await matter('Стоматолог', '10:45', { minutes: 45, place: { name: 'клиника', lat: 28.0512, lon: -16.7143 }, what: 'visit' })
  const boat = await matter('Катер', '12:00', { minutes: 120, place: { name: 'Лос-Гигантес', lat: 28.2436, lon: -16.8413 }, what: 'event' })
  const talk = await matter('Созвон', '18:00', { what: 'call' })
  const work = (await planStep(plan, await getNode(sql, talk.id), { text: 'Собрать отчёт', at: { start: '2031-06-16', time: '16:00' }, mode: 'work', place: { name: 'офис', lat: 28.1, lon: -16.7 } }, ctx)).entry.id
  saveSchedule(dir, plan)
  return { dir, sql, clinic, boat, talk, work, entry: (id) => readSchedule(dir).schedules.find((s) => s.id === id) }
}
/** The roads: 12 minutes from home to the clinic, 31 from there to the boat, with ten to spare. */
const engine = (asked = [], state = 'late') => ({ day: async (body) => {
  asked.push(body)
  const stops = body.matters.filter((m) => m.place).sort((x, y) => x.from.localeCompare(y.from))
  const road = (from, m, minutes, st) => ({ kind: 'trip', between: [from, m.id], minutes, source: 'map', buffer: 10, leaveBy: iso(Date.parse(m.from) / 1000 - (minutes + 10) * 60), spare: st === 'late' ? -11 : 20, short: st === 'late' ? 11 : 0, state: st })
  const thread = stops.map((m, i) => (i ? road(stops[i - 1].id, m, 31, state) : road(null, m, 12, 'fits')))
  const into = thread.find((t) => t.between[1] === body.ask)
  return { ok: true, thread, ...(body.ask ? { asked: { id: body.ask, fits: into?.state !== 'late', against: into?.state === 'late' ? [{ trip: into.between, why: 'road', short: 11 }] : [], leaveBy: into?.leaveBy ?? null, free: [{ from: iso(at(12, 15)) }] } } : {}) }
} })

test('the day counted once: each matter with a road learns its minute; what the person does not make is given once; nothing new — nothing counted', async () => {
  const { dir, sql, clinic, boat, talk, work, entry } = await world()
  const asked = [], now = moment(8)
  assert.equal(dayMoved(dir, now), true)
  const r = await keepDay(sql, dir, { now, env: {} }, engine(asked))
  assert.deepEqual([r.left, r.late, asked.length, asked[0].matters.length], [2, [boat.entry], 1, 2], 'one question for the whole day, its places only')
  assert.deepEqual(entry(clinic.entry).leave, { day: '2031-06-16', for: '10:45', time: '10:23', minutes: 12, by: 'car' })
  assert.equal(entry(boat.entry).leave.time, '11:19')
  assert.deepEqual([entry(talk.entry).leave, entry(work).leave], [undefined, undefined], 'no road, or an agent’s own work — its own minute')
  assert.equal(dayMoved(dir, now), false, 'its own writing is not a change')
  assert.equal(dayMoved(dir, moment(8, 1)), false)
  // the question about it exists now — the next count is silent about the same hour
  assert.equal((await entrySaid(sql, dir, boat.entry, { env: {}, lang: 'ru', now: at(8) }, engine())).alarm, true)
  utimesSync(scheduleFileOf(dir), new Date(), new Date(statSync(scheduleFileOf(dir)).mtimeMs + 5000))
  assert.equal(dayMoved(dir, now), true)
  assert.deepEqual(await keepDay(sql, dir, { now, env: {} }, engine()), { left: 0, late: [] })
  await addMyPlace(sql, { name: 'Школа', lat: 28.12, lon: -16.72 })
  assert.equal(dayMoved(dir, now), true, 'their place or their road changed — counted again with the same calendar')
})

test('NEGATIVE: a silent engine leaves the calendar as it was; a minute told already is never set anew; a new hour is counted anew', async () => {
  const { dir, sql, clinic, boat, entry } = await world()
  const before = JSON.stringify(readSchedule(dir))
  assert.equal(await keepDay(sql, dir, { now: moment(8), env: {} }, { day: async () => ({ ok: false, away: 'silent' }) }), null)
  assert.equal(JSON.stringify(readSchedule(dir)), before)
  await keepDay(sql, dir, { now: moment(8), env: {} }, engine([], 'fits'))
  const plan = readSchedule(dir)
  plan.schedules.find((s) => s.id === boat.entry).time = '13:00'
  saveSchedule(dir, plan)
  assert.equal(leaveOn(entry(boat.entry), '2031-06-16'), null, 'the old minute died with the old hour')
  await keepDay(sql, dir, { now: moment(10, 30), env: {} }, engine([], 'fits'))
  assert.deepEqual([entry(boat.entry).leave.time, entry(clinic.entry).leave.time], ['12:19', '10:23'], 'the clinic was told at 10:23 and keeps it')
  assert.deepEqual(await keepDay(sql, dir, { now: moment(20), env: {} }, { day: async () => { throw new Error('asked') } }), { left: 0, late: [] }, 'nothing ahead — nobody is asked')
})
