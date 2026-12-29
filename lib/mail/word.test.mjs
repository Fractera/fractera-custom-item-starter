// 1015, part 2, npm run test:mail — what the mail says by itself: the digest and the urgent letter in this element's words (word.mjs), said once and kept (say.mjs), made thin when it was dealt with, reminded of in the evening
// (remind.mjs). The door that hears the mail alone has its own (app/api/mail-word). A real SQLite in memory, a calendar in a folder of its own, Telegram is a stand-in. Every sample has its negative.
import { confirmClock } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { getMessage, loadChat, messagesById } from '../chat/store.mjs'
import { readSchedule } from '../cron/pen.mjs'
import { smallInBot } from '../projects/small-in-bot.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { readGroup } from './groups.mjs'
import { digestId, hearWord, keepWhom, sayAgain, saidWill, urgentId, whomOf } from './say.mjs'
import { forgetLetter, letterEntry, remindOfLetter } from './remind.mjs'
import { chatOfMail } from './talk.mjs'
import { digestLines, eveningOf, sayCard, thinOf, toHtml, toText, trueLine, urgentLines, willRemind } from './word.mjs'

const ZONE = 'Atlantic/Canary', ms = (iso) => Date.parse(iso), NOW = ms('2026-12-27T08:00:00Z'), how = { now: NOW, zone: ZONE, lang: 'ru' }
const card = (id, who, line, state, at, more = {}) => ({ id, who, address: `${id}@example.com`, line, topic: 'work', state, term: null, amount: null, at: ms(at) / 1000, ...more })
const SCHOOL = card('g104', 'Colegio Sur', 'Подтвердить участие в собрании 12 января', 'wait_me', '2026-12-26T09:20:00Z', { term: '2027-01-12' })
const MARTA = card('g102', 'Марта, хозяйка квартиры', 'Спрашивает, когда удобно мастеру', 'wait_me', '2026-12-26T12:12:00Z')
const WATER = card('g106', 'Aguas del Sur', 'Счёт за воду', 'know', '2026-12-26T10:35:00Z', { term: '2027-01-03', amount: '38,20 €' })
const HOST = card('g110', 'Хостинг', 'Оплата не прошла, сайт отключат 28 декабря в 18:00', 'act', '2026-12-27T07:15:00Z', { term: '2026-12-28', proven: true, links: true })
const lines = (l) => l.map((x) => x.t)

