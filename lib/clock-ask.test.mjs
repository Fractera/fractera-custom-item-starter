// The question of the clock where the person speaks (core step 1036-4): a real SQLite, a real calendar file, a false Telegram that keeps every call. The moment is the one of the agreed drawings: Tuesday, 29 December 2026,
// 14:24:31 in Madrid, where the machine stands; 23:24:31 in Vladivostok, where the person lives.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { loadChat } from './chat/store.mjs'
import { askClock, askWords, CLOCK_ASK, clockKeys, clockKnown, keepWait, MOVED_ASK, moveSeen, raiseMove, saySet, settleClock } from './clock-ask.mjs'
import { askedAt, clockChosen, clockSure } from './clock-asked.mjs'
import { keepZone, keptZone } from './clock-confirm.mjs'
import { newEntry, readSchedule, saveSchedule } from './cron/pen.mjs'
import { deskSay } from './engine/desk.mjs'
import { keepFact, holdFact } from './engine/hand.mjs'
import { sqlOnFile } from './projects/store.mjs'
import { linkLang, personSpeaks } from './projects/telegram.mjs'
import { ensureTables } from './projects/threads.mjs'
import { zoneSaid } from './zones.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3'), VL = 'Asia/Vladivostok', MAD = 'Europe/Madrid', NOW = new Date(Date.UTC(2026, 11, 29, 13, 24, 31)), later = (min) => new Date(NOW.getTime() + min * 60_000)
const dirs = [], had = { TZ: process.env.TZ, TZ_GIVEN: process.env.TZ_GIVEN, SERVICE_DATA_DIR: process.env.SERVICE_DATA_DIR }
before(() => { process.env.TZ = MAD; delete process.env.TZ_GIVEN })
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); for (const [k, v] of Object.entries(had)) { if (v === undefined) delete process.env[k]; else process.env[k] = v } })

