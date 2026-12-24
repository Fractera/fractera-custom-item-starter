// Samples of the planner in the general chat (core step 1011-6; npm run test:planner): a real SQLite, a real calendar file, a head that answers by the script, a false Telegram that keeps every call. His phrase of
// 24 December goes from the chat to its one card by presses alone — «где?» with real choices → «когда?» with hours that fit → the card — and the power goes off at every write. Beside it what must never
// happen: a matter born of «спасибо», a question about what was said, a shop a model thought up, two answers to one question.   `1/4` as its argument — a fourth of the stops.
import assert from 'node:assert/strict'
import fs, { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { answer, forEngine } from './answer.mjs'
import { finishOwed } from './hand.mjs'
import { liveIo, planLines } from './live.mjs'
import { homeCame, planned, said, work } from './loop.mjs'
import { plannerInput, soundPlan } from './think.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3'), ROOT = process.cwd()
const dirs = [], day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), sec = (d) => Math.floor(d.getTime() / 1000)
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
class PowerOff extends Error {}
const [SHARD, OF] = (process.argv[2] ?? process.env.SHARD ?? '1/1').split('/').map(Number)
const PHRASE = 'Сегодня до обеда успеть закупить продукты на праздник'
const errand = (more = {}) => ({ title: 'Закупить продукты', what: 'errand', day: '2031-06-09', minutes: 50, ...more })
const FORMS = {
  [PHRASE]: { title: 'Продукты на праздник', project: 'food/shopping', events: [errand({ not_after: '13:00' })], ask: { about: 'where', text: 'В какой магазин поедем?', find: 'супермаркет', options: ['HiperDino', 'Магнит'] }, finish: false },
  'Спасибо, ты лучший!': { events: [], finish: false },
  'Сегодня в 11 в Меркадоне куплю продукты, на 50 минут': { title: 'Продукты', project: 'food/shopping', events: [errand({ at: '11:00', place: 'Меркадона' })], finish: false },
  'Надо бы разобрать гараж': { title: 'Гараж', project: 'garage/none', events: [{ title: 'Разобрать гараж', what: 'hands' }], ask: { about: 'when', text: 'Когда займёмся гаражом?' }, finish: false },
  'Напомни в 09:15 выключить чайник': { title: 'Чайник', events: [{ title: 'Выключить чайник', what: 'hands', at: '09:15', minutes: 0, action: { goal: 'Выключить чайник', tool: 'person', gives: 'none' } }], finish: false },
  'Каждый день в 08:00 напоминай про таблетки': { events: [{ title: 'Таблетки', what: 'rest', at: '08:00', minutes: 0, repeat: 'daily' }], finish: false },
  'В Лидл': { events: [errand({ place: 'Лидл' })], finish: false },
  'Пока не знаю, потом скажу': { events: [], finish: false, later: true },
  'А что там с погодой?': { events: [], finish: false },
}
const BBQ = 'В субботу хочу сделать барбекью нужно подумать кого позвать и закупить продукты', ODD = 'Это что ещё за странный адреса, ты же должен узнать у меня где я живу, вот я сейчас дома'
const buy = { title: 'Закупить продукты для барбекю', what: 'errand', day: '2031-06-14', minutes: 60 }, whom = { title: 'Решить, кого позвать', what: 'decide' }
Object.assign(FORMS, {
  [BBQ]: { title: 'Барбекю в субботу', project: 'food/shopping', events: [whom, buy], ask: { about: 'where', text: 'Где будешь закупать продукты?', find: 'супермаркет' }, finish: false },
  // as the real head answered: no event, no kind of place — both stand with the question that was open
  [ODD]: { events: [], ask: { about: 'where', text: 'В каком магазине рядом с домом закупишься?' }, finish: false },
  'Живу на Calle Sol 5, Adeje': { events: [], home: 'Calle Sol 5, Adeje', ask: { about: 'where', text: 'В каком магазине рядом с домом закупишься?', find: 'супермаркет' }, finish: false },
  'Живу на Calle Mar': { events: [], home: 'Calle Mar', ask: { about: 'where', text: 'Где дом?', find: 'супермаркет' }, finish: false },
  'Позову Аню и Серёжу с семьёй': { events: [], finish: false, decided: true },
})
const MAP = { 'calle sol 5, adeje': [['Calle Sol 5', 'Adeje', 0]],  hiperdino: [['HiperDino', 'Calle Mar, 1, Adeje', 1900]], супермаркет: [['Supermarket', 'Calle París, Adeje', 100], ['Mercadona', 'Calle Real, 5, Adeje', 450], ['Lidl', 'Avenida Sur, 12, Adeje', 1200], ['HiperDino', 'Calle Mar, 1, Adeje', 1900], ['Далёкий', null, 9000]], меркадона: [['Mercadona', 'Calle Real, 5, Adeje', 450]], лидл: [['Lidl', 'Avenida Sur, 12, Adeje', 1200]] }