test('the days of a gist are true on the day it is read: a date that is near is named, a «завтра» of the letter\'s own day becomes a date', () => {
  const say = (line, at = '2026-12-27T07:00:00Z', more = {}) => trueLine(line, { ...how, at: ms(at) / 1000, ...more })
  assert.equal(say('Сайт отключат 28 декабря в 18:00'), 'Сайт отключат завтра в 18:00'); assert.equal(say('Вернуть скан 27 декабря до 17:00'), 'Вернуть скан сегодня до 17:00')
  assert.equal(say('Продлить до 28 декабря 2026 года, иначе штраф'), 'Продлить до завтра, иначе штраф'); assert.equal(say('Решить до 27 декабря'), 'Решить сегодня')
  assert.equal(say('Собрание 12 января'), 'Собрание 12 января'); assert.equal(say('Лифт стоит 28 и 29 декабря'), 'Лифт стоит 28 и 29 декабря')
  for (const line of ['Отпуск с 27 декабря', 'Клиника закрыта с 28 по 31 декабря', 'Лифт стоит 27 и 28 декабря', 'Лифт стоит 27–28 декабря']) assert.equal(say(line), line, 'the beginning of a stretch, or one day of two, keeps its date')
  assert.equal(say('Мастер придёт завтра в 10', '2026-12-26T09:00:00Z'), 'Мастер придёт сегодня в 10', 'read on the next day, «завтра» of the letter is today'); assert.equal(say('Мастер придёт завтра в 10', '2026-12-20T09:00:00Z'), 'Мастер придёт 21 декабря в 10')
  assert.equal(say('Мастер придёт завтра в 10'), 'Мастер придёт завтра в 10'); assert.equal(say('Завтра, 28 декабря, школа закрыта'), 'завтра, школа закрыта')
  assert.equal(say('Sign it by 28 December, or a fine', undefined, { lang: 'en' }), 'Sign it by tomorrow, or a fine'); assert.equal(say('The flight on December 28 is late', undefined, { lang: 'en' }), 'The flight tomorrow is late')
  assert.equal(say('Сайт отключат 28 декабря', undefined, { zone: 'Pacific/Kiritimati', now: ms('2026-12-27T11:00:00Z') }), 'Сайт отключат сегодня', 'the wall of the person decides, not the computer\'s')
})
test('who and what: a name once, a sentence that goes on after it; a word that may be a name keeps its capital', () => {
  assert.equal(sayCard(MARTA, how), 'Марта: спрашивает, когда удобно мастеру'); assert.equal(sayCard(SCHOOL, how), 'Colegio Sur: подтвердить участие в собрании 12 января')
  assert.equal(sayCard(card('g1', 'Мама', 'Мама ждёт ответа: приедете 31 декабря?', 'wait_me', '2026-12-26T09:00:00Z'), how), 'Мама ждёт ответа: приедете 31 декабря?')
  assert.equal(sayCard(card('g1', 'Luz Clara', 'Счёт Luz Clara за декабрь', 'know', '2026-12-26T09:00:00Z'), how), 'Счёт Luz Clara за декабрь')
  assert.equal(sayCard(card('g1', 'Veterinaria Pelo', 'Луне пора на прививку', 'act', '2026-12-26T09:00:00Z'), how), 'Veterinaria Pelo: Луне пора на прививку')
  assert.equal(sayCard(card('g1', 'Лена (родители 4 «Б»)', 'Марат просит позвонить', 'act', '2026-12-26T09:00:00Z'), how), 'Лена: Марат просит позвонить')
  assert.equal(sayCard(card('g1', null, null, 'act', '2026-12-26T09:00:00Z'), how), 'g1@example.com'); assert.equal(sayCard(card('g1', 'Marta', 'Asks when the repairman may come', 'wait_me', '2026-12-26T09:00:00Z'), { ...how, lang: 'en' }), 'Marta: asks when the repairman may come')
})
const DIGEST = { kind: 'digest', day: '2026-12-27', waiting: [MARTA, SCHOOL], waitingAll: 2, due: [WATER], rest: 41, closed: [], urgent: [] }
test('the digest is the agreed screen 20: who waits, the bill with its sum and day, the rest as a quote', () => {
  assert.deepEqual(lines(digestLines(DIGEST, how)), ['📬 Почта за сутки', '', '✉️ Ждут ответа:', 'Марта: спрашивает, когда удобно мастеру', 'Colegio Sur: подтвердить участие в собрании 12 января', '', '🧾 Счёт за воду, 38,20 €, 3 января', 'Остальные 41 письмо можно не открывать'])
  assert.equal(toHtml(digestLines(DIGEST, how)), '<b>📬 Почта за сутки</b>\n\n<b>✉️ Ждут ответа:</b>\nМарта: спрашивает, когда удобно мастеру\nColegio Sur: подтвердить участие в собрании 12 января\n\n🧾 Счёт за воду, 38,20 €, 3 января\n<blockquote>Остальные 41 письмо можно не открывать</blockquote>')
  assert.match(toText(digestLines(DIGEST, how)), /^\*\*📬 Почта за сутки\*\*\n\n\*\*✉️ Ждут ответа:\*\*\n[^]*\n> Остальные 41 письмо можно не открывать$/)
})
test('the digest says the number of those it has no room for, a closed sender by the person\'s own name, and never that a letter nobody read can be left', () => {
  const many = digestLines({ ...DIGEST, waiting: Array.from({ length: 5 }, (_, i) => ({ ...MARTA, id: `m${i}`, who: `Гость${i}` })), waitingAll: 9, rest: 2, closed: [{ name: 'Мой банк', count: 1 }, { name: 'Клиника', count: 3 }] }, how)
  assert.equal(many.filter((l) => /^Гость/.test(l.t)).length, 4); assert.ok(lines(many).includes('и ещё 5')); assert.deepEqual(many.filter((l) => l.q).map((l) => l.t), ['Остальные 2 письма можно не открывать', 'Есть письмо: «Мой банк». Читать его вы запретили', 'Есть письмо (3): «Клиника». Читать его вы запретили'])
  assert.deepEqual(lines(digestLines({ ...DIGEST, waiting: [], waitingAll: 0, due: [], rest: 5 }, how)), ['📬 Почта за сутки', '', 'Никто не ждёт ответа.', 'Пришло 5 писем, открывать не нужно'], 'nothing was named above: nothing is «the rest»')
  assert.equal(digestLines({ ...DIGEST, rest: 0 }, how).some((l) => l.q), false); assert.equal(digestLines({ ...DIGEST, rest: 1 }, how).at(-1).t, 'Ещё одно письмо можно не открывать')
})
test('what came at night and is urgent stands first in the digest and once', () => {
  const l = lines(digestLines({ ...DIGEST, waiting: [HOST, MARTA], waitingAll: 2, urgent: ['g110'] }, how))
  assert.deepEqual(l.slice(0, 7), ['📬 Почта за сутки', '', '🔴 Срочно:', 'Хостинг: оплата не прошла, сайт отключат завтра в 18:00', '', '✉️ Ждут ответа:', 'Марта: спрашивает, когда удобно мастеру']); assert.equal(l.includes('и ещё 1'), false)
})
test('the urgent letter is the agreed screen 21; the care about links stands only where there is a link, a doubt only where the sender did not prove itself', () => {
  assert.deepEqual(lines(urgentLines(HOST, how)), ['🔴 Срочно из почты', 'Хостинг: оплата не прошла, сайт отключат завтра в 18:00.', 'Ссылку из письма я не открывал. Войдите на их сайт сами: так вы не попадёте к мошенникам.'])
  assert.match(urgentLines({ ...HOST, proven: false }, how).at(-1).t, /^Не могу подтвердить, что письмо от них\. Ссылку/); assert.match(urgentLines({ ...HOST, proven: false, links: false }, how).at(-1).t, /^Не могу подтвердить, кто это написал/)
  assert.equal(urgentLines({ ...HOST, links: false }, how).some((l) => l.q), false); assert.equal(urgentLines({ ...HOST, proven: undefined, links: false }, how).some((l) => l.q), false, 'unknown is no doubt')
})
test('a stranger\'s words draw nothing: neither in Telegram nor in the app', () => {
  const evil = { ...HOST, who: '<b>Bank</b> **x**', line: '</blockquote><a href="https://evil.example">жми</a> [ссылка](https://evil.example)' }
  assert.equal(/<a |<\/blockquote><a/.test(toHtml(urgentLines(evil, how))), false); assert.equal(/\]\(|\*\*x/.test(toText(urgentLines(evil, how))), false)
})
test('«вечером» is 19:00 on the person\'s wall; once the evening is here it is the next morning, and the key says so', () => {
  assert.deepEqual(eveningOf(NOW, ZONE), { when: 'evening', at: ms('2026-12-27T19:00:00Z') }); assert.deepEqual(eveningOf(NOW, 'Asia/Tokyo'), { when: 'evening', at: ms('2026-12-27T10:00:00Z') })
  assert.deepEqual(eveningOf(ms('2026-12-27T18:45:00Z'), ZONE), { when: 'morning', at: ms('2026-12-28T09:00:00Z') }); assert.equal(eveningOf(ms('2026-03-28T10:00:00Z'), 'Europe/Madrid').at, ms('2026-03-28T18:00:00Z'))
  assert.equal(eveningOf(ms('2026-03-28T20:00:00Z'), 'Europe/Madrid').at, ms('2026-03-29T07:00:00Z'), 'the clocks go forward that night'); assert.equal(willRemind(ms('2026-12-28T09:00:00Z'), how), 'Напомню завтра в 09:00')
})