async function world({ site = true, refuse = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'clock-ask-')), data = join(dir, 'svc'), tg = join(data, 'channel', 'telegram'), sql = sqlOnFile(new Database(':memory:')), env = { SERVICE_DATA_DIR: data, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }, calls = []
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true }); mkdirSync(tg, { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  if (site) writeFileSync(join(data, 'domain.json'), JSON.stringify({ url: 'https://hq.example.com' }))
  writeFileSync(join(tg, '.env'), 'TELEGRAM_BOT_TOKEN=test\n'); writeFileSync(join(tg, 'access.json'), JSON.stringify({ allowFrom: ['77'] })); writeFileSync(join(tg, 'person.json'), JSON.stringify({ lang: 'ru' }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  await ensureTables(sql)
  let n = 100
  const net = async (url, init) => { const method = String(url).split('/').pop(); calls.push({ method, ...JSON.parse(init.body) }); return new Response(JSON.stringify(refuse.includes(method) ? { ok: false, description: `Bad Request: ${method} is refused` } : { ok: true, result: { message_id: ++n } })) }
  const confirm = (tz) => { process.env.SERVICE_DATA_DIR = data; writeFileSync(join(tg, 'zone.json'), JSON.stringify({ tz })) }
  const at = { sql, env, lang: 'ru' }, kept = async (chat = 'general') => (await loadChat(sql, chat, { limit: 50 })).messages
  return { dir, data, sql, env, calls, net, confirm, at, kept, of: (m) => calls.filter((c) => c.method === m), ask: (q = {}, now = NOW) => askClock({ ...at, chat: '77', named: true, now, ...q }, net), known: (now = later(5), first = true) => clockKnown({ ...at, dir, was: MAD, first, now }, net) }
}

test('the words: the server\'s hour stands in them, what was said is not lost; asked without an hour — why it is asked at all', () => {
  const say = (o) => askWords({ lang: 'ru', tz: MAD, named: true, list: false, now: NOW, ...o })
  assert.equal(say({}), '🕐 Который у вас час? На сервере сейчас 14:24, вторник, 29 декабря. Вы назвали время, а чьи это часы, я ещё не знаю. Сверьте их один раз, и я сразу всё поставлю.')
  assert.match(say({ named: false }), /Сверьте часы один раз: по ним пойдут все напоминания\.$/)
  assert.match(say({ list: true }), /Выберите свой город в списке под строкой ввода, и я сразу всё поставлю\.$/)
  assert.equal(say({ lang: 'en' }), '🕐 What time is it where you are? On the server it is 14:24 now, Tuesday, December 29. You named an hour, and I do not know yet whose clock it goes by. Check it once, and I will set everything right away.')
  for (const lang of ['ru', 'en']) for (const named of [true, false]) for (const list of [true, false]) assert.doesNotMatch(say({ lang, named, list }), /undefined|null|\[object|—|не [^.,]*,? а /)
})

test('in the bot: one message with the key to the home; several hours of one message ask once', async () => {
  const w = await world(), all = await Promise.all([w.ask(), w.ask(), w.ask({}, later(1))]), [m] = w.of('sendMessage')
  assert.deepEqual([w.of('sendMessage').length, all.map((r) => Boolean(r.stands)), new Set(all.map((r) => r.text)).size], [1, [false, true, true], 1])
  assert.deepEqual([m.chat_id, m.reply_markup.inline_keyboard], ['77', [[{ text: 'Сверить часы', web_app: { url: 'https://hq.example.com/ru/tg' } }]]])
  const [kept] = await w.kept()
  assert.deepEqual([kept.metadata.ask, kept.metadata.tg, kept.parts[1].data.rows], [CLOCK_ASK, { chat: 77, msg: 101 }, [[{ label: 'Сверить часы', href: '/ru/tg' }]]])
})

test('asked again under later words: the question is one, the older one leaves; Telegram lets it go no more — its key goes', async () => {
  const w = await world(), old = await world({ refuse: ['deleteMessage'] })
  await w.ask(); await w.ask({}, later(10))
  assert.deepEqual([w.calls.map((c) => c.method), w.of('deleteMessage')[0].message_id, (await w.kept()).length], [['sendMessage', 'sendMessage', 'deleteMessage'], 101, 1])
  await old.ask(); await old.ask({}, later(60 * 72))
  assert.deepEqual(old.of('editMessageReplyMarkup').map((c) => [c.message_id, c.reply_markup.inline_keyboard]), [[101, []]])
})

test('an element with no address of its own: the clocks of the world as keys under the input line, the server\'s own first; a press comes as words that name its zone', async () => {
  const w = await world({ site: false }), r = await w.ask(), [m] = w.of('sendMessage'), keys = m.reply_markup.keyboard.map(([k]) => k.text)
  assert.deepEqual([r.ok, keys.length, keys[0], keys[1], keys.at(-1)], [true, 61, 'Мадрид, Париж, Берлин · 14:24', 'Паго-Паго, Мидуэй · 02:24', 'Киритимати · 03:24'])
  assert.deepEqual([m.reply_markup.one_time_keyboard, m.reply_markup.input_field_placeholder, /под строкой ввода/.test(m.text)], [true, 'Ваш город', true])
  assert.ok(JSON.stringify(m.reply_markup).length < 10_000)
  for (const lang of ['ru', 'en']) for (const k of clockKeys({ lang, tz: MAD, now: NOW })) assert.ok(zoneSaid(k), k)
  assert.deepEqual([zoneSaid('Владивосток · 23:24'), zoneSaid('по Владивостоку'), zoneSaid('berlin'), zoneSaid('Asia/Calcutta'), zoneSaid('Марс'), zoneSaid('')], [VL, VL, 'Europe/Berlin', 'Asia/Kolkata', null, null])
})

test('in the planner\'s chat: its line with the key stands in that day, and the bot is silent', async () => {
  const w = await world()
  await w.ask({ desk: { id: 'f1' } })
  await w.ask({ desk: { id: 'f2', on: '2026-12-31' } }, later(10))
  assert.equal(w.calls.length, 0)
  const [m] = await w.kept('day-2026-12-31')
  assert.deepEqual([m.metadata.ask, m.parts[1].data.rows, (await w.kept('day-2026-12-29')).length], [CLOCK_ASK, [[{ label: 'Сверить часы', href: '/ru/tg' }]], 0], 'one question: the later words took it over')
})

test('the clock is known: the question becomes what was done, with no key, in the bot and in the chats alike; the words that waited are free, and nothing is asked any more', async () => {
  const w = await world()
  await keepFact(w.sql, w.dir, { id: 'said:1', kind: 'said', matter: 'm1', data: { text: 'завтра в 14:00 катер' }, now: NOW }); await holdFact(w.sql, w.dir, 'said:1', { until: 9e9, why: 'clock' })
  await keepFact(w.sql, w.dir, { id: 'said:2', kind: 'said', matter: 'm2', data: { text: 'вечером' }, now: NOW }); await holdFact(w.sql, w.dir, 'said:2', { until: 9e9, why: 'limit' })
  await w.ask()
  w.confirm(VL)
  assert.deepEqual(await w.known(), { words: 1, jobs: 0 })
  const [e] = w.of('editMessageText'), [kept] = await w.kept()
  assert.deepEqual([e.message_id, e.text, e.reply_markup.inline_keyboard, kept.parts], [101, '✓ Часы ваши: Владивосток, 23:29', [], [{ type: 'text', text: '✓ Часы ваши: Владивосток, 23:29' }]])
  assert.deepEqual((await w.sql("SELECT id, held FROM tg_facts ORDER BY id", [])).map((f) => [f.id, f.held]), [['said:1', null], ['said:2', 9e9]], 'the account\'s limit is another reason')
  const calls = w.calls.length
  assert.deepEqual([(await w.ask()).known, w.calls.length], [true, calls])
})

test('what the agent could not set comes back to it by its own alarm, in the person\'s own words; no such alarm here — it waits on', async () => {
  const w = await world()
  assert.deepEqual([keepWait(w.env, 'каждое утро в 8 присылай погоду', NOW), keepWait(w.env, ' каждое утро  в 8 присылай погоду ', NOW), keepWait(w.env, 'завтра в 14:00 катер', NOW), keepWait(w.env, '  ', NOW)], [1, 1, 2, 0])
  w.confirm(VL)
  assert.equal((await w.known()).jobs, 2)
  const [s, ...more] = readSchedule(w.dir).schedules
  assert.deepEqual([s.event, s.repeat, more.length, existsSync(join(w.data, 'clock-waits.json'))], ['agent-task', 'once', 0, false])
  assert.match(s.message, /Asia\/Vladivostok, 2026-12-29 23:29 on their wall.*«каждое утро в 8 присылай погоду» \(said at 2026-12-29 23:24 of their wall\); «завтра в 14:00 катер»/)
  assert.equal((await w.known()).jobs, 0, 'once')
  const x = await world()
  writeFileSync(join(x.dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: [{ id: 'node-notice' }] }))
  keepWait(x.env, 'завтра в 14:00 катер', NOW); x.confirm(VL)
  assert.deepEqual([(await x.known()).jobs, existsSync(join(x.data, 'clock-waits.json'))], [0, true])
})

test('the talk of the day before the clock was known goes over into their own day; a change of the clock later moves nothing', async () => {
  const w = await world(), evening = new Date(Date.UTC(2026, 11, 29, 15, 30)), morning = new Date(Date.UTC(2026, 11, 29, 9, 0)) // 16:30 of Madrid is 01:30 of the 30th in Vladivostok, 10:00 is 19:00 of the 29th
  for (const [id, now] of [['a', morning], ['b', evening], ['c', new Date(evening.getTime() + 60_000)]]) await deskSay(w.sql, { id, text: id, zone: MAD, now, mine: '77' })
  w.confirm(VL)
  await w.known(new Date(evening.getTime() + 120_000))
  const ids = async (day) => (await w.kept(day)).map((m) => m.id)
  assert.deepEqual([await ids('day-2026-12-29'), await ids('day-2026-12-30')], [['a'], ['b', 'c']])
  const x = await world()
  await deskSay(x.sql, { id: 'b', text: 'b', zone: MAD, now: evening, mine: '77' }); x.confirm(VL)
  await x.known(new Date(evening.getTime() + 120_000), false)
  assert.deepEqual((await x.kept('day-2026-12-29')).map((m) => m.id), ['b'])
})

test('the words are in the person\'s own language, whatever languages the pages of this element speak; the key leads to a page there is', async () => {
  const w = await world(), env = { ...w.env, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'en,es' }
  assert.deepEqual([personSpeaks(env), linkLang(env), personSpeaks({ SERVICE_DATA_DIR: '/nowhere' })], ['ru', 'en', null])
  await askClock({ ...w.at, env, chat: '77', now: NOW }, w.net)
  const [m] = w.of('sendMessage')
  assert.deepEqual([/^🕐 Который у вас час/.test(m.text), m.reply_markup.inline_keyboard[0][0].web_app.url], [true, 'https://hq.example.com/en/tg'])
})

test('set by their words: the chat hears by whose clock it goes and the list leaves; nobody in the bot — it is said, never thrown', async () => {
  const w = await world({ site: false })
  w.confirm(VL)
  const r = await saySet({ ...w.at, chat: '77', now: NOW }, w.net), [m] = w.of('sendMessage')
  assert.deepEqual([r.ok, m.text, m.reply_markup], [true, '✅ Часы идут по Владивостоку, сейчас 23:24.', { remove_keyboard: true }])
  const x = await world()
  assert.deepEqual([(await x.ask({ chat: '78' })).ok, (await x.ask({ chat: null })).ok, x.calls.length, (await x.kept()).length], [false, false, 0, 0], 'whom the bot does not know is never written to')
})

// ── they have moved (core step 1036-6): Madrid yesterday, London today ─────────────────────────────────────────────────────────────────────────
const LON = 'Europe/London', JAN = new Date(Date.UTC(2027, 0, 5, 9, 12, 8)), after5 = (min) => new Date(JAN.getTime() + min * 60_000)
/** A person of Madrid who confirmed their clock on 20 December, and what may happen to them. */
async function mover(o) {
  const w = await world(o)
  process.env.SERVICE_DATA_DIR = w.data
  keepZone(w.data, { tz: MAD, who: '77' }, new Date(Date.UTC(2026, 11, 20)))
  const seen = (to, now = JAN, more = {}) => moveSeen({ env: w.env, to, by: 'phone', now, ...more }), raise = (now = JAN) => raiseMove({ ...w.at, chat: '77', now }, w.net)
  const choose = (tz, now = after5(1), more = {}) => { const was = keptZone(w.data).tz, { asked, stays } = clockChosen(w.data, { tz, who: '77' }, now); return settleClock({ ...w.at, dir: w.dir, was, first: false, asked, stays, now, ...more }, w.net) }
  const held = async () => (await w.sql('SELECT held FROM tg_facts ORDER BY id', [])).map((f) => f.held)
  return { ...w, seen, raise, choose, held, asked: (now = JAN) => askedAt(w.data, now.getTime()), text: () => w.of('sendMessage').at(-1).text }
}

test('seen in London: the question is written down at once and the alarm goes out once, with the clocks of the world; until they choose the old clock goes on and no hour of theirs is taken', async () => {
  const w = await mover()
  assert.deepEqual([w.seen(LON).road, clockSure(w.env), keptZone(w.data).tz], ['moved', false, MAD])
  await Promise.all([w.raise(), w.raise()])
  const [m, ...more] = w.of('sendMessage'), [kept] = await w.kept()
  assert.deepEqual([more.length, m.chat_id, m.reply_markup.keyboard[0], m.reply_markup.keyboard[1], m.reply_markup.keyboard.length, m.reply_markup.one_time_keyboard], [0, '77', [{ text: 'Лондон · 09:12', style: 'primary' }], [{ text: 'Остаюсь по Мадриду · 10:12' }], 61, true])
  assert.match(m.text, /^⚠️ Вчера вы находились в часовом поясе Мадрид, сегодня вы находитесь в часовом поясе Лондон\. .*выберите из списка ваш текущий часовой пояс\.$/)
  assert.deepEqual([kept.metadata.ask, kept.metadata.tg, w.asked().msg, w.asked().chat], [MOVED_ASK, { chat: 77, msg: 101 }, 101, '77'])
  assert.deepEqual([w.seen(LON, after5(9)).road, w.seen('Europe/Lisbon', after5(9)).road, w.of('sendMessage').length], ['stands', 'stands', 1], 'asked once')
  assert.throws(() => newEntry({ schedules: [] }, { event: 'node-notice', name: 'Катер', repeat: 'once', start: '2027-01-06', time: '14:00' }, { events: ['node-notice'], now: JAN }), (e) => e.code === 'clock' && /lives by the clock of Europe\/Madrid and was seen in Europe\/London.*clock -- ask --for/.test(e.message))
  assert.equal(newEntry({ schedules: [] }, { event: 'node-notice', name: 'Чай', repeat: 'once', at: after5(120).getTime() }, { events: ['node-notice'], now: JAN }).name, 'Чай', '«через два часа» needs no clock')
})

test('on from London to Tokyo before they answered: the alarm about London leaves, the new one stands; home again: the question is gone and they are told so', async () => {
  const w = await mover()
  w.seen(LON); await w.raise()
  assert.equal(w.seen('Asia/Tokyo', after5(60), { before: LON }).road, 'moved')
  await w.raise(after5(60))
  assert.deepEqual([w.calls.map((c) => c.method), w.of('deleteMessage')[0].message_id, w.asked(after5(61)).tz, w.asked(after5(61)).msg, w.asked(after5(61)).former, (await w.kept()).length], [['sendMessage', 'sendMessage', 'deleteMessage'], 101, 'Asia/Tokyo', 102, undefined, 1])
  const { road, asked } = w.seen(MAD, after5(120), { before: 'Asia/Tokyo' })
  assert.deepEqual([road, w.asked(after5(120)), clockSure(w.env)], ['back', null, true])
  await settleClock({ ...w.at, dir: w.dir, was: MAD, first: false, asked, back: true, now: after5(120) }, w.net)
  assert.deepEqual([w.text(), w.of('sendMessage').at(-1).reply_markup], ['✅ Вы снова по Мадриду, часы не меняю.', { remove_keyboard: true }])
  assert.equal(w.seen(MAD, after5(121), { before: MAD }).road, 'same')
})

test('an hour named while it stands: the alarm stands lower with one sentence more, once; in the planner\'s chat a line with the way to the clock, and the list in the bot stays', async () => {
  const w = await mover()
  w.seen(LON); await w.raise()
  const [a, b] = await Promise.all([w.ask({}, after5(1)), w.ask({}, after5(1))])
  assert.deepEqual([a.stands, b.stands, w.of('sendMessage').length, w.of('deleteMessage').map((c) => c.message_id)], [undefined, true, 2, [101]])
  assert.match(w.text(), /Вы назвали время: поставлю его, как только выберете\.$/)
  await w.ask({ desk: { id: 'f1' } }, after5(3)); await w.ask({ desk: { id: 'f2' } }, after5(4))
  const lines = await w.kept('day-2027-01-05')
  assert.deepEqual([w.of('sendMessage').length, w.of('deleteMessage').length, lines.length, lines[0].metadata.ask, lines[0].parts[1].data.rows], [2, 1, 1, MOVED_ASK, [[{ label: 'Сверить часы', href: '/ru/tg' }]]])
  assert.match(lines[0].parts[0].text, /выберите ваш текущий часовой пояс\. Вы назвали время/)
  await w.choose(LON, after5(5))
  assert.deepEqual([(await w.kept('day-2027-01-05'))[0].parts, (await w.kept()).map((m) => m.parts[0].text.slice(0, 1))], [[{ type: 'text', text: '✓ Часы ваши: Лондон, 09:17' }], ['⚠', '✅']], 'the line is what was done; the alarm stays as words')
})

test('the choice: what waited is thought over, the chat where the list stood hears what stands now and the list leaves; staying does the same and this trip is asked about no more', async () => {
  for (const [tz, text, road] of [[LON, /^✅ Часы идут по Лондону, сейчас 09:13\./, 'same'], [MAD, /^✅ Часы по-прежнему идут по Мадриду, сейчас 10:13\.$/, 'stays']]) {
    const w = await mover()
    await keepFact(w.sql, w.dir, { id: 'said:1', kind: 'said', matter: 'm1', data: { text: 'в 14:00 катер' }, now: JAN }); await holdFact(w.sql, w.dir, 'said:1', { until: 9e9, why: 'clock' })
    w.seen(LON); await w.raise()
    const { words, said } = await w.choose(tz)
    assert.deepEqual([words, said.ok, w.of('sendMessage').at(-1).chat_id, w.of('sendMessage').at(-1).reply_markup, await w.held(), w.asked(after5(1)), clockSure(w.env)], [1, true, '77', { remove_keyboard: true }, [null], null, true])
    assert.match(w.text(), text)
    assert.deepEqual([keptZone(w.data).tz, w.seen(LON, after5(9)).road, w.of('editMessageText').length], [tz, road, 0])
    assert.equal(keptZone(w.data).against, tz === MAD ? LON : undefined)
  }
})

test('a press on the home while the alarm is still on its way: nothing is asked after the answer, or its list leaves with the receipt', async () => {
  const w = await mover(), x = await mover()
  w.seen(LON)
  const chosen = w.choose(LON), late = w.raise()
  await Promise.all([chosen, late])
  assert.equal(w.calls.length, 0, 'answered before it went out')
  process.env.SERVICE_DATA_DIR = x.data
  x.seen(LON)
  const going = x.raise() // it is on its way when they press
  await new Promise((r) => setImmediate(r))
  await Promise.all([going, x.choose(LON)])
  assert.deepEqual([x.of('sendMessage').length, x.of('sendMessage').at(-1).reply_markup, x.asked()], [2, { remove_keyboard: true }, null])
})

test('the store is silent at that moment, or this element has not opened its own yet: the clock is taken all the same, and what the agent waits for is taken up', async () => {
  const w = await world(), empty = sqlOnFile(new Database(':memory:'))
  w.confirm(VL)
  keepWait(w.env, 'напомни завтра в 14:00', NOW)
  const went = console.error, said = []
  console.error = (line) => said.push(String(line))
  try { assert.deepEqual(await settleClock({ ...w.at, sql: empty, dir: w.dir, was: MAD, first: true, asked: null, now: NOW }, w.net), { words: 0, jobs: 1, said: null }) } finally { console.error = went }
  assert.ok(said.some((l) => /no such table/.test(l)) && readSchedule(w.dir).schedules.length === 1, said.join(' | '))
})

test('no bot, or they stopped it: the question stands on the home alone; an element with no address keeps in the file where the list of the first question stands', async () => {
  const w = await mover({ refuse: ['sendMessage'] })
  w.seen(LON)
  assert.deepEqual([(await w.raise()).ok, w.asked().tz, w.asked().msg, (await w.kept()).length], [false, LON, undefined, 0])
  const f = await world({ site: false })
  process.env.SERVICE_DATA_DIR = f.data
  await f.ask({ named: false, place: VL })
  assert.deepEqual([askedAt(f.data).kind, askedAt(f.data).chat, askedAt(f.data).msg, f.of('sendMessage')[0].reply_markup.keyboard[0][0].text], ['first', '77', 101, 'Владивосток · 23:24'])
  assert.deepEqual([clockChosen(f.data, { tz: VL, who: '77' }, NOW).asked.kind, askedAt(f.data)], ['first', null])
})
