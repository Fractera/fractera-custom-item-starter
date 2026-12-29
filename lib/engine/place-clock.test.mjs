// node lib/engine/place-clock.test.mjs — a thing in another country, through the planner (core step 1036-7): a real SQLite, a real calendar, a head that answers by the script. The person lives in Madrid, the
// machine stands in Tokyo. What is asked of every road: London's 10:00 rings at 11:00 of Madrid, a press is an hour of their own wall, a place told later turns the words and never the press.
import { confirmClock, personDir } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { setClock } from '../clock.mjs'
import { readSchedule } from '../cron/pen.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { eventLine } from './live.mjs'
import { planned, pressed, said, work } from './loop.mjs'
import { placeJoins } from './moves.mjs'
import { plannerInput, soundPlan } from './think.mjs'
import { addMyPlace } from '../projects/my-places.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3'), dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
process.env.TZ = 'Asia/Tokyo'; process.env.TZ_GIVEN = 'Asia/Tokyo'
const MAD = 'Europe/Madrid', LON = 'Europe/London', NOW = new Date('2031-01-03T09:00:00Z')
confirmClock(personDir, MAD); setClock()
const MAP = { 'паб лондон': { name: 'Pub London', lat: 40.42, lon: -3.7 }, лондон: { name: 'Pub London', lat: 40.42, lon: -3.7 }, regus: { name: 'Regus Castellana', lat: 40.45, lon: -3.69 }, 'офис джона': { id: 'p1', name: 'офис Джона', lat: 51.5074, lon: -0.1278 }, студия: { id: 'p2', name: 'студия', lat: 40.4168, lon: -3.7038 } }

async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'place-clock-')); dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: [{ id: 'node-notice' }, { id: 'agent-task' }] }))
  const sql = sqlOnFile(new Database(join(dir, 'app.db'))), heads = [], heard = []
  await ensureTables(sql)
  let form = null, now = NOW, n = 0
  const io = { lang: 'ru', clock: () => now, think: async (pack, input) => { heads.push(input); return { ok: true, decision: { finish: false, ...form } } }, run: async () => ({ ok: true }), say: async (list) => { heard.push(...list.map((q) => q.text)); return { ok: true } }, spot: async (name) => MAP[name.toLowerCase()] ?? null, tree: async () => ['work/meetings'], tools: undefined, askClock: async () => {} }
  const entries = () => readSchedule(dir).schedules.filter((s) => !Number.isInteger(s.check) && s.enabled !== false), file = () => JSON.parse(readFileSync(join(dir, 'data', 'cron.json'), 'utf8')).schedules
  /** Words in the general chat, or in a matter; `plan` — what the head makes of them. */
  const says = async (text, plan, matter = null) => { form = plan; const r = matter ? await said(sql, dir, { id: `m${n += 1}`, matter, text, now }) : await planned(sql, dir, { id: `n${n += 1}`, text, now, live: false }); await work(sql, dir, io); return r }
  const news = async () => (await sql("SELECT text FROM tg_questions WHERE kind = 'news'")).map((r) => r.text)
  return { dir, sql, io, heads, heard, entries, file, says, news, form: (f) => { form = f }, at: (d) => { now = d }, now: () => now }
}
/** [the wall of Madrid, the hour as the file keeps it, its zone]. */
const hours = (w) => w.entries().map((s) => { const f = w.file().find((x) => x.id === s.id); return [`${s.start} ${s.time}`, `${f.start} ${f.time}`, f.of ? f.tz : 'theirs'] })
const meet = (more) => ({ title: 'Встреча', events: [{ title: 'Встреча с Джоном', what: 'meeting', day: '2031-01-05', at: '10:00', minutes: 60, ...more }] })