// ── said once and kept ──
const Database = createRequire(import.meta.url)('better-sqlite3')
/** An element of its own: a bot that admitted two people, a site, a calendar; Telegram answers as told. */
function bench({ people = ['42', '43'], tg = () => true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mail-word-')), data = join(dir, 'svc'), ch = join(data, 'channel', 'telegram'), calls = []
  mkdirSync(ch, { recursive: true }); mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true }); confirmClock(data)
  writeFileSync(join(ch, '.env'), 'TELEGRAM_BOT_TOKEN=1:abc\n'); writeFileSync(join(ch, 'access.json'), JSON.stringify({ allowFrom: people })); writeFileSync(join(ch, 'person.json'), '{"lang":"ru"}'); writeFileSync(join(ch, 'zone.json'), JSON.stringify({ tz: ZONE }))
  writeFileSync(join(data, 'domain.json'), '{"url":"https://hq.example.com"}'); writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), readFileSync(new URL('../../OWN-SERVICE-PROPS/CRON.json', import.meta.url)))
  const env = { SERVICE_DATA_DIR: data, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }, sql = sqlOnFile(new Database(':memory:'))
  const fetchImpl = async (url, init) => { const m = String(url).split('/').at(-1), body = JSON.parse(init.body), ok = tg(m, body); calls.push({ m, ...body }); return { status: ok ? 200 : 502, json: async () => (ok ? { ok: true, result: { message_id: 100 + calls.length } } : { ok: false, description: 'Bad Gateway' }) } }
  return { dir, env, sql, calls, hear: (word, now = NOW) => hearWord({ sql, env, now, fetchImpl }, word), io: (now = NOW) => ({ sql, env, now, fetchImpl }), end: () => rmSync(dir, { recursive: true, force: true }) }
}
const keysOf = (c) => c.reply_markup.inline_keyboard.map((r) => r.map((k) => `${k.text} → ${k.web_app.url.replace('https://hq.example.com', '')}`).join(' | '))