async function world({ map = MAP, engine = true, allowed = ['77'], home = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'planner-test-')), data = join(dir, 'svc')
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true }); mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  writeFileSync(join(data, 'domain.json'), JSON.stringify({ url: 'https://hq.example.com' }))
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: allowed }))
  writeFileSync(join(data, 'channel', 'telegram', 'person.json'), JSON.stringify({ lang: 'ru' }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const plain = sqlOnFile(new Database(':memory:')), env = { SERVICE_DATA_DIR: data, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }, w = { dir, env, plain, writes: 0, off: [], calls: [], runs: [], inputs: [], now: day(9, 9), n: 100, nudged: [] }
  await ensureTables(plain)
  w.home = () => addMyPlace(plain, { person: { who: '77', alone: true }, name: 'Дом', lat: 28.1, lon: -16.7, kind: 'home', source: 'here' })
  if (home) await w.home()
  w.tick = () => { if (w.off.includes(++w.writes)) throw new PowerOff('the power is off') }
  w.sql = async (text, params) => { if (!/^\s*(select|with|pragma|create)\b/i.test(text)) w.tick(); return plain(text, params) }
  const fetchImpl = async (url, init) => {
    const method = String(url).split('/').pop(), body = typeof init.body === 'string' ? JSON.parse(init.body) : Object.fromEntries(init.body)
    w.calls.push({ method, body: { ...body, reply_markup: typeof body.reply_markup === 'string' ? JSON.parse(body.reply_markup) : body.reply_markup } })
    return new Response(JSON.stringify({ ok: true, result: { message_id: ++w.n } }))
  }
  const find = async (q) => { const list = map?.[String(q.text).toLowerCase()]; return list ? { ok: true, places: list.map(([name, address, away]) => ({ name, address, away, point: { lat: 28.1, lon: -16.7 }, kind: q.text === 'супермаркет' })) } : { ok: false, reason: map ? 'not-found' : 'away' } }
  // half an hour past the asked one always fits, the asked one too; a road of a quarter of an hour
  const count = async (q) => { if (!engine) return { ok: false, reason: 'away', away: 'silent' }; const me = q.matters.find((m) => m.id === q.ask), t = Date.parse(me?.from); return me ? { ok: true, asked: { fits: true, free: [{ from: new Date(t + 1_800_000).toISOString() }], leaveBy: new Date(t - 900_000).toISOString() }, thread: [{ kind: 'trip', between: [null, me.id], minutes: 15, source: 'map' }], pairs: [] } : { ok: true, proposals: [], thread: [] } }
  w.at = { sql: w.sql, dir, env, lang: 'ru', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, day: count }
  w.io = { ...liveIo({ sql: w.sql, dir, root: ROOT, env, lang: 'ru', fetchImpl, clock: () => w.now, find, day: count }), think: async (_p, input) => { w.inputs.push(input); const t = /the person said: «([^]*)»$/.exec(input)[1]; return w.limit ? { ok: false, reason: 'limit', until: w.limit } : { ok: true, decision: structuredClone(FORMS[t]) } }, run: async (file, text, talk) => { w.runs.push([file.id, text, talk?.kind]); return { ok: true } }, tools: undefined, say: async (l) => { w.nudged.push(...l.map((x) => x.q.text)); return { ok: true } } }
  w.new = async (id, text) => { const r = await planned(w.sql, dir, { id, text, title: 'Как назвал маршрутизатор', tg: '77', msg: 5, now: w.now }); await w.turn(); return r }
  w.turn = () => work(w.sql, dir, w.io, { live: true })
  w.files = async () => plain('SELECT * FROM tg_nodes ORDER BY rowid', [])
  w.open = async () => plain("SELECT * FROM tg_questions WHERE state = 'open' ORDER BY rowid", [])
  w.press = async (v) => { const [q] = await w.open(), r = await answer({ ...w.at, now: w.now }, { question: q.id, v }); await w.turn(); return r }
  w.events = async () => plain('SELECT * FROM tg_events ORDER BY rowid', [])
  w.sent = (m = 'sendMessage') => w.calls.filter((c) => c.method === m).map((c) => c.body)
  w.keys = (b) => b.reply_markup.inline_keyboard.flat().map((k) => k.text)
  return w
}
let calendarWrite = null
const rename = fs.renameSync
fs.renameSync = (from, to) => { if (String(to).endsWith('cron.json')) calendarWrite?.(); return rename(from, to) }
syncBuiltinESMExports()
after(() => { fs.renameSync = rename; syncBuiltinESMExports() })

test('his phrase of 24 December: «где?» with the shops near → «когда?» with the hours before 13:00 → one card; nothing of it by the reminder\'s road', async () => {
  const w = await world()
  const { matter } = await w.new('m1', PHRASE)
  const [q1] = w.sent()
  assert.match(q1.text, /^<b>🗓 Планировщик<\/b>\nВ какой магазин поедем\?\nИли ответь словами\.$/)
  assert.deepEqual(w.keys(q1), ['HiperDino · Calle Mar · 1,9 км', 'Mercadona · Calle Real · 450 м', 'Lidl · Avenida Sur · 1,2 км', 'Пока не решил'], 'the one the head named is there by the map; «Магнит» is not on it, a shop with no name says nothing')
  const [f] = await w.files()
  assert.deepEqual([f.id, f.project, f.title, w.sent('sendPhoto').length], [matter, 'food/shopping', 'Продукты на праздник', 0], 'the matter is born quietly')
  w.now = day(9, 9, 1)
  assert.deepEqual((await w.press(1)).ok, true)
  assert.match(w.sent('editMessageText')[0].text, /поедем\?\n✅ Mercadona/)
  const q2 = w.sent()[1]
  assert.match(q2.text, /Когда\? «Закупить продукты»/)
  assert.deepEqual(w.keys(q2), ['🕐 09:20', '🕐 09:50', 'Подбери сам', 'Пока не решил'])
  w.now = day(9, 9, 2)
  assert.equal((await w.press(1)).ok, true)
  const [ev, ...more] = await w.events(), s = readSchedule(w.dir).schedules
  assert.deepEqual([more.length, JSON.parse(ev.place), ev.minutes, ev.state], [0, { name: 'Mercadona', lat: 28.1, lon: -16.7, address: 'Calle Real, 5, Adeje' }, 50, 'open'])
  assert.deepEqual(s.map((x) => [x.start, x.time, x.minutes, x.place, x.what, x.thread === matter]), [['2031-06-09', '09:50', 50, { name: 'Mercadona', lat: 28.1, lon: -16.7 }, 'errand', true]], 'one hour, no question left on the calendar')
  const cards = w.sent('sendPhoto')
  assert.equal(cards.length, 1)
  assert.match(cards[0].caption, /Mercadona,\sCalle\sReal,\sсегодня\s09:50–10:40/)
  assert.match(cards[0].caption, /Выезжай\sв\s09:35/)
  assert.deepEqual([w.sent().length, w.nudged.length, (await w.open()).length], [2, 0, 0], 'two questions, one card, nothing else')
  const talk = await w.plain('SELECT * FROM chat_messages WHERE chat_id = ? ORDER BY at, rowid', [matter])
  assert.equal(talk.filter((m) => m.author === 'person:telegram-77' && m.parts.includes(PHRASE)).length, 1, 'their words stand in the talk of the matter')
})

test('🔒 his trial of 24 December, 13:43 (4233): no home — no shop of the island, «я сейчас дома» opens the place; a complaint is no answer; the home kept — the shops near it; «кого позвать» is asked by what it is', async () => {
  const w = await world({ home: false })
  await w.new('b1', BBQ)
  const [q1] = w.sent()
  assert.match(q1.text, /Где будешь закупать продукты\?\nПодсказал бы магазины рядом, но не знаю, где твой дом\./)
  assert.deepEqual(w.keys(q1), ['🏠 Я сейчас дома', 'Пока не решил'], 'not one shop of the map')
  assert.match(q1.reply_markup.inline_keyboard[0][0].web_app.url, /\/ru\/tg\/maps\/places\/new\?as=home$/)
  w.now = day(9, 9, 1)
  const { id: matter } = (await w.files())[0]
  await said(w.sql, w.dir, { id: 'b2', matter, text: ODD, now: w.now, live: true }); await w.turn()
  assert.match(w.sent('editMessageText')[0].text, /\n↩️ Понял, спрошу иначе$/, 'their complaint does not stand there as an answer')
  assert.deepEqual(w.keys(w.sent()[1]), ['🏠 Я сейчас дома', 'Пока не решил'])
  await w.home(); assert.equal(await homeCame(w.sql, w.dir, { now: w.now }), 1); await w.turn()
  assert.match(w.sent('editMessageText')[1].text, /✅ 🏠 Я сейчас дома$/)
  const q3 = w.sent()[2]
  assert.match(q3.text, /В каком магазине рядом с домом закупишься\?\nИли/)
  assert.deepEqual(w.keys(q3).slice(0, 2), ['Mercadona · Calle Real · 450 м', 'Lidl · Avenida Sur · 1,2 км'])
  assert.equal(await homeCame(w.sql, w.dir, { now: w.now }), 0, 'asked anew once')
  w.now = day(9, 9, 2); await w.press(0)
  const q4 = w.sent()[3]
  assert.match(q4.text, /Решить, кого позвать: что решил\?/)
  assert.deepEqual(w.keys(q4), ['Пока не решил'], 'no hour is offered for a thing to decide')
  w.now = day(9, 9, 3)
  await said(w.sql, w.dir, { id: 'b3', matter, text: 'Позову Аню и Серёжу с семьёй', now: w.now, live: true }); await w.turn()
  assert.deepEqual((await w.events()).map((e) => [e.title, e.state]), [['Решить, кого позвать', 'done'], ['Закупить продукты для барбекю', 'open']])
  assert.match(w.sent()[4].text, /Когда\? «Закупить продукты для барбекю»/)
})

test('their home said in words: the one sure place of the map is kept and the shops come; a street nobody can place is asked about again', async () => {
  const w = await world({ home: false }); await w.new('b1', BBQ)
  const { id: matter } = (await w.files())[0], tell = async (id, text) => { await said(w.sql, w.dir, { id, matter, text, now: w.now, live: true }); await w.turn() }
  await tell('h1', 'Живу на Calle Mar')
  assert.match(w.sent()[1].text, /Не нашёл на карте: Calle Mar\./); assert.equal(w.keys(w.sent()[1])[0], '🏠 Я сейчас дома')
  await tell('h2', 'Живу на Calle Sol 5, Adeje')
  assert.match(w.sent()[2].text, /🏠 Дом записал: Calle Sol 5, Adeje/); assert.equal(w.keys(w.sent()[2])[0], 'Mercadona · Calle Real · 450 м')
  assert.equal((await w.plain("SELECT * FROM tg_place_cards WHERE kind = 'home'", [])).length, 1)
})

test('🔒 «спасибо» bears nothing and sends nothing; everything said — nothing is asked, one card', async () => {
  const w = await world()
  const r = await w.new('m1', 'Спасибо, ты лучший!')
  assert.deepEqual([(await w.files()).length, w.calls.length, JSON.parse((await w.plain('SELECT answer FROM tg_facts WHERE id = ?', [r.id]))[0].answer).road], [0, 0, 'none'])
  await w.new('m2', 'Сегодня в 11 в Меркадоне куплю продукты, на 50 минут')
  assert.deepEqual([w.sent().length, w.sent('sendPhoto').length, (await w.files()).length], [0, 1, 1])
  assert.match(w.sent('sendPhoto')[0].caption, /Меркадона,\sCalle\sReal,\sсегодня\s11:00–11:50/, 'the point is the map\'s, the name is theirs')
})

test('a reminder is a line of the calendar: no matter, no card; one that comes again keeps its rhythm; an hour that is behind is tomorrow\'s', async () => {
  const w = await world()
  await w.new('m1', 'Напомни в 09:15 выключить чайник')
  await w.new('m2', 'Каждый день в 08:00 напоминай про таблетки')
  assert.deepEqual(readSchedule(w.dir).schedules.map((s) => [s.name, s.start, s.time, s.repeat, s.thread ?? null]), [['Выключить чайник', '2031-06-09', '09:15', 'once', null], ['Таблетки', '2031-06-10', '08:00', 'daily', null]])
  assert.deepEqual([(await w.files()).length, w.calls.length], [0, 0])
  assert.equal(w.io.reminded({ title: 'Выключить чайник', at: '2031-06-09 09:15', repeat: 'once' }), '🔔 Напомню сегодня в 09:15: «Выключить чайник»')
  assert.equal(w.io.reminded({ title: 'Таблетки', at: '2031-06-10 08:00', repeat: 'daily' }), '🔔 Напомню каждый день, начиная завтра в 08:00: «Таблетки»')
})

test('🔒 a place of the tree nobody has is refused; the list the head chooses from stands in its input', async () => {
  const w = await world()
  await w.new('m1', 'Надо бы разобрать гараж')
  assert.equal((await w.files())[0].project, 'focus/current')
  assert.match(w.inputs[0], /The matter is new.*«Как назвал маршрутизатор».* food\/shopping /s)
  assert.equal(soundPlan({ events: [], finish: false, project: 'home/upkeep' }, { tree: ['food/menu'] }).project, undefined)
  assert.doesNotMatch(plannerInput({ file: { title: 'x', state: 'open' }, events: [], entries: new Map(), fact: 'y', now: w.now }), /is new/)
})

test('«Пока не решил», by a press and by words: nothing more is asked, one card says when it comes back', async () => {
  for (const words of [false, true]) {
    const w = await world()
    const { matter } = await w.new('m1', PHRASE)
    if (words) { await said(w.sql, w.dir, { id: 'a1', matter, text: 'Пока не знаю, потом скажу', now: w.now, live: true }); await w.turn() } else await w.press(3)
    assert.deepEqual([(await w.open()).length, w.sent().length, w.sent('sendPhoto').length], [0, 1, 1], words ? 'words' : 'press')
    assert.match(w.sent('sendPhoto')[0].caption, /Сегодня,\sвремя\sещё\sне\sвыбрано\.\sНапомню\sзавтра\sв\s10:00/)
    const [s, ...more] = readSchedule(w.dir).schedules
    assert.deepEqual([s.start, s.time, s.ask ?? null, more.length], ['2031-06-10', '10:00', null, 0], 'the matter comes back by itself')
    assert.match(w.sent('editMessageText')[0].text, words ? /✅ Пока не знаю/ : /✅ Пока не решил/)
  }
})

test('answered in words: the place is taken from them, its message says so, a button of the old question does nothing', async () => {
  const w = await world()
  const { matter } = await w.new('m1', PHRASE), [q] = await w.open()
  await said(w.sql, w.dir, { id: 'a1', matter, text: 'В Лидл', words: 'ну давай в Лидл', now: w.now, live: true }); await w.turn()
  assert.deepEqual([JSON.parse((await w.events())[0].place).name, (await w.events()).length, (await w.open())[0].kind], ['Лидл', 1, 'when'])
  assert.deepEqual(await answer({ ...w.at, now: w.now }, { question: q.id, v: 0 }), { ok: false, why: 'answered' })
  assert.match(w.sent('editMessageText')[0].text, /✅ ну давай в Лидл/, 'their own words, not the retelling')
})

test('🔒 two quick presses are one; a button that is not there, an hour that is behind and a day with no room change nothing', async () => {
  const w = await world()
  await w.new('m1', PHRASE)
  const [q] = await w.open(), at = { ...w.at, now: w.now }
  const two = await Promise.all([answer(at, { question: q.id, v: 0 }), answer(at, { question: q.id, v: 1 })])
  assert.equal(two.filter((r) => r.ok && r.held).length >= 1, true)
  assert.equal(JSON.parse((await w.events())[0].place).name, 'HiperDino')
  await w.turn()
  const [when] = await w.open()
  assert.deepEqual([await answer(at, { question: when.id, v: 9 }), await answer(at, { question: when.id, v: 4 }), await answer(at, { question: 'zzzzzzzzzz', v: 0 })].map((r) => r.why), ['no-button', 'no-button', 'gone'])
  assert.equal((await answer({ ...at, now: day(9, 12) }, { question: when.id, v: 0 })).why, 'past')
  assert.equal((await answer({ ...at, now: day(9, 12, 30) }, { question: when.id, v: 2 })).why, 'no-hour')
  assert.equal((await w.open())[0].id, when.id, 'the question still waits')
  assert.deepEqual((await answer(at, { question: when.id, v: 2 })).took, 'at:2031-06-09 09:10', '«Подбери сам» — the first hour that fits')
})

test('a silent map and a silent engine of time: only what is known stands on the buttons, the talk goes on', async () => {
  const w = await world({ map: null, engine: false })
  await addMyPlace(w.plain, { name: 'Супермаркет у дома', lat: 28.1, lon: -16.7 })
  await w.new('m1', PHRASE)
  assert.deepEqual(w.keys(w.sent()[0]), ['Супермаркет у дома · 0 м', 'Пока не решил'], 'their own place, by its words')
  await w.press(0)
  assert.deepEqual(w.keys(w.sent()[1]), ['Пока не решил'])
  await w.press(0)
  assert.equal(w.sent('sendPhoto').length, 1)
})

test('two new things in one message: the second is asked after the first is answered; one who left is asked in a quarter of an hour', async () => {
  const w = await world()
  await w.new('m1', PHRASE); await w.new('m2', 'Надо бы разобрать гараж')
  assert.deepEqual([w.sent().length, (await w.open()).length], [1, 2])
  await w.press(3)
  assert.match(w.sent()[1].text, /Когда займёмся гаражом/)
  const x = await world()
  await x.new('m1', PHRASE); await x.new('m2', 'Надо бы разобрать гараж')
  x.now = day(9, 9, 16); await x.turn()
  assert.equal(x.sent().length, 2)
})

test('words that were only talk go on to the secretary, once, and the question stays; which words are the planner\'s', async () => {
  const w = await world()
  const { matter } = await w.new('m1', PHRASE)
  await said(w.sql, w.dir, { id: 'a1', matter, text: 'А что там с погодой?', now: w.now, live: true, talk: { text: 'the task', kind: 'talk' } }); await w.turn(); await w.turn()
  assert.deepEqual([w.runs, (await w.open()).length, w.sent('sendPhoto').length], [[[matter, 'А что там с погодой?', 'talk']], 1, 0])
  const rows = [['talk', null, true], ['hint', 'action', true], ['talk', 'event', false], ['plan', null, false], ['talk', 'action', false], ['text', 'event', true], ['research', null, true], ['build', 'event', true]]
  assert.deepEqual(rows.map(([kind, unit, open]) => forEngine({ kind, unit, open })), [true, true, true, true, false, false, false, false])
})

test('the account\'s limit: the words are kept, nothing is born yet; when it is back — hours later — the question comes by the minute\'s road', async () => {
  const w = await world()
  w.limit = day(9, 12).getTime()
  await w.new('m1', PHRASE)
  assert.deepEqual([(await w.files()).length, w.calls.length], [0, 0])
  w.limit = null; w.now = day(9, 12, 1); await work(w.sql, w.dir, w.io)
  assert.deepEqual([(await w.files()).length, w.sent().length, w.nudged], [1, 0, ['В какой магазин поедем?']])
})

test('a node with no planner behind its door: nothing is born, the face hears the words as before', async () => {
  const w = await world()
  w.io.think = async () => ({ ok: false, reason: 'no-door', byRun: true })
  const r = await w.new('m1', PHRASE)
  assert.deepEqual([(await w.files()).length, w.calls.length, JSON.parse((await w.plain('SELECT answer FROM tg_facts WHERE id = ?', [r.id]))[0].answer).road], [0, 0, 'face'])
})

test('🔒 a bot with two people: the question goes to the one who spoke', async () => {
  const w = await world({ allowed: ['11', '77'] })
  await w.new('m1', PHRASE)
  assert.deepEqual(w.sent().map((b) => String(b.chat_id)), ['77'])
})

test('what the card says of three shops, of one with no hour, of what the node does by itself', () => {
  const now = day(9, 9), q = { lang: 'ru', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, now }, at = (id, time) => ({ id, start: '2031-06-10', time, repeat: 'once', enabled: true })
  const ev = (n, entry) => ({ title: n, state: 'open', entry, minutes: 30, place: { name: n } })
  assert.deepEqual(planLines([ev('Икея', 'b'), ev('Леруа', 'a'), ev('Декатлон', null)], { schedules: [at('a', '10:00'), at('b', '12:00')] }, {}, q).lines, ['🗓 Леруа, завтра 10:00–10:30', '🗓 Икея, завтра 12:00–12:30', '🗓 Декатлон, время ещё не выбрано'])
  const act = (id, tool, more = {}) => ({ event: id, tool, state: 'ready', goal: 'написать пост', input: {}, ...more }), own = [{ id: 'e1', title: 'Пост', state: 'open', entry: null }]
  assert.deepEqual([[act('e1', 'secretary')], [act('e1', 'person', { input: { by: 'mail' } })], [act('e1', 'person')]].map((actions) => planLines(own, { schedules: [] }, {}, { ...q, actions }).lines), [['⚙️ Занимаюсь: написать пост'], ['✋ За тобой: написать пост'], ['🗓 время ещё не выбрано']])
})

/** The whole way with the power off at these writes: whoever thinks or shows and dies leaves its lease, the next one comes later. */
async function walk(off) {
  const w = await world(), steps = [() => w.new('m1', PHRASE), () => w.press(0), () => w.press(1), () => w.turn()]
  w.off = off
  calendarWrite = () => w.tick()
  try {
    for (const [i, go] of steps.entries()) {
      if (i === 1 || i === 2) { const want = i === 1 ? 'where' : 'when'; if ((await w.open())[0]?.kind !== want) { assert.equal(i, 1); continue } }
      for (let turn = 0; turn < 6; turn++) {
        const kind = [null, 'where', 'when'][i], left = kind && !(await w.open()).some((q) => q.kind === kind)
        try { await (left ? w.turn() : go()); break } catch (e) { if (!(e instanceof PowerOff)) throw e }
        w.now = new Date(w.now.getTime() + 125_000)
        for (;;) { try { await finishOwed(w.sql, w.dir); break } catch (e) { if (!(e instanceof PowerOff)) throw e } }
      }
    }
    const [f, ...more] = await w.files()
    return { w, writes: w.writes, end: JSON.stringify({ files: 1 + more.length, project: f.project, calendar: readSchedule(w.dir).schedules.map((s) => [s.name, s.place, s.minutes, s.ask ?? null, s.thread === f.id]), events: (await w.events()).map((e) => [e.title, e.state, JSON.parse(e.place)?.name]),
      questions: (await w.plain("SELECT kind, state, answer IS NOT NULL AS a, shown > 0 AS s FROM tg_questions WHERE kind != 'card' ORDER BY rowid", [])), owed: (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length, cards: w.sent('sendPhoto').length > 0, talk: (await w.plain("SELECT COUNT(*) AS n FROM chat_messages WHERE author LIKE 'person:%'", []))[0].n }) }
  } finally { calendarWrite = null }
}
test('the power goes off at every write of the whole way: one matter, one hour, the same questions, the card is there', async (t) => {
  t.mock.method(console, 'error', () => {})
  const whole = await walk([])
  assert.equal(whole.w.sent('sendPhoto').length, 1)
  let n = 0
  for (let k = SHARD; k <= whole.writes; k += OF) { assert.equal((await walk([k])).end, whole.end, `the power off at write ${k}`); n += 1 }
  t.diagnostic(`${whole.writes} writes, ${n} stops of this shard come to the same end`)
})