test('his sentence: a meeting in London at 10:00, said in Madrid; the pub of this name near home is not asked', async () => {
  const w = await world()
  await w.says('встреча 5 января в Лондоне в 10:00', meet({ place: 'Лондон', zone: LON }))
  assert.deepEqual(hours(w), [['2031-01-05 11:00', '2031-01-05 10:00', LON]])
  assert.deepEqual(w.entries()[0].place, { name: 'Лондон' })
  const bare = await world() // the head forgot the zone: code reads the city's own name
  await bare.says('встреча 5 января в Лондоне в 10:00', meet({ place: 'Лондон' }))
  assert.deepEqual(hours(bare), [['2031-01-05 11:00', '2031-01-05 10:00', LON]])
})
test('a kept place by its point; a thing at home by another clock keeps its point; what the map finds near home for a thing in London is not the place', async () => {
  const kept = await world(), call = await world(), regus = await world(), home = await world()
  await kept.says('в 10 у Джона', meet({ place: 'офис Джона' }))
  assert.deepEqual(hours(kept), [['2031-01-05 11:00', '2031-01-05 10:00', LON]])
  await call.says('созвон из студии в 10 по Лондону', meet({ place: 'студия', zone: LON }))
  assert.deepEqual([hours(call), call.entries()[0].place.id], [[['2031-01-05 11:00', '2031-01-05 10:00', LON]], 'p2'])
  await regus.says('в 10 в Regus в Лондоне', meet({ place: 'Regus', zone: LON }))
  assert.deepEqual([hours(regus), regus.entries()[0].place], [[['2031-01-05 11:00', '2031-01-05 10:00', LON]], { name: 'Regus' }])
  await home.says('в 10 в пабе Лондон', meet({ place: 'паб Лондон' }))
  assert.deepEqual(hours(home), [['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']])
})
test('their own hour of a thing in London is theirs; a zone the head made up is dropped', async () => {
  const own = await world(), odd = await world()
  await own.says('созвон с Лондоном в 10 по моему', meet({ place: 'Лондон', zone: MAD }))
  assert.deepEqual(hours(own), [['2031-01-05 10:00', '2031-01-05 10:00', MAD]])
  assert.equal(soundPlan({ events: [{ title: 'x', zone: 'Europe/Лондон' }], finish: false }).events[0].zone, undefined)
  await odd.says('в 10', meet({ zone: 'GMT+25' }))
  assert.deepEqual(hours(odd), [['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']])
})
test('moved by words: «на 12» is London\'s 12; the same hour said again by either wall moves nothing; the head reads the hour by its own clock', async () => {
  const w = await world(), { matter } = await w.says('встреча в Лондоне в 10', meet({ place: 'Лондон', zone: LON }))
  await w.says('на час', meet({ at: '11:00', minutes: 60 }), matter) // the head took the hour of their wall
  assert.deepEqual(hours(w), [['2031-01-05 11:00', '2031-01-05 10:00', LON]])
  assert.match(w.heads.at(-1), /2031-01-05 10:00 by the clock of Europe\/London \(2031-01-05 11:00 for them\)/)
  assert.match(w.heads[0], /^Time now: 2031-01-03 10:00, Friday, by the clock of Europe\/Madrid\./)
  await w.says('перенеси на 12', meet({ at: '12:00' }), matter)
  assert.deepEqual(hours(w), [['2031-01-05 13:00', '2031-01-05 12:00', LON]])
  await w.says('нет, в 12 по моему', meet({ at: '12:00', zone: MAD }), matter)
  assert.deepEqual(hours(w), [['2031-01-05 12:00', '2031-01-05 12:00', MAD]])
})
test('the evening of the fifth in Los Angeles is the sixth in Madrid: the event stands on the day of their wall', async () => {
  const w = await world(), { matter } = await w.says('созвон 5 января в 20:00 по Лос-Анджелесу', meet({ at: '20:00', zone: 'America/Los_Angeles' }))
  assert.deepEqual(hours(w), [['2031-01-06 05:00', '2031-01-05 20:00', 'America/Los_Angeles']])
  const [ev] = await w.sql('SELECT day FROM tg_events WHERE matter = ?', [matter])
  assert.equal(ev.day, '2031-01-06')
})
test('nobody has confirmed their clock: the words wait whole, even with London named in them; confirmed, they are thought over anew', async () => {
  const w = await world()
  confirmClock(personDir, null); setClock()
  await w.says('завтра в 10 в Лондоне', meet({ place: 'Лондон', zone: LON }))
  assert.deepEqual(hours(w), [])
  confirmClock(personDir, MAD); setClock()
  w.at(new Date(NOW.getTime() + 61_000))
  await work(w.sql, w.dir, w.io)
  assert.deepEqual([hours(w), w.heads.length], [[['2031-01-05 11:00', '2031-01-05 10:00', LON]], 2])
})
test('a press is an hour of their own wall, and a place told later turns the words, never the press', async () => {
  const press = await world(), { matter } = await press.says('встретиться с Джоном', { title: 'Встреча', events: [{ title: 'Встреча с Джоном', what: 'meeting' }], ask: { about: 'when', text: 'Когда?' } })
  const [q] = await press.sql("SELECT id FROM tg_questions WHERE matter = ? AND kind = 'when' AND state = 'open'", [matter])
  assert.equal((await pressed(press.sql, press.dir, { question: q.id, value: 'at:2031-01-05 10:00', now: press.now() })).ok, true)
  assert.deepEqual(hours(press), [['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']])
  const words = await world(), born = await words.says('встреча с Джоном в 10', meet({ place: 'у Джона' }))
  assert.deepEqual(hours(words), [['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']], 'nobody knows where it is: by their clock')
  for (const [w, m] of [[press, matter], [words, born.matter]]) {
    const ids = w.entries().map((s) => s.id)
    if (w === press) { const plan = JSON.parse(readFileSync(join(w.dir, 'data', 'cron.json'), 'utf8')); plan.schedules.find((s) => ids.includes(s.id)).place = { name: 'у Джона' }; writeFileSync(join(w.dir, 'data', 'cron.json'), JSON.stringify(plan)) }
    const place = await addMyPlace(w.sql, { name: 'офис Джона', lat: 51.5074, lon: -0.1278, kind: 'other', source: 'map' })
    assert.deepEqual(await placeJoins(w.sql, w.dir, m, { said: 'у Джона', place: { id: place.id, name: place.name } }, w.now()), ids)
  }
  assert.deepEqual(hours(press), [['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']])
  assert.deepEqual(hours(words), [['2031-01-05 11:00', '2031-01-05 10:00', LON]])
  assert.deepEqual([await press.news(), await words.news()], [[], ['«Встреча с Джоном»: 5 января в 10:00 по Лондону, у вас будет 11:00']])
})
test('whose hour it is, is not clear: the hour stands by their clock and they are asked; either answer closes the question', async () => {
  const asks = { ...meet({}), title: 'Созвон', ask: { about: 'which', text: '10:00 по Лондону или по твоему времени?', options: ['10:00 по Лондону', '10:00 по моему времени'] } }
  const open = async (w, m) => (await w.sql("SELECT kind, buttons FROM tg_questions WHERE matter = ? AND state = 'open'", [m])).map((q) => [q.kind, JSON.parse(q.buttons).map(([v, label]) => (v === 'say' ? label : v))])
  /** The answer as it comes from the talk with the planner: a pressed key is the words on it. */
  const answers = async (w, matter, text, plan) => { w.form(plan); await said(w.sql, w.dir, { id: `a-${text}`, matter, text, now: w.now(), live: true }); await work(w.sql, w.dir, w.io) }
  for (const [text, plan, want] of [
    ['10:00 по Лондону', { events: meet({ zone: LON }).events }, ['2031-01-05 11:00', '2031-01-05 10:00', LON]],
    ['10:00 по моему времени', { events: meet({}).events }, ['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']],
    ['10:00 по моему времени', { events: [] }, ['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']], // a head that names nothing: it stands as it was
  ]) {
    const w = await world(), { matter } = await w.says('Джон из Лондона предложил созвон 5 января в 10', asks)
    assert.deepEqual([hours(w), await open(w, matter)], [[['2031-01-05 10:00', '2031-01-05 10:00', 'theirs']], [['which', ['10:00 по Лондону', '10:00 по моему времени', 'words']]]])
    await answers(w, matter, text, plan)
    assert.deepEqual([hours(w), (await open(w, matter)).filter(([kind]) => kind === 'which')], [[want], []], text)
  }
})
test('a reminder with no day is today or tomorrow of the place it was said by, and its line says both hours', async () => {
  const w = await world()
  w.at(new Date('2031-01-03T10:30:00Z')) // 11:30 in Madrid, 10:30 in London
  const tea = (at) => ({ title: 'Чай', events: [{ title: 'Позвонить Джону', at, minutes: 0, zone: LON }] })
  await w.says('напомни в 11 по Лондону позвонить Джону', tea('11:00'))
  await w.says('напомни в 10 по Лондону позвонить Джону', tea('10:00'))
  assert.deepEqual(hours(w), [['2031-01-03 12:00', '2031-01-03 11:00', LON], ['2031-01-04 11:00', '2031-01-04 10:00', LON]])
  const [r] = await w.sql("SELECT answer FROM tg_facts WHERE id = 'new:n1'")
  assert.equal(JSON.parse(r.answer).hours, '3 января в 11:00 по Лондону, у вас будет 12:00')
})
test('the card\'s line of an event says the other wall in brackets; an hour of theirs has none', () => {
  const now = NOW, line = (s) => eventLine({ place: s.place, minutes: 60 }, s, { lang: 'ru', zone: MAD, now })
  const london = { repeat: 'once', start: '2031-01-05', time: '11:00', tz: MAD, of: 'Лондон', said: { start: '2031-01-05', time: '10:00', tz: LON, shown: '2031-01-05 11:00' }, place: { name: 'Лондон' } }
  assert.match(line(london), /^Лондон, .*5 января 11:00–12:00 \(по Лондону: 10:00\)$/)
  assert.ok(!line({ repeat: 'once', start: '2031-01-05', time: '11:00', tz: MAD }).includes('('))
  assert.ok(!plannerInput({ file: { title: 'x', state: 'open' }, events: [{ id: 'e', title: 'y', entry: 's' }], entries: new Map([['s', { repeat: 'once', start: '2031-01-05', time: '11:00', tz: MAD }]]), question: null, fact: 'z', now }).includes('for them'))
})