test('the digest: one message to whoever connected the box, its key into the mail; the second call of the day says nothing; the one before becomes thin in the bot alone', async () => {
  const b = bench()
  try {
    assert.equal(whomOf(b.env), '42', 'connected before it was kept — the first of the bot'); keepWhom(b.env, '43')
    assert.deepEqual(await b.hear({ ...DIGEST, day: '2026-12-26' }, NOW - 86_400_000), { said: true }); assert.deepEqual(await b.hear(DIGEST), { said: true }); assert.deepEqual(await b.hear(DIGEST), { said: false, why: 'already' })
    assert.deepEqual(b.calls.map((c) => [c.m, c.chat_id, c.parse_mode]), [['sendMessage', '43', 'HTML'], ['sendMessage', '43', 'HTML']]); assert.deepEqual(keysOf(b.calls[1]), ['Почта за сегодня → /ru/mail'])
    const { messages } = await loadChat(b.sql, chatOfMail('2026-12-27')); assert.equal(messages.length, 1); assert.deepEqual(messages[0].parts.map((p) => p.type), ['text'], 'in the app the letters stand on the other side of that very screen'); assert.equal(messages[0].metadata.sender, 'hq')
    const turn = await smallInBot(b.sql, { env: b.env, root: b.dir, lang: 'ru' }, async (url, init) => { b.calls.push({ m: String(url).split('/').at(-1), ...JSON.parse(init.body) }); return { status: 200, json: async () => ({ ok: true, result: {} }) } })
    assert.equal(turn.small, 1); const thin = b.calls.at(-1); assert.deepEqual([thin.m, thin.text, thin.reply_markup.inline_keyboard], ['editMessageText', '<b>📬 Почта за сутки, 26 декабря</b>\nНовая сводка ниже', []])
    assert.equal((await getMessage(b.sql, digestId('2026-12-26'))).metadata.settled, undefined, 'the talk of that day keeps its digest whole')
  } finally { b.end() }
})
test('an urgent letter: its two keys; the same letter never twice, a new one of the same correspondence again; what the digest told is not told apart', async () => {
  const b = bench()
  try {
    assert.deepEqual(await b.hear({ kind: 'urgent', letters: [HOST] }), { said: true }); assert.deepEqual(keysOf(b.calls[0]), ['Открыть письмо → /ru/mail/letters/g110', 'Напомнить вечером → /ru/mail/letters/g110?remind=1'])
    assert.deepEqual(await b.hear({ kind: 'urgent', letters: [HOST] }), { said: false, why: 'already' }); assert.equal(b.calls.length, 1)
    assert.deepEqual(await b.hear({ kind: 'urgent', letters: [{ ...HOST, at: HOST.at + 60 }] }), { said: true }); assert.equal(b.calls.length, 2)
    const night = { ...HOST, id: 'g111' }; await b.hear({ ...DIGEST, waiting: [night, HOST], waitingAll: 2, urgent: ['g111', 'g110'] })
    assert.equal(b.calls[2].text.split('🔴 Срочно:')[1].split('✉️')[0].match(/Хостинг/g).length, 1, 'the one that was told already stands among those who wait'); assert.deepEqual(await b.hear({ kind: 'urgent', letters: [night] }), { said: false, why: 'already' })
    assert.deepEqual((await b.hear({ kind: 'urgent', letters: Array.from({ length: 6 }, (_, i) => ({ ...HOST, id: `n${i}` })) })).said, true); assert.equal(b.calls.length, 6, 'three of one look, never a storm')
  } finally { b.end() }
})
test('Telegram silent: nothing is kept and the mail calls again; nobody can hear: said so, no second try', async () => {
  let up = false
  const b = bench({ tg: () => up }), none = bench({ people: [] })
  try {
    assert.match((await b.hear({ kind: 'urgent', letters: [HOST] })).silent, /^telegram:/); assert.equal(await getMessage(b.sql, urgentId(HOST)), null); up = true; assert.deepEqual(await b.hear({ kind: 'urgent', letters: [HOST] }), { said: true })
    assert.deepEqual(await none.hear(DIGEST), { said: false, why: 'nobody' }); assert.equal(none.calls.length, 0)
    const both = bench(); try { assert.deepEqual((await Promise.all([both.hear(DIGEST), both.hear(DIGEST)])).map((r) => r.said), [true, false], 'two calls at once are one message') } finally { both.end() }
  } finally { b.end(); none.end() }
})
test('dealt with: the keys go, the bot shows one thin line with the deed and its second; another letter keeps its keys', async () => {
  const b = bench(), other = { ...HOST, id: 'g112', who: 'Банк' }, at = ms('2026-12-27T14:12:05Z') / 1000
  try {
    await b.hear({ kind: 'urgent', letters: [HOST, other] }); assert.deepEqual(await b.hear({ kind: 'settled', letters: [{ ...HOST, did: 'answered', doneAt: at }] }), { said: true })
    const m = await getMessage(b.sql, urgentId(HOST)); assert.deepEqual([m.parts.some((p) => p.type === 'data-buttons'), m.metadata.settled], [false, { at: at * 1000, did: 'answered' }]); assert.equal((await getMessage(b.sql, urgentId(other))).parts.some((p) => p.type === 'data-buttons'), true)
    assert.deepEqual(await b.hear({ kind: 'settled', letters: [{ ...HOST, did: 'answered', doneAt: at }] }), { said: false, why: 'already' }); assert.deepEqual(await b.hear({ kind: 'settled', letters: [{ ...HOST, id: 'g999', did: 'answered', doneAt: at }] }), { said: false, why: 'already' }, 'one that was never told')
    await smallInBot(b.sql, { env: b.env, root: b.dir, lang: 'ru', now: NOW }, b.io().fetchImpl); assert.equal(b.calls.at(-1).text, '<b>✉️ Хостинг: оплата не прошла, сайт отключат завтра в 18:00</b>\nВы ответили 27 дек, 14:12:05')
    assert.equal(thinOf({ kind: 'urgent', title: 'x', done: 'over' }, { at: at * 1000 }, how).line, 'Срок прошёл 27 дек, 14:12:05')
  } finally { b.end() }
})
test('«Напомнить вечером»: one entry of the calendar that names the letter; pressed twice — one; the message says when; in the evening it is said below and the first becomes thin', async () => {
  const b = bench(), now = new Date(NOW)
  try {
    await b.hear({ kind: 'urgent', letters: [HOST] })
    const a = await remindOfLetter(b.dir, { id: 'g110', title: 'Хостинг: оплата не прошла', zone: ZONE, now }), twice = await remindOfLetter(b.dir, { id: 'g110', title: 'x', zone: ZONE, now })
    assert.deepEqual([a.stood, twice.stood, a.at, twice.at], [false, true, ms('2026-12-27T19:00:00Z'), ms('2026-12-27T19:00:00Z')]); const plan = readSchedule(b.dir).schedules
    assert.deepEqual(plan.map((s) => [s.id, s.event, s.letter, s.repeat, s.enabled]), [[letterEntry('g110'), 'mail-reminder', 'g110', 'once', true]])
    assert.equal(await saidWill(b.io(), 'g110', a.at), 1); assert.deepEqual([b.calls[1].m, keysOf(b.calls[1])], ['editMessageText', ['Открыть письмо → /ru/mail/letters/g110']]); assert.match(b.calls[1].text, /\n🔔 Напомню сегодня в 19:00\n<blockquote>/)
    assert.deepEqual(await sayAgain(b.io(a.at), 'g110', { ...HOST, line: 'Оплата не прошла, сайт отключат 28 декабря в 18:00' }), { said: true }); assert.match(b.calls[2].text, /^<b>⏰ Вы просили напомнить<\/b>\nХостинг: оплата не прошла, сайт отключат завтра в 18:00\./); assert.deepEqual(keysOf(b.calls[2]), ['Открыть письмо → /ru/mail/letters/g110'])
    await smallInBot(b.sql, { env: b.env, root: b.dir, lang: 'ru', now: NOW }, b.io().fetchImpl); assert.match(b.calls.at(-1).text, /\nНапоминание ниже$/); assert.equal((await sayAgain(b.io(), 'g404', null)).why, 'gone', 'a letter nobody was told of has nothing to say again')
    assert.equal(await forgetLetter(b.dir, 'g110', now), true); assert.equal(await forgetLetter(b.dir, 'g110', now), false); assert.equal(readSchedule(b.dir).schedules.length, 0)
  } finally { b.end() }
})

