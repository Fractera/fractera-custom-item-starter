// Samples of the planner in the general chat (core step 1011-6; npm run test:planner): a real SQLite, a real calendar file, a head that answers by the script, a false Telegram that keeps every call. His phrase of
// 24 December goes from the chat to its one card by presses alone — «где?» with real choices → «когда?» with hours that fit → the card — and the power goes off at every write. Beside it what must never
// happen: a matter born of «спасибо», a question about what was said, a shop a model thought up, two answers to one question.   `1/4` as its argument — a fourth of the stops.
import { confirmClock, personDir } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import fs, { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { clockKnown } from '../clock-ask.mjs'
import { setClock, zoneNow } from '../clock.mjs'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { answer, forEngine } from './answer.mjs'
import { choicesOf, shopsFor } from './choices.mjs'
import { cardsOn, matterDay } from './day-of.mjs'
import { cardPast, cardText, dayChat, overOn } from './day-chat.mjs'
import { finishOwed } from './hand.mjs'
import { liveIo, planLines } from './live.mjs'
import { closeDoor, inApp, keysOf, offerPlan, openDoor, seenNow, stateOf, takeOffer } from './desk.mjs'
import { comeIn, press as tap, takeUp, write } from './desk-door.mjs'
import { namedIn, soundPeople } from './guests.mjs'
import { dayDone } from '../day/done.mjs'
import { dayOf } from '../day/day.mjs'
import { placeAmong, planned, said, work, hoursIn } from './loop.mjs'
import { dayUndone, matterSheet, tickEvent, untickEvent } from './matter-sheet.mjs'
import { lastTime, lengthsIn } from './lasts.mjs'
import { nextAsk, shopOf } from './order.mjs'
import { plainNear, plainPick } from './picks.mjs'
import { placeOf } from './routes.mjs'
import { plannerInput, soundPlan } from './think.mjs'

// their shops and their home lie on Tenerife, and a place has a clock of its own (core step 1036-7): so they live by it, wherever the machine of this run stands
confirmClock(personDir, 'Atlantic/Canary'); setClock()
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
const buy = { title: 'Закупить продукты для барбекю', what: 'errand', day: '2031-06-14', minutes: 60 }, whom = { title: 'Решить, кого позвать', what: 'invite' }, party = { title: 'Барбекю', what: 'company', day: '2031-06-14', minutes: 180 }
Object.assign(FORMS, {
  [BBQ]: { title: 'Барбекю', project: 'food/shopping', events: [party, whom, buy], ask: { about: 'where', text: 'Где будешь закупать продукты?', find: 'супермаркет' }, finish: false },
  // as the real head answered: no event, no kind of place — both stand with the question that was open
  [ODD]: { events: [], ask: { about: 'where', text: 'В каком магазине рядом с домом закупишься?' }, finish: false },
  'Живу на Calle Sol 5, Adeje': { events: [], home: 'Calle Sol 5, Adeje', finish: false },
  'Живу на Calle Mar': { events: [], home: 'Calle Mar', finish: false },
  'Позову Аню и Серёжу с семьёй': { events: [], finish: false, decided: true, people: ['Аня', 'Серёжа с семьёй', 'Пётр'] },
  'В пятницу в 18': { events: [errand({ title: 'Закупить продукты для барбекю', day: '2031-06-13', at: '18:00', minutes: 60 })], finish: false },
  'В первом и в Лидле': { events: [], finish: false, picks: [1, 2, 9] },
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
  confirmClock(data)
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const plain = sqlOnFile(new Database(':memory:')), env = { SERVICE_DATA_DIR: data, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }, w = { dir, env, plain, writes: 0, off: [], calls: [], runs: [], inputs: [], now: day(9, 9), n: 100, nudged: [], how: [], asked: [] }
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
  const head = async (p, input, how) => { w.how.push([p, how?.model ?? null]); if (p === 'people') { w.asked.push(input); return { ok: true, decision: w.people ?? { people: [] } } } w.inputs.push(input); const t = (/the person said: «([^]*)»$/.exec(input) ?? /the person asked «([^]*)», was answered/.exec(input))[1]; return w.limit ? { ok: false, reason: 'limit', until: w.limit } : { ok: true, decision: structuredClone(FORMS[t]) } }
  w.io = { ...liveIo({ sql: w.sql, dir, root: ROOT, env, lang: 'ru', fetchImpl, clock: () => w.now, find, day: count, think: head }), run: async (file, text, talk) => { w.runs.push([file.id, text, talk?.kind]); return { ok: true } }, tools: undefined, say: async (l) => { w.nudged.push(...l.map((x) => x.q.text)); return { ok: true } } }
  w.new = async (id, text) => { const r = await planned(w.sql, dir, { id, text, title: 'Как назвал маршрутизатор', tg: '77', msg: 5, now: w.now }); await w.turn(); return r }
  w.turn = () => work(w.sql, dir, w.io, { live: true })
  w.files = async () => plain('SELECT * FROM tg_nodes ORDER BY rowid', [])
  w.open = async () => plain("SELECT * FROM tg_questions WHERE state = 'open' ORDER BY shown DESC, rowid DESC", [])
  w.door = () => ({ ...w.at, person: { who: '77', alone: true }, now: w.now, fetchImpl })
  w.tap = async (v, more = {}) => { const [q] = await w.open(), r = await tap(w.door(), { question: q.id, v, ...more }); await w.turn(); return r }
  w.write = async (text, more = {}) => { const r = await write(w.door(), { text, ...more }); await w.turn(); return r }
  w.desk = async () => { const list = await w.lines(); for (const m of list) assert.doesNotMatch(m.text, /undefined|null|NaN|\[object/, `a broken word in «${m.text}»`); return list }
  w.lines = async () => (await plain("SELECT * FROM chat_messages WHERE chat_id LIKE 'day-%' ORDER BY at, rowid", [])).map((m) => ({ ...m, mine: m.author.startsWith('person:') }))
  w.said = async () => (await w.desk()).map((m) => `${m.mine ? 'я: ' : ''}${m.text.split('\n')[0].replace(/\*\*/g, '')}`)
  w.now2 = async () => { const [q] = await w.open(); return q ? { kind: q.kind, keys: keysOf({ ...q, about: JSON.parse(q.about ?? 'null'), buttons: JSON.parse(q.buttons) }, { lang: 'ru' }).slice(0, -1).flat().map((k) => k.label) } : null }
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

test('his phrase of 24 December: the bot has one message with the way in; in the planner — the shops near with their reasons → the hours before 13:00 → one card there', async () => {
  const w = await world(), { matter } = await w.new('m1', PHRASE), [way, ...rest] = w.sent()
  assert.match(way.text, /^<b>🗓 Планировщик<\/b>\nОчень надеюсь, что помогу/)
  assert.deepEqual([w.keys(way), rest.length, w.sent('sendPhoto').length], [['Перейти к планировщику'], 0, 0])
  assert.match(way.reply_markup.inline_keyboard[0][0].web_app.url, /\/ru\/tg\/plan$/)
  assert.deepEqual(await w.said(), [`я: ${PHRASE}`, 'Где берём: «Закупить продукты»? Нажми на магазин: покажу его на карте.'], 'their words stand there already')
  assert.deepEqual(await w.now2(), { kind: 'where', keys: ['HiperDino', 'Mercadona', 'Lidl', '🔍 Найти свой', 'Пока не решил'] }, 'a shop with no name is not offered, «Магнит» is not on the map')
  await comeIn(w.door(), {})
  assert.match(w.sent('editMessageText')[0].text, /Давай начнём планирование![^]*(?:переходит к планировщику|Разговор идёт у планировщика)/)
  assert.deepEqual(w.sent('editMessageText')[0].reply_markup.inline_keyboard, [], 'the button is gone')
  w.now = day(9, 9, 1)
  assert.equal((await w.tap('next')).why, 'nothing', '🔒 «Дальше» with nothing chosen ends nothing')
  assert.equal((await w.tap('pick:1')).ok, true)
  assert.deepEqual((await w.now2()).keys, ['HiperDino', '✅ Mercadona', 'Lidl', '🔍 Найти свой', 'Дальше · выбрано 1'])
  await w.tap('next')
  assert.deepEqual(await w.now2(), { kind: 'when', keys: ['🕐 09:20', '🕐 09:50', 'Подбери сам', 'Пока не решил'] })
  w.now = day(9, 9, 2)
  await w.tap('b:1')
  // 4374, 4376: how long it takes is asked, never put in silence
  assert.deepEqual(await w.now2(), { kind: 'long', keys: ['30 минут', '1 час', '1,5 часа', '2 часа', 'Пока не знаю'] })
  await w.write('минут на 50')
  const [ev, ...more] = await w.events(), s = readSchedule(w.dir).schedules
  assert.deepEqual([more.length, JSON.parse(ev.place), ev.minutes, ev.state], [0, { name: 'Mercadona', lat: 28.1, lon: -16.7, address: 'Calle Real, 5, Adeje' }, 50, 'open'])
  assert.deepEqual(s.map((x) => [x.start, x.time, x.minutes, x.place.name, x.what, x.thread === matter]), [['2031-06-09', '09:50', 50, 'Mercadona', 'errand', true]], 'one hour, no question left on the calendar')
  const talk = await w.desk(), card = talk.at(-1)
  assert.match(card.text, /Продукты на праздник[^]*Mercadona, Calle Real, сегодня 09:50–10:40[^]*Выезжай\sв\s09:35/)
  assert.deepEqual(JSON.parse(card.parts)[1].data.rows.flat().map((k) => k.label), ['Перейти в чат дела', 'План дня', 'Изменить'])
  assert.deepEqual([talk.filter((m) => m.mine).map((m) => m.text), w.sent().length, w.sent('sendPhoto').length, w.nudged.length, (await w.open()).length], [[PHRASE, 'Выбрано: Mercadona', 'Выбрано: сегодня 09:50', 'минут на 50'], 1, 0, 0, 0], 'the bot heard one message in all')
  assert.equal((await w.plain('SELECT * FROM chat_messages WHERE chat_id = ? AND author = ?', [matter, 'person:telegram-77'])).length, 1, 'their words stand in the talk of the matter')
})

test('1011-14, the living invitation: it goes at once with its button, takes the button from the one before, is kept when they come in, leaves when nothing was asked; whoever writes in the bot is not in the app', async () => {
  const w = await world(), fetchImpl = async (url, init) => { const method = String(url).split('/').pop(); w.calls.push({ method, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ ok: true, result: { message_id: ++w.n } })) }
  const go = (of, line, more = {}) => openDoor(w.env, { chat: '77', lang: 'ru', line, of, fresh: true, now: w.now, ...more }, fetchImpl)
  seenNow(w.env, w.now)
  assert.equal((await go('new:1', 'Май у моря & <чудесно>!')).ok, true)
  const [one] = w.sent(), first = w.n
  assert.match(one.text, /Планировщик<\/b>\nМай у моря &amp; &lt;чудесно&gt;!$/)
  assert.deepEqual(one.reply_markup.inline_keyboard.flat().map((k) => k.text), ['Перейти к планировщику'])
  assert.deepEqual([(await go('new:1', 'Ещё раз')).stands, w.sent().length], [true, 1], 'one fact, one invitation')
  await go('new:2', 'Стоматолог, правильное дело.')
  assert.deepEqual([w.sent().length, w.sent('editMessageReplyMarkup').map((b) => [b.message_id, b.reply_markup.inline_keyboard])], [2, [[first, []]]], 'one live button in the chat')
  assert.equal(await closeDoor(w.env, { of: 'new:1' }, fetchImpl), false, 'another\'s invitation is not taken back')
  assert.equal(await closeDoor(w.env, { of: 'new:2' }, fetchImpl), true)
  assert.equal(w.sent('deleteMessage').length, 1)
  await go('new:3', 'Барбекю <вкусно>!')
  await comeIn({ ...w.door(), fetchImpl })
  assert.match(w.sent('editMessageText')[0].text, /Барбекю &lt;вкусно&gt;![^]*(?:переходит к планировщику|Разговор идёт)/)
  assert.equal(await closeDoor(w.env, { of: 'new:3' }, fetchImpl), false, 'they came in by it: it stays')
  // the engine's own way in, later in the talk: as before — nothing to whoever is in the app, one that stands is enough; its words are the line of the first words
  w.now = day(9, 9, 5); assert.equal(inApp(w.env, w.now), false)
  await planned(w.sql, w.dir, { id: 'line', text: PHRASE, tg: '77', msg: 6, now: w.now, line: 'Праздничный стол сам себя не накроет!' }); await w.turn()
  assert.match(w.sent().at(-1).text, /Праздничный стол сам себя не накроет!$/)
})

test('1011-14, «Запланировать» under an ordinary answer: the question waits in one small file and nowhere else; the press begins a plan of it and of what they were told — once, within a day', async () => {
  const w = await world(), Q = 'Потерял паспорт, какие шаги?', told = 'Сначала заяви в полицию. Потом позвони в консульство.', rows = async () => { let n = 0; for (const { name } of await w.plain("SELECT name FROM sqlite_master WHERE type = 'table'", [])) n += (await w.plain(`SELECT COUNT(*) AS n FROM "${name}"`, []))[0].n; return n }
  FORMS[Q] = { title: 'Утерянный паспорт', project: 'travel/routes', events: [{ title: 'Заявить в полицию', what: 'errand', day: '2031-06-09' }], ask: { about: 'where', text: 'Ты сейчас в городе или в пути?', options: ['В городе', 'В пути'] }, finish: false }
  FORMS['В пути'] = { events: [], finish: false, later: true }
  const before = await rows(), id = offerPlan(w.env, { text: Q, title: 'Паспорт', answer: told }, w.now)
  assert.match(id, /^[A-Za-z0-9_-]{8,64}$/)
  assert.equal(await rows(), before, 'not a row in the database: no matter, no message, no fact')
  assert.deepEqual(await takeUp(w.door(), { offer: 'mfz1q2w3-unknown1' }), { ok: true, begun: false }, 'another id begins nothing')
  assert.deepEqual(await takeUp(w.door(), { offer: id }), { ok: true, begun: true }); await w.turn()
  assert.match(w.inputs.at(-1), /The new fact: the person asked «Потерял паспорт, какие шаги\?», was answered «Сначала заяви[^»]*» and now wants it planned/)
  const [file, ...more] = await w.files(), talk = await w.desk()
  assert.deepEqual([file.title, more.length, talk.filter((m) => m.mine).map((m) => m.text)], ['Утерянный паспорт', 0, [Q]], 'their question stands in the chat of the day as theirs, one matter is born')
  assert.deepEqual([talk.at(-1).text, await w.now2()], ['Ты сейчас в городе или в пути?', { kind: 'spot', keys: ['В городе', 'В пути', '📍 Адрес или точка на карте', 'Пока не решил'] }], 'nothing is bought: the head\'s own question, never «Где берём»')
  assert.equal((await w.tap('b:1')).ok, true); assert.equal(w.inputs.at(-1).endsWith('the person said: «В пути»'), true, 'the head\'s own answers are keys, and the head hears the one pressed')
  assert.deepEqual((await w.plain("SELECT kind, text FROM tg_thread_events WHERE thread = ? AND kind = 'found'", [file.id])).map((r) => r.text), [told], 'what they were told stays with the matter')
  assert.deepEqual(await takeUp(w.door(), { offer: id }), { ok: true, begun: false }); await w.turn()
  assert.equal((await w.files()).length, 1, 'a second press of the same key begins no second matter')
  const late = offerPlan(w.env, { text: Q }, w.now)
  assert.equal(takeOffer(w.env, late, new Date(w.now.getTime() + 25 * 3600_000)), null, 'a day later its words are gone')
  const many = Array.from({ length: 12 }, (_, i) => offerPlan(w.env, { text: `Вопрос ${i}` }, w.now))
  assert.deepEqual([takeOffer(w.env, many[1], w.now), takeOffer(w.env, many[11], w.now)?.text, offerPlan(w.env, { text: '  ' }, w.now)], [null, 'Вопрос 11', null], 'the last ten; no words — no key')
})

test('🔒 1011-14: «Где берём» is said only of what is bought: papers, a parcel, the police are asked about as they are, once; a kind of place that was named is looked for on the map in words of its own', async () => {
  const go = async (form) => { const w = await world(); FORMS['Надо съездить'] = { title: 'Дело', project: 'family/plans', finish: false, ...form }; seenNow(w.env, w.now); await w.write('Надо съездить'); return w }
  const get = { title: 'Получить свидетельство', what: 'errand', day: '2031-06-09' }
  let w = await go({ events: [get], ask: { about: 'where', text: 'Она умерла дома или в больнице?' } })
  assert.deepEqual([(await w.desk()).at(-1).text, (await w.now2()).keys], ['Она умерла дома или в больнице?', ['📍 Адрес или точка на карте', 'Пока не решил']])
  await w.tap('later'); assert.equal((await w.now2()).kind, 'when', 'its place is not asked twice')
  w = await go({ events: [get] }); assert.match((await w.desk()).at(-1).text, /^\*\*Где это будет\?\*\* «Получить свидетельство»$/, 'the head asked nothing: a plain question of the code')
  w = await go({ events: [get], ask: { about: 'where', text: 'В какой МФЦ?', find: 'супермаркет' } })
  assert.match((await w.desk()).at(-1).text, /^\*\*Куда едем: «Получить свидетельство»\?\*\*/, 'a kind of place is named: the map, and no word of buying')
  w = await go({ events: [{ ...get, title: 'Купить подарок маме' }], ask: { about: 'where', text: 'Где купим?' } })
  assert.match((await w.desk()).at(-1).text, /^\*\*Где берём: «Купить подарок маме»\?\*\*/, 'negative: what is bought keeps its shops')
})

test('1011-14, several plans of one message: thought over side by side, one question at a time; the word that it thought becomes the one way in, and gives its button back when nothing was asked', async () => {
  const w = await world(), at = { chat: '77', lang: 'ru', fresh: true, now: w.now }, fetchImpl = w.door().fetchImpl, list = 'Гараж и праздник, беру!\n🗓 Гараж\n🗓 Продукты <сегодня>'
  const keep = (id, text) => planned(w.sql, w.dir, { id, text, tg: '77', msg: 5, now: w.now }), a = await keep('one', 'Надо бы разобрать гараж'), b = await keep('two', PHRASE)
  const way = await openDoor(w.env, { ...at, line: list, voice: '🗂 Личный Штаб', of: [a.id, b.id], into: 55 }, fetchImpl), [door] = w.sent('editMessageText')
  assert.deepEqual([way.ok, w.sent().length, door.message_id, door.text, w.keys(door)], [true, 0, 55, '<b>🗂 Личный Штаб</b>\nГараж и праздник, беру!\n🗓 Гараж\n🗓 Продукты &lt;сегодня&gt;', ['Перейти к планировщику']], 'nothing new is sent: the same message, its words, the button')
  // the second thought ends while the question of the first is on its way to the person
  const { tell, think } = w.io, late = (ms) => new Promise((r) => setTimeout(r, ms)), gate = () => { let open = () => {}; const p = new Promise((r) => { open = r }); return { p, open } }, both = gate(), onItsWay = gate()
  let began = 0, together = false
  w.io.think = async (...x) => { began += 1; if (began === 2) { together = true; both.open(); await Promise.race([onItsWay.p, late(5000)]) } else await Promise.race([both.p, late(5000)]); return think(...x) }
  w.io.tell = async (x) => { onItsWay.open(); await late(200); return tell(x) }
  await Promise.all([w.turn(), w.turn()])
  const open = await w.open()
  assert.deepEqual([began, together], [2, true], 'side by side: the second begins before the first has ended')
  assert.deepEqual([open.length, open.filter((q) => q.shown > 0).length, (await w.files()).length], [2, 1, 2], 'both matters are born, one of them asks')
  assert.equal(w.sent().length, 0, 'the way in stands: no invitation of its own')
  await w.turn(); assert.equal((await w.open()).filter((q) => q.shown > 0).length, 1, 'the other one waits for the answer')
  const today = await stateOf(w.sql, { day: '2031-06-09' }), other = await stateOf(w.sql, { day: '2031-07-01' })
  assert.deepEqual([today.thinking, Boolean(today.question?.keys.length)], [false, true], 'the question stands with its keys, no «Думаю…» over them while the other one waits')
  assert.deepEqual([other.thinking, other.question], [false, null], 'nor does another day think')
  await comeIn(w.door())
  assert.match(w.sent('editMessageText').at(-1).text, /^<b>🗂 Личный Штаб<\/b>\nГараж и праздник, беру!\n🗓 Гараж\n🗓 Продукты &lt;сегодня&gt;\n\n<i>✓/)
  // nothing was asked: the message stays whole, only its button goes
  await openDoor(w.env, { ...at, line: list, of: ['new:5', 'new:6'], into: 56 }, fetchImpl)
  assert.equal(await closeDoor(w.env, { of: 'new:5', keep: true }, fetchImpl), false, 'one of them alone does not take it')
  assert.equal(await closeDoor(w.env, { of: ['new:5', 'new:6'], keep: true }, fetchImpl), true)
  assert.deepEqual([w.sent('editMessageReplyMarkup').at(-1), w.sent('deleteMessage').length], [{ chat_id: '77', message_id: 56, reply_markup: { inline_keyboard: [] } }, 0])
})

test('🔒 «где ты сейчас?» is answered by words: with the phone\'s point their word names it; words nobody could take are said to be so, never met with silence or the same line', async () => {
  const w = await world({ home: false }), point = { lat: 28.11, lon: -16.71 }
  FORMS['Абракадабра'] = { events: [], finish: false }; FORMS['Это дача'] = { events: [], finish: false }
  seenNow(w.env, w.now); await w.write(BBQ)
  await w.write('Абракадабра')
  assert.match((await w.desk()).at(-1).text, /^Этого я не понял\. Начнём с главного/)
  assert.equal((await w.now2()).keys.length, 4, 'its keys stand under it')
  const heads = w.inputs.length
  await comeIn(w.door(), { point })
  await w.write('Я дома')
  assert.equal(w.inputs.length, heads, 'words this plain need no head')
  assert.deepEqual((await w.plain('SELECT name, lat FROM tg_my_places', [])), [{ name: 'Дом', lat: 28.11 }])
  assert.equal((await w.now2()).kind, 'spot')
  const v = await world({ home: false })
  seenNow(v.env, v.now); await comeIn(v.door(), { point }); await v.write(BBQ)
  assert.match((await v.desk()).at(-1).text, /Как его назовём/)
  await v.write('Это дача')
  assert.deepEqual([(await v.plain('SELECT name FROM tg_my_places', [])), (await v.now2()).kind], [[{ name: 'Это дача' }], 'spot'])
  for (const t of ['недалеко от дома', 'я не дома', 'сейчас еду с дачи']) assert.equal(plainPick({ kind: 'here', buttons: [] }, t), null, t)
})

test('🔒 his trial of 24 December, 13:43 (4233), in the planner: where you are → where the barbecue is → near what → which shops → whom → when → the card; a complaint is no answer', async () => {
  const w = await world({ home: false }), HOME = { lat: 28.1, lon: -16.7 }, SPOT = { name: 'Miraverde', address: 'Adeje', lat: 28.13, lon: -16.74 }
  seenNow(w.env, w.now); await w.write(BBQ, { model: 'haiku' })
  assert.deepEqual([w.sent().length, w.how[0]], [0, ['planner', 'haiku']], 'they are in the app: the bot is silent; the model of the field thinks')
  assert.deepEqual(await w.now2(), { kind: 'here', keys: ['🏠 Дом', '💼 Работа', 'Назову сам', '📍 На карте'] }, 'not one shop of the map')
  await w.write(ODD)
  assert.deepEqual(await w.now2(), { kind: 'here', keys: ['📍 Взять точку с телефона', '🗺 Показать на карте'] }, '«я сейчас дома» is heard: only the place of that home is asked')
  assert.match((await w.desk()).at(-1).text, /^Понял, ты дома\. \*\*Где твой дом\?\*\*/)
  assert.deepEqual(await w.tap('home'), { ok: false, why: 'need-place', as: 'home' }, 'no point — the screen asks the phone')
  await w.tap('home', { place: HOME })
  assert.equal((await w.plain("SELECT * FROM tg_place_cards WHERE kind = 'home'", [])).length, 1)
  assert.match((await w.desk()).at(-1).text, /Где будет «Барбекю»\?/)
  assert.deepEqual(await w.now2(), { kind: 'spot', keys: ['🏠 Дома', '📍 Адрес или точка на карте', 'Пока не решил'] })
  await w.tap('map', { place: SPOT })
  assert.deepEqual(await w.now2(), { kind: 'near', keys: ['Рядом с домом', 'Где будет «Барбекю»'] })
  await w.write('Дома и там, где барбекю')
  assert.equal((await w.now2()).kind, 'where')
  await w.write('В первом и в Лидле')
  assert.deepEqual([(await w.now2()).kind, w.asked.length, (await w.now2()).keys], ['guests', 0, ['Пока не решил']], '🔒 no record names anybody — no head is asked and not one name stands there')
  assert.match((await w.desk()).at(-1).text, /Кого позовём\?\*\* Напиши имена/)
  await w.write('Позову Аню и Серёжу с семьёй')
  const q = (await w.plain("SELECT * FROM tg_questions WHERE kind = 'guests' AND state = 'answered'", []))[0]
  assert.equal(q.answer, 'Аня, Серёжа с семьёй', 'a name they did not say is dropped')
  assert.equal((await w.now2()).kind, 'long', 'one length for the whole trip, before its hour')
  await w.tap('b:1')
  assert.equal((await w.now2()).kind, 'when')
  await w.tap('b:0')
  const events = await w.events(), hours = readSchedule(w.dir).schedules
  assert.deepEqual(events.filter((e) => e.what === 'errand').map((e) => [e.title, JSON.parse(e.place).name, e.minutes]), [['Закупить продукты для барбекю', 'Mercadona', 30], ['Закупить продукты для барбекю: Lidl', 'Lidl', 30]], 'two shops — two events that share the hour')
  assert.equal(hours.filter((s) => s.what === 'errand').length, 2)
  assert.match((await w.desk()).at(-1).text, /\*\*Барбекю\*\*[^]*Mercadona[^]*Lidl[^]*👥 Аня, Серёжа с семьёй/)
  assert.equal((await w.open()).length, 0)
})

test('🔒 people are offered only by their own records: a name past the record, a record that speaks against somebody, a record of the plan itself', async () => {
  const w = await world(), at = Math.floor(day(1, 9) / 1000), put = (id, text) => w.plain("INSERT INTO tg_thread_events (id, thread, at, kind, text, status) VALUES (?, 'old1', ?, 'said', ?, 'done')", [id, at, text])
  await put('r1', 'Отлично посидели на шашлыках с Аней и Серёжей'); await put('r2', 'Был в гостях у Вити, больше с Витей не хочу'); await put('r3', 'купил молоко')
  const say = (name, record, more = {}) => ({ name, record, together: true, against: false, ...more })
  const list = [{ text: 'Был в гостях у Вити, больше с Витей не хочу', at }, { text: 'Отлично посидели на шашлыках с Аней и Серёжей', at }]
  w.people = { people: [say('Аня', 2), say('Серёжа', 2), say('Ольга', 2), say('Витя', 1, { against: true }), say('Пётр', 7), say('Аня', 1), say('Серёжа', 1)] }
  assert.deepEqual(soundPeople(w.people, list).map((p) => p.name), ['Аня', 'Серёжа'])
  assert.deepEqual([namedIn('Аня', 'позвать Аню'), namedIn('Оля', 'около дома'), namedIn('Серёжа', 'с Сережей'), namedIn('Серёжа', 'сервис')], [true, false, true, false])
  seenNow(w.env, w.now); await w.write(BBQ)
  await w.tap('home'); await w.tap('later') // the barbecue is at home, the shops are not decided
  const q = await w.now2()
  assert.equal(q.kind, 'guests')
  assert.equal(w.asked.length, 1)
  assert.doesNotMatch(w.asked[0], /молоко|барбекью/i, 'what names nobody and the plan itself are not read')
  assert.deepEqual([...q.keys].sort(), ['Аня', 'Пока не решил', 'Серёжа'].sort())
  await w.tap('pick:0'); await w.tap('next')
  assert.equal((await w.now2()).kind, 'when')
})

test('one\'s own shop: found by the finder it stands first and chosen, the list names it; kept in «Мои места» only when they say so', async () => {
  const w = await world()
  await w.new('m1', PHRASE)
  const own = { name: 'Мясо у Хуана', address: 'Calle El Acebuche', lat: 28.12, lon: -16.73 }
  assert.deepEqual(await w.tap('own'), { ok: false, why: 'need-place', as: 'shop' })
  await w.tap('own', { place: own })
  assert.deepEqual((await w.now2()).keys, ['✅ Мясо у Хуана', 'HiperDino', 'Mercadona', 'Lidl', '🔍 Найти свой', 'Дальше · выбрано 1'])
  assert.match((await w.desk()).at(-1).text, /1\. Мясо у Хуана/)
  assert.equal((await w.plain("SELECT * FROM tg_my_places WHERE name = 'Мясо у Хуана'", [])).length, 0)
  await w.tap('own', { place: { ...own, name: 'Рыба' }, keep: true })
  assert.equal((await w.plain("SELECT * FROM tg_my_places WHERE name = 'Рыба'", [])).length, 1)
})

test('🔒 a day is a matter: one chat for a day about any plans; a question left open goes over to the new day, the old chat says so', async () => {
  const w = await world(), chats = async () => (await w.plain("SELECT chat_id, id, text FROM chat_messages WHERE chat_id LIKE 'day-%' ORDER BY at, rowid", []))
  await w.new('m1', PHRASE); await w.new('m2', 'Надо бы разобрать гараж')
  assert.deepEqual([...new Set((await chats()).map((m) => m.chat_id))], ['day-2031-06-09'], 'two plans, one chat')
  w.now = day(10, 9); await comeIn(w.door(), {}); await comeIn(w.door(), {})
  const [q] = await w.open(), of = (d) => chats().then((l) => l.filter((m) => m.chat_id === `day-2031-06-${d}`))
  assert.deepEqual((await of(10)).map((m) => m.id), [`ask-${q.id}-2031-06-10`], 'once, however often they come in')
  assert.match((await of('09')).at(-1).text, /перешёл в чат/)
})

test('🔒 where a card stands (4293, 4364): a preliminary plan — today alone, also after midnight; from the first event agreed — on every day of its events, the ones done too; it never stands nowhere', async () => {
  const w = await world(), on = async (d, today) => (await cardsOn(w.plain, readSchedule(w.dir), { day: `2031-06-${d}`, today: `2031-06-${today}` })).map((c) => [c.title, c.draft, c.late ?? false])
  const only = async (today, where, want) => { for (const d of ['08', '09', '10', '11', '12', '13', '14', '15']) assert.deepEqual(await on(d, today), where.split(' ').includes(d) ? [d === today || !want[2] ? want : [want[0], want[1], false]] : [], `today ${today}, day ${d}`) }
  seenNow(w.env, w.now); await w.write(BBQ)
  await only('09', '09', ['Барбекю', true, false]) // Saturday was said, and the first thing to do may still be tomorrow or tonight
  await only('10', '10', ['Барбекю', true, false])
  for (const v of ['home', 'pick:0', 'next', 'later']) await w.tap(v)
  await w.write('В пятницу в 18')
  await only('09', '13 14', ['Барбекю', false, false])
  await w.plain("UPDATE tg_events SET state = 'done' WHERE what = 'errand'", [])
  await only('13', '13 14', ['Барбекю', false, false])
  await only('15', '13 14 15', ['Барбекю', false, true]) // it is behind and nobody said how it went
  const [f] = await w.files(), e = await w.events(), plan = { schedules: [] }, at = (events, more = {}) => matterDay({ file: { state: 'open' }, events, plan, today: '2031-06-09', ...more })
  assert.equal(f.state, 'open'); assert.ok(e.length)
  const friday = { id: 'a', what: 'errand', state: 'open', day: '2031-06-13' }, said = (answer) => [{ kind: 'when', state: 'answered', about: { event: 'a' }, answer }]
  assert.deepEqual([at([friday]), at([friday], { questions: said('в пятницу') }), at([friday], { questions: said('later') })], [{ day: '2031-06-09', draft: true }, { day: '2031-06-13', draft: false }, { day: '2031-06-09', draft: true }], 'a day they named themselves is enough, with no hour')
  assert.deepEqual(at([{ ...friday, state: 'done' }], { file: { state: 'done' } }), { day: '2031-06-13', draft: false })
  // the matters born before the engine: «время прошло» is a question about silence, never about what is done
  const bought = { ...friday, state: 'done', day: '2031-06-07' }, call = { id: 'b', what: 'call', state: 'open', day: null }
  assert.deepEqual([at([bought]), at([bought, call]), at([{ ...bought, state: 'open' }], { questions: said('в субботу') })], [{ day: '2031-06-07', draft: false }, { day: '2031-06-09', draft: false }, { day: '2031-06-09', draft: false, late: true }], 'done — its own day; something is still wanted — today, and no reproach; an hour nobody spoke of is asked about')
  assert.deepEqual([at([]), at([{ ...friday, state: 'replaced' }]), at([{ ...friday, state: 'cancelled' }])], [{ day: null, draft: false }, { day: null, draft: false }, { day: '2031-06-09', draft: true }], 'history alone is no plan')
  assert.equal(at([{ ...bought, day: null, ended_at: Math.floor(day(8, 12).getTime() / 1000) }]).day, '2031-06-08', 'an hour that left the calendar: the day it was ticked')
  // 4778: is anything of it left on this day — what is done stands small there, whatever is still wanted keeps the big card in the day they are in
  const overIn = (events, day, more = {}) => overOn({ file: { state: 'open' }, events, plan, ...more }, { today: '2031-06-09', day }), ticked = { ...bought, ended_at: 1000 }
  assert.deepEqual([overIn([ticked], '2031-06-07'), overIn([ticked, call], '2031-06-07'), overIn([ticked, call], '2031-06-09'), overIn([ticked, friday], '2031-06-13'), overIn([ticked, friday], '2031-06-07'), overIn([friday], '2031-06-13')], [{ at: 1000_000 }, { at: 1000_000 }, null, null, { at: 1000_000 }, null])
  assert.deepEqual([overIn([friday], '2031-06-13', { file: { state: 'cancelled', updated_at: 7 }, closedAt: 5000 }), overIn([bought], '2031-06-07')], [{ at: 5000 }, { at: null }], 'a matter that is over is dealt with everywhere; a tick nobody knows the moment of is a tick')
  assert.deepEqual(cardPast({ file: { title: 'Продукты' }, events: [{ ...friday, state: 'open' }], card: { draft: true }, plan }, { lang: 'ru', zone: w.at.zone, today: '2031-06-09', day: '2031-06-09' }), { title: 'Продукты', line: 'Предварительный план, пт, 13 июня', waits: true }, 'thin under other keys, and it still waits')
  const behind = { schedules: [{ id: 'x', start: '2031-06-08', time: '11:00', repeat: 'once', enabled: true, thread: 'm' }] }
  assert.match(cardText({ file: { title: 'Банк' }, events: [{ ...call, title: 'Позвонить в банк', state: 'now', entry: 'x', minutes: 15 }], actions: [], people: [], card: { draft: false, late: true }, plan: behind }, { lang: 'ru', zone: w.at.zone, now: w.now, today: '2031-06-09' }), /^\*\*Банк\*\*\n📞 [^\n]*11:00–11:15\nВремя прошло/, 'an hour behind is named, never «ещё не выбрано»')
})

test('🔒 the chat of a day (4288, 4293): the card is counted at the reading — a preliminary one today, the hour that moved in it at once, a thin line in the day it left, a closed one says so nowhere but on its last day', async () => {
  const w = await world(), read = async (d = null, more = {}) => dayChat(w.sql, { dir: w.dir, day: d && `2031-06-${d}`, lang: 'ru', zone: w.at.zone, now: w.now, ...more }), raw = (r) => r.messages.map((m) => m.parts.find((p) => p.type === "text").text), says = (r) => raw(r).map((t) => t.replaceAll("\u2060", ""))
  seenNow(w.env, w.now); await write(w.door(), { text: BBQ, model: 'sonnet' }); w.now = day(9, 9, 1); await w.turn()
  const first = await read(), [mine, card, ask] = first.messages
  assert.deepEqual([first.day, first.today, first.messages.length, mine.parts[0].text, ask.metadata.ask !== undefined], ['2031-06-09', '2031-06-09', 3, BBQ, true], 'their words, the card, the question')
  assert.equal(card.parts[0].text, '**Предварительный план**\nБарбекю, сб, 14 июня\nНичего ещё не назначено.')
  assert.deepEqual(card.parts[1].data.rows.flat().map((k) => k.label), ['Перейти в чат дела', 'Артефакт', 'Изменить'])
  assert.deepEqual(card.metadata.past, { title: 'Барбекю', line: 'Предварительный план, сб, 14 июня', aside: null, picture: null, sign: '📁', href: card.parts[1].data.rows[0][0].href, waits: true }, '4319, 4778: what the card becomes above new keys')
  for (const v of ['home', 'pick:0', 'next', 'later']) await w.tap(v)
  await w.write('В пятницу в 18')
  const today = await read(), friday = await read('13')
  assert.deepEqual([says(today).filter((t) => /^Барбекю.* →/.test(t)), says(today).some((t) => t.includes('**Барбекю**') || t.includes('Предварительный'))], [['Барбекю: закупить продукты для барбекю → 13 июн, 18:00'], false], 'one small card stays, never a second big one')
  const gone = today.messages.find((m) => m.metadata.small)?.metadata.small
  assert.deepEqual([gone.title, gone.aside, gone.href, /^Вы отметили это \d+ [а-я]+( \d{4})?, \d\d:\d\d:\d\d$/.test(gone.line)], ['Барбекю: закупить продукты для барбекю', '→ 13 июн, 18:00', '/ru/tg/plan?day=2031-06-13', true])
  assert.equal(friday.messages.length, 1); assert.match(says(friday)[0], /^📁 \*\*[^\n]+\*\*\n📅 _Создан [^\n]+событий 2_\n✨ \*\*Sonnet\*\* · \w+\n> 🛒[^\n]*18:00–19:00/)
  assert.match(raw(friday)[0], /18:00\u2060–\u206019:00/, 'an hour range never breaks at its dash')
  // 4362: the matter's own card, the very one the bot sends — its photo, its path, its model, its keys
  const face = friday.messages[0].parts
  assert.equal(friday.messages[0].metadata.below, true, 'its words stand above the photo (4384)')
  assert.deepEqual([face[0].type, face[0].filename, /^\/ru\/tg\/api\/artifact\?card=[\w-]+&v=[0-9a-f]{12}$/.test(face[0].url), face[2].data.rows.map((r) => r.map((k) => k.label))], ['file', 'Барбекю', true, [['Проект', 'Артефакт +', 'План 13июн'], ['Карта', 'Изменить'], ['⬇️ Haiku', '⬆️ Opus']]])
  assert.deepEqual([friday.messages[0].metadata.past.title, friday.messages[0].metadata.past.aside, friday.messages[0].metadata.past.waits], ['Барбекю', '18:00', undefined])
  const plan = readSchedule(w.dir), s = plan.schedules.find((x) => x.what === 'errand'); s.time = '19:30'; saveSchedule(w.dir, plan)
  assert.match(says(await read('13'))[0], /19:30–20:30/); assert.doesNotMatch(says(await read('13'))[0], /18:00/)
  assert.deepEqual([(await read('12')).messages.length, (await read('nonsense')).day], [0, '2031-06-09'])
  const rows = await w.plain('SELECT COUNT(*) AS n FROM chat_messages', []); await read(); assert.deepEqual(await w.plain('SELECT COUNT(*) AS n FROM chat_messages', []), rows, 'a reading writes nothing')
})

test('🔒 another day is another chat (4285): words in the chat of Friday are asked and answered there, today stays silent; words of today never answer Friday\'s question; a day behind is only read', async () => {
  const w = await world(), talk = async (d) => (await dayChat(w.sql, { dir: w.dir, day: `2031-06-${d}`, lang: 'ru', zone: w.at.zone, now: w.now })).messages.filter((m) => !m.metadata.live).map((m) => m.parts[0].text.split('\n')[0])
  seenNow(w.env, w.now); await write(w.door(), { text: PHRASE, day: '2031-06-13' }); w.now = day(9, 9, 1); await w.turn()
  assert.match(w.inputs[0], /in the plan of 2031-06-13 the person said/)
  assert.deepEqual([(await talk('13')).length, await talk('09')], [2, []])
  assert.deepEqual([(await stateOf(w.sql, { day: '2031-06-13' })).question.kind, (await stateOf(w.sql, { day: '2031-06-09' })).question], ['where', null])
  w.now = day(9, 9, 2); await w.write('Надо бы разобрать гараж')
  assert.deepEqual([(await w.files()).length, (await w.open()).length], [2, 2], 'a new matter of today, never an answer to Friday')
  await comeIn(w.door(), {}); assert.equal((await talk('13')).length, 2, 'a question of a day ahead stays there')
  assert.deepEqual(await write(w.door(), { text: 'x', day: '2031-06-08' }), { ok: false, why: 'behind' })
})

test('🔒 near home and near the barbecue: each place gives its own nearest shop, never three beside one; no day was said for the food — the hours say their day, today, tomorrow and the day itself', async () => {
  const HOME = { id: 'home', lat: 28.1, lon: -16.7 }, SPOT = { id: 'spot', lat: 28.2, lon: -16.8 }, shop = (name, at, d) => ({ name, address: null, kind: true, point: { lat: at.lat + d, lon: at.lon } })
  const w = await world(), find = async () => ({ ok: true, places: [shop('А у барбекю', SPOT, 0.001), shop('Б у барбекю', SPOT, 0.002), shop('В у барбекю', SPOT, 0.003), shop('У дома', HOME, 0.01)] })
  const list = await shopsFor({ sql: w.plain, lang: 'ru', find, now: w.now }, { find: 'супермаркет', anchors: [HOME, SPOT] })
  assert.deepEqual(list.map((p) => [p.name, p.by, p.why[0].text]), [['У дома', 'home', 'Ближе всего к твоему дому'], ['А у барбекю', 'spot', 'Ближе всего к месту встречи'], ['Б у барбекю', 'spot', 'Недалеко от места встречи']])
  assert.deepEqual((await shopsFor({ sql: w.plain, lang: 'ru', find, now: w.now }, { find: 'супермаркет', anchors: [SPOT] })).map((p) => p.name), ['А у барбекю', 'Б у барбекю', 'В у барбекю'])
  const q = { ...w.at, sql: w.plain, person: { who: '77', alone: true }, now: w.now }, ev = { id: 'e1', what: 'errand', minutes: 60, place: null, day: null }, when = (about, e = ev) => choicesOf(q, { kind: 'when', about, buttons: [] }, e).then((r) => r.buttons.filter(([v]) => v.startsWith('at:')).map(([v, l]) => [v.slice(3, 13), l.replace(/\s*\d\d:\d\d$/, '')]))
  assert.deepEqual(await when({ event: 'e1', until: '2031-06-14' }), [['2031-06-09', 'сегодня'], ['2031-06-10', 'завтра'], ['2031-06-14', '14 июн.']])
  assert.deepEqual((await when({ event: 'e1' })).map(([d]) => d), ['2031-06-09', '2031-06-09'], 'nothing ahead waits for it: the hours of today, as before')
  assert.deepEqual((await when({ event: 'e1', until: '2031-06-14' }, { ...ev, day: '2031-06-13' })).map(([d]) => d), ['2031-06-13', '2031-06-13'], 'a day they said is that day')
})

test('🔒 asked in which shop, «дома и там, где барбекю» says near what to look: no errand at home, no head, the same question with its shops found there; words with a shop in them are left to the head', async () => {
  const w = await world()
  seenNow(w.env, w.now); await w.write(BBQ); await w.tap('map', { place: { name: 'Поляна', lat: 28.2, lon: -16.8 } }); await w.tap('pick:home'); await w.tap('next')
  const heads = w.inputs.length, anchors = async () => JSON.parse((await w.open())[0].about).anchors.map((a) => a.id)
  assert.deepEqual([(await w.now2()).kind, await anchors()], ['where', ['home']])
  await w.write('Дома и там, где барбекю')
  assert.deepEqual([(await w.now2()).kind, await anchors(), w.inputs.length - heads, (await w.events()).length], ['where', ['home', 'spot'], 0, 3])
  await w.write('лучше рядом с барбекю'); assert.deepEqual(await anchors(), ['spot'])
  const q = { kind: 'where', about: { anchors: [] } }
  assert.deepEqual(['Мясо у Хуана рядом с домом', 'не дома', 'Меркадона', 'где угодно', ''].map((t) => plainNear(q, t, 'Барбекю')), [null, null, null, null, null])
  assert.equal(plainNear({ kind: 'when', about: {} }, 'дома', ''), null)
})

test('🔒 the artifact and the map of a matter (4293) are counted: a preliminary plan has no hour, the agreed event stands on its day with its place, a tick closes it once, the names are no step', async () => {
  const w = await world(), zone = w.at.zone, sheet = () => matterSheet(w.sql, { dir: w.dir, id: matter, zone, now: w.now })
  seenNow(w.env, w.now); await w.write(BBQ)
  const matter = (await w.files())[0].id, first = await sheet()
  assert.deepEqual([first.draft, first.day, first.events.map((e) => [e.title, e.day, e.time, e.done]), first.people], [true, '2031-06-09', [['Барбекю', '2031-06-14', null, false], ['Закупить продукты для барбекю', '2031-06-14', null, false]], []])
  await w.tap('map', { place: { name: 'Miraverde', address: 'Adeje', lat: 28.13, lon: -16.74 } }); await w.tap('pick:home'); await w.tap('next'); await w.tap('pick:0'); await w.tap('next')
  await w.write('Позову Аню и Серёжу с семьёй'); await w.write('В пятницу в 18')
  const agreed = await sheet(), [buy_, bbq] = agreed.events
  assert.deepEqual([agreed.draft, agreed.day, agreed.people], [false, '2031-06-13', ['Аня', 'Серёжа с семьёй']])
  assert.deepEqual([buy_.day, buy_.time, buy_.until, bbq.title, bbq.place.name], ['2031-06-13', '18:00', '19:00', 'Барбекю', 'Miraverde'])
  assert.ok(Number.isFinite(buy_.place.lat), 'the map has its point')
  const told = (await matterSheet(w.sql, { dir: w.dir, id: matter, zone, now: w.now, mark: (s) => `по чьим часам: ${s.time}` })).events
  assert.deepEqual([told.map((e) => [e.time, e.mark]), agreed.events.map((e) => e.mark)], [[['18:00', 'по чьим часам: 18:00'], [bbq.time, bbq.time ? `по чьим часам: ${bbq.time}` : null]], [null, null]], 'by whose clock an hour lives (1036-5): said of an hour alone, and only to who asks')
  assert.equal((await tickEvent(w.sql, w.dir, { matter, event: buy_.id, zone, now: w.now })).ok, true)
  assert.deepEqual((await sheet()).events.filter((e) => e.done).map((e) => e.id), [buy_.id])
  assert.equal((await tickEvent(w.sql, w.dir, { matter, event: buy_.id, zone, now: w.now })).ok, false, 'the second tick finds it done')
  assert.equal((await tickEvent(w.sql, w.dir, { matter, event: bbq.id, zone, now: w.now })).ok, true, 'one with no hour is closed too')
  assert.deepEqual((await sheet()).events.map((e) => e.done), [true, true])
  await w.plain("UPDATE tg_events SET state = 'replaced' WHERE id = ?", [bbq.id]); assert.deepEqual((await sheet()).events.map((e) => e.id), [buy_.id], 'an hour that gave way to another is no line to tick')
  assert.equal(await matterSheet(w.sql, { dir: w.dir, id: 'nobody', zone }), null)
})

test('🔒 a plan said whole in the planner\'s chat needs no question and is not met with silence: a line leads to its day with its hour, the bot hears nothing', async () => {
  const w = await world()
  FORMS['Позвони маме завтра в 12'] = { title: 'Звонок маме', events: [{ title: 'Позвонить маме', what: 'call', day: '2031-06-10', at: '12:00', minutes: 15 }], finish: false }
  seenNow(w.env, w.now); await w.write('Позвони маме завтра в 12')
  const { messages } = await dayChat(w.sql, { dir: w.dir, lang: 'ru', zone: w.at.zone, now: w.now }), last = messages.find((m) => m.metadata.small)
  assert.deepEqual([last?.parts[0].text, last.metadata.small.aside, w.sent().length, w.sent('sendPhoto').length], ['Звонок маме → завтра, 12:00', '→ завтра, 12:00', 0, 0])
})

test('🔒 in the day\'s chat another plan is a matter of its own while a question stands open (24 December, the bench: «позвони маме» moved the barbecue); «Изменить» holds the words to its matter', async () => {
  const w = await world(), MUM = 'Позвони маме завтра в 12', call = { title: 'Звонок маме', events: [{ title: 'Позвонить маме', what: 'call', day: '2031-06-10', at: '12:00', minutes: 15 }], finish: false }
  seenNow(w.env, w.now); await w.write(BBQ)
  const before = await w.now2(), bbq = await w.events()
  // the head says it of an open matter; as a new plan it is read anew
  FORMS[MUM] = { events: [], finish: false, other: true }
  const think = w.io.think; w.io.think = async (p, input, how) => (p === 'planner' && /The matter is new/.test(input) && input.includes(MUM) ? { ok: true, decision: structuredClone(call) } : think(p, input, how))
  await w.write(MUM)
  assert.deepEqual((await w.files()).map((f) => f.title), ['Барбекю', 'Звонок маме'])
  assert.deepEqual([(await w.now2()), (await w.events()).slice(0, bbq.length).map((e) => [e.title, e.day, e.state])], [before, bbq.map((e) => [e.title, e.day, e.state])], 'the barbecue and its question stand as they stood')
  const { messages } = await dayChat(w.sql, { dir: w.dir, lang: 'ru', zone: w.at.zone, now: w.now })
  assert.ok(messages.some((m) => m.parts[0].text === 'Звонок маме → завтра, 12:00'))
  assert.equal(messages.filter((m) => m.parts[0].text === MUM).length, 1, 'their words stand once')
  await w.write(MUM, { change: (await w.files())[0].id })
  assert.equal((await w.files()).length, 2, 'words said under «Изменить» bear nothing')
})

test('🔒 a shop named by words is the very one that was offered, though the map knows another place of that name', async () => {
  const w = await world({ map: { ...MAP, mercadona: [['Mercadona', 'Другой город', 90000]] } })
  FORMS['В Меркадоне, она первая'] = { events: [{ title: 'Закупить продукты для барбекю', what: 'errand', place: 'Mercadona' }], finish: false }
  seenNow(w.env, w.now); await w.write(BBQ); await w.tap('home')
  const [q] = await w.open(), offered = JSON.parse(q.about).places.find((p) => p.name === 'Mercadona')
  await w.write('В Меркадоне, она первая')
  const place = JSON.parse((await w.events()).find((e) => e.what === 'errand').place)
  assert.deepEqual([place.lat, place.lon, place.address], [offered.lat, offered.lon, offered.address])
})

test('🔒 two shops said in one line are never one place with no point: the first stays where it was, the second has its own event', async () => {
  const known = [{ name: 'Fanabe', lat: 1, lon: 1 }, { name: 'Mercadona', lat: 2, lon: 2 }]
  assert.deepEqual(['Fanabe, Mercadona', 'mercadona', 'Fanabe и Mercadona', 'Mercadona, Los Cristianos', 'Lidl'].map((w) => placeAmong(known, w)?.name ?? null), ['Fanabe', 'Mercadona', 'Fanabe', null, null])
  const w = await world()
  FORMS['в пятницу в семь'] = { events: [{ title: 'Закупить продукты для барбекю', what: 'errand', day: '2031-06-13', at: '19:00', minutes: 60, place: 'Mercadona, Lidl' }], finish: false }
  seenNow(w.env, w.now); await w.write(BBQ); await w.tap('home'); await w.tap('pick:0'); await w.tap('pick:1'); await w.tap('next'); await w.tap('later')
  await w.write('в пятницу в семь')
  const shops = (await w.events()).filter((e) => e.what === 'errand').map((e) => [JSON.parse(e.place).name, Number.isFinite(JSON.parse(e.place).lat)])
  assert.deepEqual(shops, [['Mercadona', true], ['Lidl', true]])
})

test('🔒 two shops are chosen and a head names only the second beside the hour: the first keeps its place; «really then?» of an hour that stands is answered by letting it stand', async () => {
  const w = await world()
  Object.assign(FORMS, { 'в пятницу в восемь': { events: [{ title: 'Закупить продукты для барбекю', what: 'errand', day: '2031-06-13', at: '20:00', minutes: 60, place: 'Lidl' }], ask: { about: 'when', text: 'В пятницу праздник, магазины обычно закрыты. Точно тогда?', options: ['В субботу утром'] }, finish: false }, 'оставить пятницу': { events: [], finish: false } })
  seenNow(w.env, w.now); await w.write(BBQ); await w.tap('home'); await w.tap('pick:0'); await w.tap('pick:1'); await w.tap('next'); await w.tap('later')
  await w.write('в пятницу в восемь')
  const shops = async () => (await w.events()).filter((e) => e.what === 'errand').map((e) => JSON.parse(e.place).name)
  assert.deepEqual([await shops(), (await w.now2())?.kind], [['Mercadona', 'Lidl'], 'when'])
  await w.write('оставить пятницу')
  assert.deepEqual([await shops(), (await w.open()).length], [['Mercadona', 'Lidl'], 0])
  const talk = await w.said()
  assert.ok(!talk.some((t) => t.includes('не понял')), talk.join(' | '))
  assert.match(readSchedule(w.dir).schedules.find((x) => x.what === 'errand').time, /20:00/)
})

test('🔒 another model reads the first words with nothing of the reading before in its input, and one that names nothing takes nothing away', async () => {
  const w = await world()
  seenNow(w.env, w.now); await w.write(BBQ)
  const had = FORMS[BBQ], n = (await w.events()).length
  await w.tap('model:haiku')
  assert.match(w.inputs.at(-1), /The matter is new/); assert.doesNotMatch(w.inputs.at(-1), /Решить, кого позвать|is open/)
  assert.equal((await w.events()).filter((e) => e.state === 'open').length, n)
  FORMS[BBQ] = { events: [], finish: false }
  try { await w.tap('model:opus') } finally { FORMS[BBQ] = had }
  assert.equal((await w.events()).filter((e) => e.state === 'open').length, n, 'nothing is lost')
  assert.equal((await w.now2()).kind, 'spot')
  assert.equal((await stateOf(w.sql, { day: '2031-06-09' })).how.model, 'opus', 'the field stands on the model they pressed')
})

test('the order asks nothing that is known, and another model reads the first words anew', async () => {
  const e = (id, what, more = {}) => ({ id, what, state: 'open', place: null, day: null, ...more }), home = { lat: 28.1, lon: -16.7 }, none = () => false
  assert.equal(nextAsk({ events: [e('a', 'call')], home: null, ahead: () => true }), null)
  assert.equal(nextAsk({ events: [e('a', 'errand')], home, ahead: none }).kind, 'where')
  assert.equal(nextAsk({ events: [e('a', 'errand')], home, here: { lat: 28.3, lon: -16.5 }, ahead: none }).kind, 'near')
  assert.equal(nextAsk({ events: [e('a', 'errand', { place: home })], home, ahead: none }).kind, 'when')
  assert.equal(nextAsk({ events: [e('p', 'meal'), e('i', 'invite')], home, ahead: none }).kind, 'spot')
  assert.equal(nextAsk({ events: [e('p', 'meal', { place: home, day: '2031-06-14' }), e('a', 'errand', { place: home })], home, ahead: (x) => x.id === 'a' }), null, 'the occasion keeps its day')
  const w = await world()
  seenNow(w.env, w.now); await w.write(BBQ)
  await w.tap('model:opus')
  assert.deepEqual([w.how.filter(([p]) => p === 'planner').map(([, m]) => m), (await w.events()).filter((x) => x.state === 'open').length, (await w.open()).length], [[null, 'opus'], 3, 1], 'nothing stands twice')
})

test('🔒 «спасибо» bears nothing and sends nothing; everything said — nothing is asked, one card', async () => {
  const w = await world()
  const r = await w.new('m1', 'Спасибо, ты лучший!')
  assert.deepEqual([(await w.files()).length, w.calls.length, JSON.parse((await w.plain('SELECT answer FROM tg_facts WHERE id = ?', [r.id]))[0].answer).road], [0, 0, 'none'])
  await w.new('m2', 'Сегодня в 11 в Меркадоне куплю продукты, на 50 минут')
  assert.deepEqual([w.sent().length, w.sent('sendPhoto').length, (await w.files()).length], [0, 1, 1])
  assert.match(w.sent('sendPhoto')[0].caption, /Меркадона,\sCalle\sReal,\sсегодня\s11:00\u2060–\u206011:50/, 'the point is the map\'s, the name is theirs')
})

test('a reminder is a line of the calendar: no matter, no card; one that comes again keeps its rhythm; an hour that is behind is tomorrow\'s', async () => {
  const w = await world()
  await w.new('m1', 'Напомни в 09:15 выключить чайник')
  await w.new('m2', 'Каждый день в 08:00 напоминай про таблетки')
  assert.deepEqual(readSchedule(w.dir).schedules.map((s) => [s.name, s.start, s.time, s.repeat, s.thread ?? null]), [['Выключить чайник', '2031-06-09', '09:15', 'once', null], ['Таблетки', '2031-06-10', '08:00', 'daily', null]])
  assert.deepEqual([(await w.files()).length, w.calls.length], [0, 0])
  assert.equal(w.io.reminded({ title: 'Выключить чайник', at: '2031-06-09 09:15', repeat: 'once' }), '🔔 Напомню сегодня в 09:15: «Выключить чайник»')
  assert.equal(w.io.reminded({ title: 'Таблетки', at: '2031-06-10 08:00', repeat: 'daily' }), '🔔 Напомню каждый день, начиная завтра в 08:00: «Таблетки»')
  assert.equal(w.io.reminded({ title: 'Позвонить Джону', at: '2031-06-10 11:00', repeat: 'once', hours: '10 июня в 10:00 по Лондону, у вас будет 11:00' }), '🔔 Напомню 10 июня в 10:00 по Лондону, у вас будет 11:00: «Позвонить Джону»', '1036-7')
})

test('🔒 a place of the tree nobody has is refused; the list the head chooses from stands in its input', async () => {
  const w = await world()
  await w.new('m1', 'Надо бы разобрать гараж')
  assert.equal((await w.files())[0].project, 'focus/current')
  assert.match(w.inputs[0], /The matter is new.*«Как назвал маршрутизатор».* food\/shopping /s)
  assert.equal(soundPlan({ events: [], finish: false, project: 'home/upkeep' }, { tree: ['food/menu'] }).project, undefined)
  assert.doesNotMatch(plannerInput({ file: { title: 'x', state: 'open' }, events: [], entries: new Map(), fact: 'y', now: w.now }), /is new/)
})

test('«Пока не решил», by a press and by words: the shops are left open, the hour too, one card says when it comes back', async () => {
  for (const words of [false, true]) {
    const w = await world()
    await w.new('m1', PHRASE)
    const no = () => (words ? w.write('Пока не знаю, потом скажу') : w.now2().then(({ kind }) => w.tap(kind === 'when' ? 'b:3' : 'later')))
    await no()
    assert.equal((await w.now2()).kind, 'when')
    await no()
    assert.deepEqual([(await w.open()).length, w.sent().length, w.sent('sendPhoto').length], [0, 1, 0], words ? 'words' : 'press')
    assert.match((await w.desk()).at(-1).text, /сегодня,?\s+время\sещё\sне\sвыбрано[^]*напомню\sзавтра\sв\s10:00/i)
    const [s, ...more] = readSchedule(w.dir).schedules
    assert.deepEqual([s.start, s.time, s.ask ?? null, more.length], ['2031-06-10', '10:00', null, 0], 'the matter comes back by itself')
    assert.deepEqual((await w.desk()).filter((m) => m.mine).map((m) => m.text).slice(1), words ? ['Пока не знаю, потом скажу', 'Пока не знаю, потом скажу'] : ['Выбрано: Пока не решил', 'Выбрано: Пока не решил'], 'what they wrote is not said twice')
  }
})

test('answered in words: the place is taken from them, a key of the old question does nothing', async () => {
  const w = await world()
  await w.new('m1', PHRASE)
  const [q] = await w.open()
  await w.write('В Лидл')
  assert.deepEqual([JSON.parse((await w.events())[0].place).name, (await w.events()).length, (await w.open())[0].kind], ['Лидл', 1, 'when'])
  assert.deepEqual(await tap(w.door(), { question: q.id, v: 'pick:0' }), { ok: false, why: 'gone' })
  assert.deepEqual((await w.desk()).filter((m) => m.mine).map((m) => m.text), [PHRASE, 'В Лидл'])
})

test('🔒 two quick presses are one; a key that is not there, an hour that is behind and a day with no room change nothing', async () => {
  const w = await world()
  await w.new('m1', PHRASE)
  const [q] = await w.open(), at = { ...w.at, now: w.now }
  assert.equal((await w.tap('pick:7')).why, 'no-button')
  await w.tap('pick:0')
  const two = await Promise.all([tap(w.door(), { question: q.id, v: 'next' }), tap(w.door(), { question: q.id, v: 'next' })])
  assert.equal(two.some((r) => r.ok), true)
  assert.equal(JSON.parse((await w.events())[0].place).name, 'HiperDino')
  await w.turn()
  const [when, ...more] = await w.open()
  assert.equal(more.length, 0)
  assert.deepEqual([await answer(at, { question: when.id, v: 9 }), await answer(at, { question: when.id, v: 4 }), await answer(at, { question: 'zzzzzzzzzz', v: 0 })].map((r) => r.why), ['no-button', 'no-button', 'gone'])
  assert.equal((await answer({ ...at, now: day(9, 12) }, { question: when.id, v: 0 })).why, 'past')
  assert.equal((await answer({ ...at, now: day(9, 12, 30) }, { question: when.id, v: 2 })).why, 'no-hour')
  assert.equal((await w.open())[0].id, when.id, 'the question still waits')
  assert.deepEqual((await answer(at, { question: when.id, v: 2 })).took, 'at:2031-06-09 09:10', '«Подбери сам» — the first hour that fits')
})

test('a silent map and a silent engine of time: only what is known stands on the keys, the talk goes on', async () => {
  const w = await world({ map: null, engine: false })
  await addMyPlace(w.plain, { name: 'Супермаркет у дома', lat: 28.1, lon: -16.7 })
  await w.new('m1', PHRASE)
  assert.deepEqual((await w.now2()).keys, ['Супермаркет у дома', '🔍 Найти свой', 'Пока не решил'], 'their own place, by its words')
  await w.tap('pick:0'); await w.tap('next')
  assert.deepEqual((await w.now2()).keys, ['Пока не решил'])
  await w.tap('b:0')
  assert.match((await w.desk()).at(-1).text, /Супермаркет у дома/)
  const x = await world({ map: null }); await x.new('m1', PHRASE)
  assert.match((await x.desk()).at(-1).text, /ничего подходящего не нашёл/)
})

test('two new things in one message: the second is asked after the first is answered; one who left is asked in a quarter of an hour; the bot has one way in', async () => {
  const w = await world()
  await w.new('m1', PHRASE); await w.new('m2', 'Надо бы разобрать гараж')
  assert.deepEqual([w.sent().length, (await w.open()).length, (await w.plain('SELECT id FROM tg_questions WHERE shown > 0', [])).length], [1, 2, 1])
  await w.tap('later'); await w.tap('b:3')
  assert.match((await w.desk()).at(-1).text, /Когда\?\*\* «Разобрать гараж»/)
  const x = await world()
  await x.new('m1', PHRASE); await x.new('m2', 'Надо бы разобрать гараж')
  x.now = day(9, 9, 16); await x.turn()
  assert.match((await x.desk()).at(-1).text, /Разобрать гараж/)
  assert.equal(x.sent().length, 1)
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
  const w = await world(), steps = [() => w.new('m1', PHRASE), async () => { await w.tap('pick:0'); await w.tap('next') }, () => w.tap('b:1'), () => w.tap('b:1'), () => w.turn()]
  w.off = off
  calendarWrite = () => w.tick()
  try {
    for (const [i, go] of steps.entries()) {
      if ([1, 2, 3].includes(i)) { const want = [null, 'where', 'when', 'long'][i]; if ((await w.open())[0]?.kind !== want) { assert.equal(i, 1); continue } }
      for (let turn = 0; turn < 6; turn++) {
        const kind = [null, 'where', 'when', 'long'][i], left = kind && !(await w.open()).some((q) => q.kind === kind)
        try { await (left ? w.turn() : go()); break } catch (e) { if (!(e instanceof PowerOff)) throw e }
        w.now = new Date(w.now.getTime() + 125_000)
        for (;;) { try { await finishOwed(w.sql, w.dir); break } catch (e) { if (!(e instanceof PowerOff)) throw e } }
      }
    }
    const [f, ...more] = await w.files()
    return { w, writes: w.writes, end: JSON.stringify({ files: 1 + more.length, project: f.project, calendar: readSchedule(w.dir).schedules.map((s) => [s.name, s.place, s.minutes, s.ask ?? null, s.thread === f.id]), events: (await w.events()).map((e) => [e.title, e.state, JSON.parse(e.place)?.name]),
      questions: (await w.plain("SELECT kind, state, answer IS NOT NULL AS a, shown > 0 AS s FROM tg_questions WHERE kind != 'card' ORDER BY rowid", [])), owed: (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length, cards: (await w.desk()).filter((m) => m.id.startsWith('card-')).length > 0, asked: (await w.desk()).filter((m) => m.id.startsWith('ask-')).length, talk: (await w.plain("SELECT COUNT(*) AS n FROM chat_messages WHERE author LIKE 'person:%'", []))[0].n }) }
  } finally { calendarWrite = null }
}
test('the power goes off at every write of the whole way: one matter, one hour, the same questions, the card is there', async (t) => {
  t.mock.method(console, 'error', () => {})
  const whole = await walk([])
  assert.equal((await whole.w.desk()).filter((m) => m.id.startsWith('card-')).length, 1)
  let n = 0
  for (let k = SHARD; k <= whole.writes; k += OF) { assert.equal((await walk([k])).end, whole.end, `the power off at write ${k}`); n += 1 }
  t.diagnostic(`${whole.writes} writes, ${n} stops of this shard come to the same end`)
})

const MEET = 'В воскресенье встреча с разработчиками в Санта-Крусе, презентация трактора', LATER = 'Завтра в 17:00 думаю начать готовиться', FIXED = 'Только не трактора а Фрактера'
const meeting = (name, more = {}) => ({ title: `Встреча разработчиков с презентацией ${name}`, what: 'event', day: '2031-06-15', minutes: 120, ...more }), prep = (name, more = {}) => ({ title: `Подготовить презентацию ${name}`, what: 'desk', minutes: 120, ...more })
/** Roma's own talk of 24 December 2026, 21:41: `now` — how the head answers the correction. */
async function meet(now) {
  Object.assign(FORMS, { [MEET]: { title: 'Презентация трактора', project: 'food/shopping', events: [meeting('трактора'), prep('трактора')], finish: false }, 'В 19:00': { events: [meeting('трактора', { at: '19:00' })], finish: false }, [FIXED]: now, [LATER]: { events: [prep('Фрактеры', { day: '2031-06-10', at: '17:00' })], finish: false } })
  const w = await world()
  seenNow(w.env, w.now)
  for (const t of [MEET, 'В 19:00', FIXED]) await w.write(t)
  return w
}
const live = async (w) => (await w.events()).filter((e) => ['open', 'now'].includes(e.state)).map((e) => [e.title, e.day])

test('🔒 a word heard wrong is set right in what is planned: no second meeting beside the first, whether the head names it anew or says nothing', async () => {
  const w = await meet({ events: [meeting('Фрактеры', { at: '19:00' }), prep('Фрактеры')], finish: false })
  assert.deepEqual(await live(w), [['Встреча разработчиков с презентацией Фрактеры', '2031-06-15'], ['Подготовить презентацию Фрактеры', null]])
  await w.write(LATER)
  const hours = readSchedule(w.dir).schedules.filter((s) => s.check === undefined).map((s) => [s.name, s.start, s.time])
  assert.deepEqual(hours, [['Встреча разработчиков с презентацией Фрактеры', '2031-06-15', '19:00'], ['Подготовить презентацию Фрактеры', '2031-06-10', '17:00']])
  assert.equal((await w.plain('SELECT title FROM tg_nodes', []))[0].title, 'Презентация Фрактера')
  const x = await meet({ events: [], finish: false })
  assert.deepEqual((await live(x)).map(([t]) => t), ['Встреча разработчиков с презентацией Фрактера', 'Подготовить презентацию Фрактера'])
  assert.doesNotMatch((await x.desk()).at(-1).text, /не понял/i)
  assert.match((await x.desk()).at(-1).text, /Где будет[^]*Фрактера/, 'the question that stood goes on under the right name')
})

test('🔒 an hour that was said is never lost in silence: a head that made nothing of it — the person is asked, the matter is not left', async () => {
  const w = await meet({ events: [], finish: false })
  FORMS[LATER] = { events: [], finish: false }
  await w.write(LATER)
  assert.match((await w.desk()).at(-1).text, /не понял|не разобрался/i)
  assert.equal((await w.open()).length, 1)
  assert.deepEqual([hoursIn('Завтра в 17:00 думаю'), hoursIn('оставить пятницу в 18'), hoursIn('минут на 50, в 2 часа дороги'), hoursIn('26.12 в 9.30')], [['17:00'], ['18:00'], [], ['09:30']])
})

test('🔒 a finger that slipped (Roma, 4345): tomorrow\'s work ticked today stays in its day, crossed; one more touch brings it back with its hour and the card with it', async () => {
  const w = await meet({ events: [meeting('Фрактеры', { at: '19:00' }), prep('Фрактеры')], finish: false })
  await w.write(LATER)
  const from = Math.floor(new Date(2031, 5, 10) / 1000), at = async () => (await dayOf(w.sql, readSchedule(w.dir), { from, to: from + 86_400, now: Math.floor(w.now / 1000) })).matters.map((m) => [m.title, m.done]), cards = async (d) => (await cardsOn(w.plain, readSchedule(w.dir), { day: `2031-06-${d}`, today: '2031-06-09' })).length
  const [name, entry, matter] = [(await at())[0][0], readSchedule(w.dir).schedules.find((s) => s.start === '2031-06-10' && s.time === '17:00').id, (await w.events())[0].matter]
  const before = [await at(), await cards(10), await cards(15)]
  assert.deepEqual(before, [[[name, false]], 1, 1])
  await dayDone(w.sql, w.dir, { entry, from, lang: 'ru', now: w.now })
  assert.deepEqual([await at(), await cards(10), await cards(15)], [[[name, true]], 1, 1], 'it stands in its day as done')
  assert.deepEqual(await dayUndone(w.sql, w.dir, { entry, from, now: w.now }), { ok: true })
  assert.deepEqual([await at(), await cards(10), await cards(15)], before)
  assert.equal(readSchedule(w.dir).schedules.find((s) => s.id === entry).enabled, true, 'its bell rings')
  assert.equal((await dayUndone(w.sql, w.dir, { entry, from, now: w.now })).ok, false, 'there is nothing more to take back')
  // the one that leads the matter: the same
  const lead = (await w.events()).find((e) => e.lead && e.state === 'open'), zone = 'UTC'
  assert.equal((await tickEvent(w.sql, w.dir, { matter, event: lead.id, zone, now: w.now })).ok, true)
  assert.equal((await untickEvent(w.sql, w.dir, { matter, event: lead.id, now: w.now })).ok, true)
  assert.deepEqual((await live(w)).map(([t]) => t).sort(), ['Встреча разработчиков с презентацией Фрактеры', 'Подготовить презентацию Фрактеры'])
  assert.deepEqual(readSchedule(w.dir).schedules.filter((s) => s.enabled !== false && s.check === undefined).map((s) => s.time).sort(), ['17:00', '19:00'])
  const [file] = await w.plain('SELECT next_entry FROM tg_nodes WHERE id = ?', [matter])
  assert.equal(file.next_entry, lead.entry)
})

/** Roma's cooking class of 24 December 2026, 22:06 (Telegram 4354), the heads' own answers. */
const CLASS = 'Мне нужно запланировать на субботу мастер-класс кулинарии', HERE_IS = 'Я прямо сейчас нахожусь дома у тебя есть эти координаты?', MOVED = 'Завтра надо подготовить продукты для мастеркласса закупить их нескольких ближайших магазинах а проводить будем в воскресенье в 12 часов дня'
const lesson = (more) => ({ title: 'Кулинарный мастер-класс', what: 'company', day: '2031-06-14', minutes: 180, ...more }), food = (more) => ({ title: 'Закупить продукты для мастер-класса', what: 'errand', day: '2031-06-10', minutes: 90, ...more })

test('🔒 his cooking class: «I am at home» is a place that is known; «the nearest shops» are offered, never written as «any»; Saturday that became Sunday is said aloud', async () => {
  Object.assign(FORMS, { [CLASS]: { title: 'Кулинарный мастер-класс', project: 'food/shopping', events: [lesson()], ask: { about: 'where', text: 'Где пройдёт мастер-класс?', find: 'кулинарная студия' }, finish: false }, [HERE_IS]: { events: [], finish: false }, [MOVED]: { events: [food({ place: 'any' }), lesson({ day: '2031-06-15', at: '12:00' })], finish: false } })
  const w = await world(), day = async (d) => (await dayChat(w.plain, { dir: w.dir, day: d, lang: 'ru', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: w.now })).messages.filter((m) => /^(card|stands)-/.test(m.id)).map((m) => [m.id.split('-')[0], m.parts.find((p) => p.type === 'text').text.replace(/\n/g, ' ')])
  seenNow(w.env, w.now); await w.write(CLASS)
  assert.deepEqual([(await day('2031-06-09')).map(([, t]) => /Предварительный план/.test(t)), await day('2031-06-14')], [[true], []], 'a preliminary plan is no matter yet: its words stand today alone')
  await w.write(HERE_IS)
  assert.doesNotMatch((await w.desk()).at(-1).text, /не понял/i)
  assert.equal(JSON.parse((await w.events())[0].place).name, 'Дом')
  assert.match((await w.desk()).at(-1).text, /Да, точка твоего дома у меня есть/)
  await w.write(MOVED)
  const talk = (await w.desk()).at(-1).text
  assert.match(talk, /Перенёс «Кулинарный мастер-класс»: было [^:]*14 июня, теперь [^:]*15 июня, 12:00/)
  assert.match(talk, /Где берём|Рядом с чем/, 'the shops are asked')
  assert.match(talk, /HiperDino|Mercadona/, 'and they are found, though the head named no kind of shop')
  assert.deepEqual([shopOf('Купить шурупы', 'ru'), shopOf('Купить подарок', 'ru'), shopOf('Buy medicine')], ['хозяйственный магазин', null, 'pharmacy'])
  assert.ok((await w.events()).every((e) => !/"any"/.test(e.place ?? '')))
  assert.deepEqual([(await day('2031-06-14')).length, (await day('2031-06-10')).length, (await day('2031-06-15')).length], [0, 1, 1])
})

test('🔒 the same card on every day of a matter\'s events (4364): its photo, its words, its keys alike; what is done stands small in its day; a day of nothing has none', async () => {
  const WALL = Intl.DateTimeFormat().resolvedOptions().timeZone, w = await meet({ events: [meeting('Фрактеры', { at: '19:00' }), prep('Фрактеры')], finish: false })
  await w.write(LATER)
  const day = async (d) => (await dayChat(w.plain, { dir: w.dir, day: d, lang: 'ru', zone: WALL, now: w.now })).messages.filter((m) => /^card-/.test(m.id)).map((m) => ({ photo: m.parts[0].url, text: m.parts.find((p) => p.type === 'text').text, keys: m.parts.at(-1).data?.rows, past: m.metadata.past?.aside, small: m.metadata.small }))
  const [[tue], [sun], none] = [await day('2031-06-10'), await day('2031-06-15'), await day('2031-06-12')]
  assert.deepEqual([sun.photo, sun.text, sun.keys, none], [tue.photo, tue.text, tue.keys, []], 'nothing tells one from the other')
  assert.deepEqual([tue.past, sun.past], ['17:00', '19:00'], 'the small card above new keys says the hour of its own day')
  const e = (await w.events()).find((x) => /Подготовить/.test(x.title) && x.state === 'open')
  await tickEvent(w.sql, w.dir, { matter: e.matter, event: e.id, zone: WALL, now: w.now })
  const [[done], [ahead]] = [await day('2031-06-10'), await day('2031-06-15')]
  assert.deepEqual([done.keys, done.small?.href === undefined, /^Вы отметили это /.test(done.small?.line), ahead.small, /19:00/.test(ahead.text)], [undefined, false, true, undefined, true], '4778: dealt with on that day — small there, big where it still waits')
})

test('🔒 how long it takes (4374, 4376): asked after the hour, never again when it was said; a clock is no length; the last such thing is looked up; «не знаю» leaves no made-up end', async () => {
  const T = [['минут сорок', 40], ['на 50 минут', 50], ['часа два', 120], ['полтора часа', 90], ['полчасика', 30], ['1 час 30 минут', 90], ['с 12 до 15', 180], ['до трёх', 180], ['до 15:00', 180], ['займет час', 60], ['1,5 часа', 90], ['three hours', 180], ['в воскресенье в 12 часов дня'], ['к 5 часам вечера'], ['завтра в 17:00'], ['в час дня'], ['в три часа'], ['26 декабря в 9.30']]
  for (const [t, ...want] of T) assert.deepEqual(lengthsIn(t, { at: '12:00' }), want, t)
  const FIRST = 'В субботу в 12 мастер-класс по пасте дома', AGAIN = 'В воскресенье в 12 мастер-класс по суши дома'
  Object.assign(FORMS, { [FIRST]: { title: 'Паста', project: 'food/shopping', events: [lesson({ title: 'Мастер-класс по пасте', at: '12:00', place: 'Дом' })], finish: false }, [AGAIN]: { title: 'Суши', project: 'food/shopping', events: [lesson({ title: 'Мастер-класс по суши', day: '2031-06-15', at: '12:00', place: 'Дом' })], finish: false } })
  const w = await world(), entry = (d) => readSchedule(w.dir).schedules.find((s) => s.start === d && s.time === '12:00')
  seenNow(w.env, w.now); await w.write(FIRST)
  assert.deepEqual(await w.now2(), { kind: 'long', keys: ['30 минут', '1 час', '1,5 часа', '2 часа', 'Пока не знаю'] })
  const heads = w.inputs.length
  await w.write('до трёх')
  assert.deepEqual([w.inputs.length, entry('2031-06-14').minutes, (await w.events())[0].minutes, (await w.open()).length], [heads, 180, 180, 0], 'plain words need no head')
  await w.plain("UPDATE tg_events SET state = 'done', ended_at = 5", [])
  await w.write(AGAIN)
  assert.match((await w.desk()).at(-1).text, /Посмотрел: в прошлый раз на «Мастер-класс по пасте» стояло 3 часа\./)
  assert.equal((await w.now2()).keys[0], 'Так же: 3 часа')
  await w.tap('b:5')
  assert.deepEqual([entry('2031-06-15').minutes, (await w.events()).at(-1).minutes, (await w.open()).length], [undefined, null, 0])
  // the same words said in the bot, where talk goes to the secretary: what code read as an answer is no talk
  const b = await world(), { matter } = await b.new('b1', FIRST); await b.turn()
  assert.equal((await b.open())[0]?.kind, 'long')
  await said(b.sql, b.dir, { id: 'b2', matter, text: '1 час', now: b.now, live: true, talk: { text: 'the task', kind: 'talk' } }); await b.turn(); await b.turn()
  assert.deepEqual([b.runs, (await b.open()).length, (await b.events())[0].minutes], [[], 0, 60])
  assert.equal(lastTime({ title: 'Встреча с Анной', what: 'meeting' }, [{ title: 'Встреча с банком', what: 'meeting', minutes: 60 }]), null, 'a common word is no likeness')
})

test('🔒 like matters lie in one place (1011-13, Roma 4381): what lay before shows the way whatever the head picks, two places are asked once, nothing alike is the head\'s', async () => {
  const tree = ['food/shopping', 'garage/none', 'self/learning'], had = [{ id: 'a', title: 'Кулинарный мастер-класс', project: 'self/learning' }, { id: 'b', title: 'Продукты на праздник', project: 'food/shopping' }, { id: 'c', title: 'Барбекю в субботу', project: 'garage/none' }, { id: 'd', title: 'Старое дело про кран', project: 'gone/place' }]
  const at = (t, hits) => placeOf(t, had, { tree, hits })
  assert.deepEqual(at('Урок кулинарии'), { project: 'self/learning', like: 'Кулинарный мастер-класс' }); assert.equal(at('Закупить продукты в субботу').project, 'food/shopping', 'a day makes no two alike')
  assert.deepEqual(at('Продукты для барбекю'), { ask: ['food/shopping', 'garage/none'] })
  assert.deepEqual([at('Сдать анализ крови'), at('Починить кран'), at('Шашлыки')], [null, null, null], 'a place that is no more shows no way')
  assert.deepEqual([at('Шашлыки', [{ id: 'c', score: 0.62 }])?.project, at('Шашлыки', [{ id: 'c', score: 0.3 }]), at('Шашлыки', [{ id: 'erased', score: 0.9 }])], ['garage/none', null, null])
  const say = async (w, text, form) => { Object.assign(FORMS, { [text]: { finish: false, events: [{ title: form.title, what: 'desk', day: '2031-06-14', at: form.at, minutes: 60 }], ...form } }); await w.write(`${text}`) }
  const w = await world(); seenNow(w.env, w.now); w.io.tree = () => ['food/shopping', 'food/recipes', 'self/learning', 'focus/current']
  await say(w, 'Мастер-класс по пасте на 1 час', { title: 'Мастер-класс по пасте', project: 'self/learning', at: '12:00' })
  await say(w, 'Мастер-класс по суши на 1 час', { title: 'Мастер-класс по суши', project: 'food/recipes', at: '14:00' })
  assert.deepEqual((await w.files()).map((f) => f.project), ['self/learning', 'self/learning'], 'the head wanted another shelf')
  await say(w, 'Продукты на неделю на 1 час', { title: 'Продукты на неделю', project: 'food/shopping', at: '16:00' })
  await say(w, 'Продукты и паста на 1 час', { title: 'Продукты и паста', project: 'focus/current', at: '18:00' })
  const q = await w.now2(); assert.equal(q.kind, 'route'); assert.equal(q.keys.length, 2)
  await w.tap('b:1')
  const [, , , last] = await w.files(), chosen = last.project
  assert.ok(['self/learning', 'food/shopping'].includes(chosen)); assert.ok(readSchedule(w.dir).schedules.filter((s) => s.thread === last.id).every((s) => s.project === chosen)); assert.equal((await w.open()).length, 0)
  await say(w, 'Паста и продукты на 1 час', { title: 'Паста, продукты', project: 'focus/current', at: '20:00' })
  assert.deepEqual([(await w.files()).at(-1).project, (await w.open()).length], [chosen, 0], 'what they chose is the way of the next one, never asked again')
})

test('1036-4: nobody has said whose clock it is — a reminder said in the bot is asked about once, with a key to the clock; the press, and its own line comes by itself; the day after, «tomorrow» is counted from when it was said', async (t) => {
  t.after(() => confirmClock(personDir))
  const w = await world(), data = join(w.dir, 'svc'), known = () => { confirmClock(personDir); confirmClock(data); return clockKnown({ sql: w.sql, dir: w.dir, env: w.env, lang: 'ru', was: zoneNow(), first: true, now: w.now }, w.door().fetchImpl) }
  confirmClock(personDir, null); confirmClock(data, null)
  await w.new('c1', 'Напомни в 09:15 выключить чайник')
  const [asked, ...more] = w.sent()
  assert.match(asked.text, /^🕐 Который у вас час\? На сервере сейчас 09:00, /)
  assert.deepEqual([w.keys(asked), asked.reply_markup.inline_keyboard[0][0].web_app.url, more.length, readSchedule(w.dir).schedules.length], [['Сверить часы'], 'https://hq.example.com/ru/tg', 0, 0])
  w.now = day(9, 9, 3); await w.turn()
  assert.equal(w.sent().length, 1, 'it waits, and nobody is asked twice')
  assert.deepEqual(await known(), { words: 1, jobs: 0 })
  await w.turn()
  assert.deepEqual([w.sent().length, w.sent().at(-1).text, w.sent().at(-1).reply_markup], [2, '🔔 Напомню сегодня в 09:15: «Выключить чайник»', { remove_keyboard: true }])
  assert.match(w.sent('editMessageText').at(-1).text, /^✓ Часы ваши: .+, 09:03$/)
  assert.deepEqual(readSchedule(w.dir).schedules.map((s) => [s.event, s.start, s.time]), [['node-notice', '2031-06-09', '09:15']])
  await w.turn()
  assert.equal(w.sent().length, 2)
  // the next day: the same words, answered a night later
  confirmClock(personDir, null); confirmClock(data, null)
  w.now = day(9, 20); await w.new('c2', 'Напомни в 09:15 выключить чайник')
  w.now = day(10, 8); await known(); await w.turn()
  assert.match(w.inputs.at(-1), /The new fact: said 2031-06-09 20:00, Monday, so «today», «tomorrow» and «in an hour» are counted from that moment; the person said: «Напомни в 09:15 выключить чайник»$/)
  assert.doesNotMatch(w.inputs[0], /said 2031/, 'words of this minute need no such line')
})

test('1036-4: a matter whose hour waited for the clock longer than a talk lives gets its card all the same: they have just answered', async (t) => {
  t.after(() => confirmClock(personDir))
  const w = await world(), data = join(w.dir, 'svc')
  confirmClock(personDir, null); confirmClock(data, null)
  await w.new('c3', 'Сегодня в 11 в Меркадоне куплю продукты, на 50 минут')
  assert.deepEqual([w.sent().length, w.sent('sendPhoto').length, (await w.files()).length], [1, 0, 0])
  w.now = day(9, 9, 40); confirmClock(personDir); confirmClock(data)
  await clockKnown({ sql: w.sql, dir: w.dir, env: w.env, lang: 'ru', was: zoneNow(), first: true, now: w.now }, w.door().fetchImpl)
  await w.turn()
  assert.deepEqual([(await w.files()).length, readSchedule(w.dir).schedules.filter((s) => !s.ask).map((s) => s.time), w.calls.filter((c) => ['sendPhoto', 'sendMessage'].includes(c.method)).length], [1, ['11:00'], 2])
})

test('1036-4: the same in the planner\'s own chat — its line with the key stands under their words, the bot is silent; the clock is known, and the plan goes on there', async (t) => {
  t.after(() => confirmClock(personDir))
  const w = await world(), data = join(w.dir, 'svc')
  confirmClock(personDir, null); confirmClock(data, null)
  await w.write('Напомни в 09:15 выключить чайник')
  const lines = await w.desk(), rows = JSON.parse(lines.at(-1).parts).find((p) => p.type === 'data-buttons')?.data.rows
  assert.deepEqual([lines.length, lines[0].mine, rows, w.calls.length], [2, true, [[{ label: 'Сверить часы', href: '/ru/tg' }]], 0])
  confirmClock(personDir); confirmClock(data)
  await clockKnown({ sql: w.sql, dir: w.dir, env: w.env, lang: 'ru', was: zoneNow(), first: true, now: w.now }, w.door().fetchImpl)
  await w.turn()
  const after = await w.said()
  assert.match(after[1], /^✓ Часы ваши: /)
  assert.equal(after.at(-1), '🔔 Напомню сегодня в 09:15: «Выключить чайник»')
  assert.deepEqual([w.calls.length, (await w.desk()).some((m) => m.parts.includes('data-buttons'))], [0, false])
})