// ── the groups of letters (Roma, 4903) ──
const RULE = { id: 'asked', name: 'Рабочие', color: 'red' }, FIVE = { kind: 'group', rule: RULE, unread: 5, last: MARTA, at: ms('2026-12-27T07:50:00Z') / 1000 }, ROOT = process.cwd()
/** A box whose Telegram takes pictures too: a form comes as its fields. */
function photos() {
  const b = bench(), calls = [], t = { down: false }
  const fetchImpl = async (url, init) => { const m = String(url).split('/').at(-1), body = init.body instanceof FormData ? Object.fromEntries([...init.body].filter(([, v]) => typeof v === 'string')) : JSON.parse(init.body); calls.push({ m, ...body }); return { status: t.down ? 502 : 200, json: async () => (t.down ? { ok: false, description: 'Bad Gateway' } : { ok: true, result: { message_id: 500 + calls.length } }) } }
  const io = { sql: b.sql, env: b.env, now: NOW, fetchImpl, root: ROOT }
  return { ...b, t, calls, hear: (word) => hearWord(io, word), live: (id) => messagesById(b.sql, [`mail-group-${id}-*`]), read: (id) => readGroup({ sql: b.sql, lang: 'ru', zone: ZONE, now: NOW }, id), thin: () => smallInBot(b.sql, { env: b.env, root: ROOT, lang: 'ru', now: NOW }, fetchImpl), of: (m) => calls.filter((c) => c.m === m) }
}
test('one group is one message: a new one takes the place of the one before, another group is not touched; read — it is thin, and the next letter counts from one', async () => {
  const w = photos()
  try {
    assert.deepEqual([await w.hear(FIVE), await w.hear(FIVE)], [{ said: true }, { said: false, why: 'already' }]); assert.deepEqual(await w.hear({ ...FIVE, rule: { id: 'r7', name: 'Личные', color: 'orange' }, unread: 1 }), { said: true })
    const s = (await w.live('asked'))[0].metadata.small; assert.deepEqual([s.line, s.tone, s.waits, s.href], ['5 непрочитанных', 'red', true, '/ru/mail/groups/asked'])
    assert.equal(w.of('sendPhoto').length, 2); assert.match(w.of('sendPhoto')[0].caption, /^Последнее: Марта/); assert.equal(w.of('sendPhoto')[0].show_caption_above_media, undefined)
    assert.deepEqual([await w.read('asked'), await w.read('asked'), await w.read('nobody')], [1, 0, 0]); const quiet = (await w.live('asked'))[0].metadata.small; assert.match(quiet.line, /^Прочитано 27 дек, 08:00$/); assert.equal(quiet.waits, undefined)
    assert.equal((await w.thin()).small, 1); assert.equal(w.calls.at(-1).m, 'editMessageMedia')
    assert.deepEqual(await w.hear({ ...FIVE, unread: 1, last: HOST, at: FIVE.at + 3600 }), { said: true })
    const now = await w.live('asked'); assert.deepEqual([now.length, now[0].metadata.small.line, w.of('deleteMessage').length, (await w.live('r7')).length], [1, '1 непрочитанное', 1, 1])
    const all = { kind: 'group', rule: RULE, unread: 0, last: null, at: 0, readAt: NOW / 1000 }; assert.deepEqual([await w.hear(all), await w.hear(all)], [{ said: true }, { said: false, why: 'already' }])
  } finally { w.end() }
})
test('the mailings are one phrase: «new» and not «unread», no letter of theirs is named; the digest says the same phrase, and nothing when there are none', async () => {
  const w = photos(), OFFERS = { kind: 'group', rule: { id: 'offers', name: 'Офферы', color: 'grey' }, unread: 12, last: HOST, at: FIVE.at, phrase: 'Срочного нет, две со скидками: Zara и Iberia' }
  try {
    assert.deepEqual(await w.hear(OFFERS), { said: true }); assert.equal(w.of('sendPhoto')[0].caption, 'Срочного нет, две со скидками: Zara и Iberia')
    const s = (await w.live('offers'))[0].metadata.small; assert.deepEqual([s.line, s.tone, s.href], ['12 новых', 'grey', '/ru/mail/groups/offers'])
  } finally { w.end() }
  const day = { kind: 'digest', day: '2026-12-27', waiting: [], due: [], rest: 3 }, said = (offers) => lines(digestLines({ ...day, ...(offers ? { offers } : {}) }, how))
  assert.ok(said({ unread: 2, phrase: 'Паром со скидкой до 28 декабря' }).includes('Офферы: 2 новых. Паром со скидкой до завтра')); assert.ok(said({ unread: 21, phrase: null }).includes('Офферы: 21 новое'))
  assert.ok(!said(null).some((t) => /Офферы/.test(t))); assert.ok(!said({ unread: 0, phrase: 'x' }).some((t) => /Офферы/.test(t)))
})
test('a silent Telegram loses no group: the card before stays until the new one stands', async () => {
  const w = photos()
  try {
    await w.hear(FIVE); w.t.down = true; assert.ok('silent' in await w.hear({ ...FIVE, unread: 6, at: FIVE.at + 600 })); w.t.down = false
    const left = await w.live('asked'); assert.deepEqual([left.length, left[0].metadata.small.line, w.of('deleteMessage').length], [1, '5 непрочитанных', 0])
  } finally { w.end() }
})
