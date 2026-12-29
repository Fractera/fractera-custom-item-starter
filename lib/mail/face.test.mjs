// 1015, npm run test:mail — what the screens say of the mail (face.ts) and the talk of its day (talk.mjs) over a real SQLite in memory; «Почта» is a stand-in. Every sample has its negative.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { ensureChatTables, loadChat } from '../chat/store.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { askInBot, askMailTalk, botSaid, boxSaid, chatOfMail, pairsOf, saidOf } from './talk.mjs'

// the pure part is TypeScript: compiled here in memory, so the test reads the very file the screens read
const js = ts.transpileModule(readFileSync(new URL('./face.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace('@/lib/chat/small-card.mjs', new URL('../chat/small-card.mjs', import.meta.url).href)
  .replace('@/lib/clock-wall.mjs', new URL('../clock-wall.mjs', import.meta.url).href).replace('@/lib/clock-window.mjs', new URL('../clock-window.mjs', import.meta.url).href)
const { asksPassword, doneCard, hourOf, linesOf, mailPlate, namesOf, reasonOf, stepOf } = await import(`data:text/javascript,${encodeURIComponent(js)}`)
const letter = (more) => ({ id: 'g1', who: 'Фонд Norte', address: 'hola@fondo.example', line: 'Зовут на звонок', topic: 'work', state: 'wait_me', at: 1, ...more })

test('the first thing a person needs: no element, no box, a password never given, the letters; an unknown silence is not «no box»', () => {
  assert.equal(stepOf(null), 'silent'); assert.equal(stepOf({ here: false }), 'absent')
  assert.equal(stepOf({ here: true, state: 'none' }), 'connect'); assert.equal(stepOf({ here: true, state: 'no_password' }), 'connect')
  for (const state of ['first_pass', 'working', 'trouble', 'off']) assert.equal(stepOf({ here: true, state }), 'day')
  assert.equal(stepOf({ here: true, state: 'no_password', first: { since: '2026-12-15', done: 214, ended: 1798190000 } }), 'day', 'a box that was read once is not connected anew: its reason stands above its letters')
})
test('which reasons wait for new letters of a password, and which do not', () => {
  for (const code of ['password_revoked', 'password_wrong', 'no_app_passwords']) assert.equal(asksPassword({ code }), true)
  for (const code of ['server_silent', 'model_limit', 'model_unavailable', 'off_by_you', 'something_new']) assert.equal(asksPassword({ code }), false)
  assert.equal(reasonOf({ here: true, state: 'working', reasons: [] }), null); assert.equal(asksPassword(null), false)
})
test('whoever waits is named first; of the rest the thing comes first, then whose it is and till when; nothing is invented for a bare letter', () => {
  assert.deepEqual(linesOf(letter(), 'ru'), { title: 'Фонд Norte', hint: 'Зовут на звонок' })
  assert.deepEqual(linesOf(letter({ state: 'know', who: 'Aguas del Sur', line: 'Счёт за воду, 38,20 €', term: '2027-01-03' }), 'ru'), { title: 'Счёт за воду, 38,20 €', hint: 'Aguas del Sur · 3 января' })
  assert.deepEqual(linesOf(letter({ state: 'know', line: null, who: null }), 'ru'), { title: 'hola@fondo.example', hint: 'hola@fondo.example' })
  assert.deepEqual(linesOf(letter({ state: 'know', term: 'завтра' }), 'ru').hint, 'Фонд Norte', 'a term that is no day is not shown')
})
test('one that was dealt with is the thin card of every feed: whose it is, what was done and its second', () => {
  const at = new Date(2026, 11, 26, 14, 12, 5).getTime() / 1000, words = { lang: 'ru', answered: 'Вы ответили {at}', marked: 'Вы отметили это {at}', href: '/ru/mail/letters/g1' }
  const a = doneCard(letter({ state: 'wait_them', did: 'answered', doneAt: at }), words)
  assert.equal(a.title, 'Фонд Norte: Зовут на звонок'); assert.equal(a.line, 'Вы ответили 26 дек, 14:12:05'); assert.equal(a.sign, '✉️'); assert.equal(a.href, '/ru/mail/letters/g1')
  assert.equal(doneCard(letter({ state: 'know', did: 'marked', doneAt: at }), words).line, 'Вы отметили это 26 дек, 14:12:05')
})
test('two by name and the others by number: nobody who waits is left unsaid', () => {
  const l = [letter(), letter({ who: 'Марта' }), letter({ who: 'Нотариус' })]
  assert.equal(namesOf(l, 'ru', 'и ещё {n}'), 'Фонд Norte, Марта и ещё 1'); assert.equal(namesOf(l.slice(0, 2), 'ru', 'и ещё {n}'), 'Фонд Norte и Марта'); assert.equal(namesOf(l.slice(0, 1), 'ru', 'и ещё {n}', 7), 'Фонд Norte и ещё 6'); assert.equal(namesOf([], 'ru', 'и ещё {n}'), '')
})
test('an hour for a letter of this day, a day for an older one', () => {
  const at = new Date(2026, 11, 18, 10, 5).getTime() / 1000
  assert.equal(hourOf(at, '2026-12-18', 'ru'), '10:05'); assert.equal(hourOf(at, '2026-12-26', 'ru'), '18 дек'); assert.equal(hourOf(at, '2026-12-19', 'ru'), 'вчера'); assert.equal(hourOf(at, '2026-12-19', 'en'), 'yesterday')
})

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureChatTables(sql); return sql }
const io = { day: '2026-12-26', person: '42', lang: 'ru', base: '/ru/mail', zone: 'Atlantic/Canary' }
const words = (m) => m.parts.find((p) => p.type === 'text').text, keys = (m) => m.parts.find((p) => p.type === 'data-buttons')?.data.rows.flat() ?? []

test('a question and its answer are kept in the talk of that day, with where it was taken from and the way to the letter; the next question carries the pairs before it', async () => {
  const sql = await fresh(), asked = []
  const call = async (m, p, b) => { asked.push(b); return { ok: true, kind: 'found', answer: `Ответ ${asked.length}`, letters: [{ id: `g${asked.length}` }], source: 'Из письма фонда, сегодня в 11:48' } }
  for (const text of ['раз', 'два', 'три', 'четыре', 'пять']) await askMailTalk({ sql, call, text, ...io })
  const { messages } = await loadChat(sql, chatOfMail(io.day), { limit: 50 })
  assert.equal(messages.length, 10); assert.equal(words(messages[1]), 'Ответ 1\n> Из письма фонда, сегодня в 11:48'); assert.deepEqual(keys(messages[1]), [{ label: 'Открыть письмо', href: '/ru/mail/letters/g1' }])
  assert.deepEqual(asked.map((b) => b.before.length), [0, 1, 2, 3, 3]); assert.deepEqual(asked[4].before.at(-1), { q: 'четыре', a: 'Ответ 4' }, 'the line «from where» is no part of what was said'); assert.equal(asked[0].day, io.day)
  assert.equal((await loadChat(sql, chatOfMail('2026-12-25'), { limit: 5 })).messages.length, 0, 'another day has a talk of its own')
})
test('a refusal is an answer too: their words never stay without one, and no box leads to the connection', async () => {
  const sql = await fresh()
  await askMailTalk({ sql, call: async () => ({ ok: false, error: 'no_box' }), text: 'что в почте?', ...io }); await askMailTalk({ sql, call: async () => ({ ok: false, error: 'something_new' }), text: 'ну?', ...io })
  const { messages } = await loadChat(sql, chatOfMail(io.day), { limit: 9 })
  assert.match(words(messages[1]), /ещё не подключена/); assert.deepEqual(keys(messages[1]).map((k) => k.href), ['/ru/mail/connect']); assert.match(words(messages[3]), /не отвечает/); assert.equal(keys(messages[3]).length, 0)
})
test('what this part cannot do is said, never pretended; many letters bring no key to one of them', () => {
  const o = saidOf({ ok: true, kind: 'order', order: { do: 'reply', id: 'g7', words: 'да' } }, io)
  assert.match(o.text, /пока не умею/); assert.equal(o.rows[0][0].href, '/ru/mail/letters/g7'); assert.equal(o.mail.kind, 'order')
  assert.deepEqual(saidOf({ ok: true, kind: 'found', answer: 'Двое.', letters: [{ id: 'g1' }, { id: 'g2' }], source: '' }, io), { text: 'Двое.', rows: [], mail: { kind: 'found', letters: ['g1', 'g2'] } })
  assert.deepEqual(pairsOf([{ role: 'assistant', parts: [] }, { role: 'user', parts: [{ type: 'text', text: 'а' }] }]), [], 'a question that waits is no pair')
})

// ── the same question in the bot's common chat (screens 17–19) ──
const at = { lang: 'ru', base: '/ru/mail' }, found = (letters, more = {}) => ({ ok: true, kind: 'found', answer: '**Фонд Norte** зовёт на звонок.', source: 'Смотрел все 19 писем за сегодня', letters, ...more }), keysOf = (b) => b.buttons.map((k) => `${k.text} → ${k.href}`)
test('in the bot: where it was looked is a quote of its own; one letter — its key and the day, several — the one that waits, by its name; never more than two keys', () => {
  const one = botSaid(found([{ id: 'g1', who: 'Фонд Norte', state: 'know' }]), at)
  assert.deepEqual([one.text, one.quote], ['**Фонд Norte** зовёт на звонок.', 'Смотрел все 19 писем за сегодня']); assert.deepEqual(keysOf(one), ['Открыть письмо → /ru/mail/letters/g1', 'Почта за сегодня → /ru/mail'])
  assert.deepEqual(keysOf(botSaid(found([{ id: 'g7', who: 'Илья', state: 'know' }, { id: 'g1', who: 'Фонд Norte', state: 'wait_me' }, { id: 'g2', who: 'Марта', state: 'act' }]), at)), ['✉️ Фонд Norte → /ru/mail/letters/g1', 'Почта за сегодня → /ru/mail'])
  assert.equal(botSaid(found([{ id: 'g1', who: 'Ассоциация владельцев квартир на набережной' }, { id: 'g2' }]), at).buttons[0].text, '✉️ Ассоциация владельцев квартир…')
  assert.deepEqual(keysOf(botSaid(found([], { kind: 'none', answer: 'Сегодня нет.' }), at)), ['Почта за сегодня → /ru/mail'], 'nobody wrote and nothing older stands: the day alone')
  assert.deepEqual(keysOf(botSaid(found([], { kind: 'closed' }), at)), ['Чьи письма не читать → /ru/mail/closed'])
})
test('in the bot a refusal says what it is and leads where it can be put right; what passes by itself has no key; the mail\'s own words are said when we have none', () => {
  const no = (error, why) => botSaid({ ok: false, error, why }, at)
  assert.match(no('no_box').text, /^Не знаю: ваша почта ко мне не подключена/); assert.match(no('no_box').quote, /защищённом окне/); assert.deepEqual(keysOf(no('no_box')), ['Подключить Gmail → /ru/mail/connect'])
  assert.deepEqual([no('no_password', 'ящик ждёт пароль').text, keysOf(no('no_password'))], ['Ящик ждёт пароль.', ['Подключить Gmail → /ru/mail/connect']]); assert.deepEqual(keysOf(no('off', 'Почту отключили вы')), ['Настройки почты → /ru/mail/box'])
  assert.deepEqual([no('server_silent', 'Google не отвечает. Попробую через 5 минут').text, no('server_silent', 'x').buttons], ['Google не отвечает. Попробую через 5 минут.', []]); assert.match(no('something_new').text, /не отвечает/); assert.match(no('limit', 'лимит').text, /Лимит Claude/)
  assert.equal(saidOf({ ok: false, error: 'off', why: 'Почту отключили вы' }, io).text, 'Почту отключили вы.', 'the chat of a day says the same, never «ask in a minute»')
})
test('an order goes on to whoever can do it; the words for a common chat never send the person to the common chat', () => {
  const o = (d) => botSaid({ ok: true, kind: 'order', order: { do: d, id: 'g7' } }, at)
  assert.deepEqual([o('remind').order, keysOf(o('reply'))], ['remind', ['Открыть письмо → /ru/mail/letters/g7']]); assert.match(o('reply').text, /пока не умею/); assert.ok(!/общем чате|чате «План»/.test(o('matter').text + o('remind').text))
})
test('«подключи почту» is about the box and asks no model: the way to connect it, or its address; a letter is asked of the letters', async () => {
  const asks = async (text, box) => { const went = []; const r = await askInBot({ call: async (m, p) => { went.push(`${m} ${p.split('?')[0]}`); return p.startsWith('/api/mailbox') ? box : { ok: true, kind: 'none', answer: 'Сегодня нет.', letters: [], source: '' } }, text, zone: 'Atlantic/Canary', ...at }); return [went.join(), r] }
  for (const t of ['Подключи мою почту', 'Как подключить к тебе Gmail?', 'почта подключена?', 'Connect my inbox please']) assert.equal((await asks(t, { ok: true, state: 'none' }))[0], 'GET /api/mailbox', t)
  for (const t of ['Кто писал сегодня?', 'Подключили ли нам интернет? Они писали', 'Не подключай почту пока', 'Отключи почту']) assert.equal((await asks(t, { ok: true, state: 'none' }))[0], 'POST /api/mail-ask', t)
  assert.deepEqual(keysOf((await asks('Подключи почту', { ok: false, error: 'no_box' }))[1]), ['Подключить Gmail → /ru/mail/connect'])
  const box = { address: 'anna.example@gmail.com' }
  assert.equal(boxSaid({ ok: true, state: 'working', box }, at).text, 'Почта подключена: anna.example@gmail.com.'); assert.equal(boxSaid({ ok: true, state: 'no_password', box }, at).buttons[0].href, '/ru/mail/connect'); assert.equal(boxSaid({ ok: true, state: 'off', box }, at).buttons[0].href, '/ru/mail/box')
  assert.equal(boxSaid({ ok: true, state: 'trouble', box, reasons: [{ title: 'Google отозвал пароль' }] }, at).quote, 'Google отозвал пароль')
  assert.deepEqual(await askInBot({ call: async () => ({ absent: true }), text: 'Кто писал?', zone: 'UTC', ...at }), { absent: true })
})
test('the command of the router: the words come by its input, one line goes back; the pair key, never the element\'s own; no element with a mailbox and a silent one are told apart', async () => {
  const seen = [], serve = (f) => new Promise((done) => { const s = createServer(async (q, a) => { let raw = ''; for await (const d of q) raw += d; f(q, raw, (status, body) => { a.writeHead(status, { 'content-type': 'application/json' }); a.end(JSON.stringify(body)) }, a) }); s.listen(0, '127.0.0.1', () => done(s)) })
  let mail = 'answers', gives = true
  const post = await serve((q, raw, say, a) => { seen.push({ key: q.headers['x-node-key'], url: q.url, body: JSON.parse(raw) }); if (mail === 'answers') say(200, found([{ id: 'g1' }])); else a.destroy() })
  const core = await serve((q, raw, say) => { seen.push({ core: q.url, key: q.headers['x-node-key'] }); if (gives) say(200, { ok: true, to: 'post', port: post.address().port, key: 'pair-key' }); else say(404, { ok: false, reason: 'no element on this node gives «mailbox»' }) })
  const run = (input, args = ['ask', '--router']) => new Promise((done) => { const p = execFile(process.execPath, [fileURLToPath(new URL('../../scripts/mail.mjs', import.meta.url)), ...args], { env: { PATH: process.env.PATH, SETTINGS_SECRET: 'own-key', ARCHITECT_URL: `http://127.0.0.1:${core.address().port}`, NODE_DOMAIN_FILE: '', SERVICE_DATA_DIR: '', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' } }, (e, out, err) => done({ code: e?.code ?? 0, out: out.trim(), err })); p.stdin.end(input) }), line = (r) => JSON.parse(r.out.replace(/^===MAIL=== /, ''))
  try {
    const r = await run(JSON.stringify({ text: 'Кто писал?', before: [{ q: 'а', a: 'б' }, { q: 1 }] })), asked = seen.find((x) => x.body)
    assert.deepEqual([r.code, line(r).kind, line(r).buttons.length, r.out.split('\n').length], [0, 'found', 2, 1]); assert.deepEqual([asked.key, asked.url, asked.body.before, asked.body.lang, 'day' in asked.body], ['pair-key', '/api/mail-ask', [{ q: 'а', a: 'б' }], 'ru', false])
    assert.deepEqual(seen.filter((x) => x.core).map((x) => [x.core, x.key]), [['/api/node/pair-key?provides=mailbox', 'own-key']])
    const words = await run('', ['ask', 'Кто', 'писал?', '--lang', 'en']); assert.match(words.out, /\n> Смотрел все 19 писем за сегодня\nOpen the letter: .*\/en\/mail\/letters\/g1/); assert.equal(seen.findLast((x) => x.body).body.text, 'Кто писал?')
    mail = 'dies'; assert.match(line(await run('{"text":"Кто писал?"}')).text, /не отвечает/)
    gives = false; assert.deepEqual(line(await run('{"text":"Кто писал?"}')), { absent: true }); assert.equal((await run('{"text":" "}')).code, 2); assert.equal((await run('no json')).code, 2)
  } finally { post.close(); core.close() }
})
test('4853: the home says that the mail is not connected; a lost password is said too; connected today is one thin line; turned off, no such element and a silence say nothing', () => {
  const noughts = { since: '2026-12-16', total: 0, done: 0, ended: null, letters: 0 }; assert.equal(stepOf({ here: true, state: 'no_password', first: noughts, looked: null }), 'connect', 'the live answer of 26 December: an address without its password')
  assert.equal(stepOf({ here: true, state: 'no_password', first: { ...noughts, done: 40 }, looked: null }), 'day'); assert.equal(mailPlate({ here: true, state: 'no_password', first: noughts, looked: null }).kind, 'connect')
  const now = new Date('2026-12-26T11:00:00').getTime(), today = Math.floor(now / 1000) - 60, box = { address: 'anna@gmail.com' }, first = { ended: 1 }, plate = (s) => mailPlate(s, now)
  assert.deepEqual(plate({ here: true, state: 'none' }), { kind: 'connect' }); assert.deepEqual(plate({ here: true, state: 'no_password', first: null }), { kind: 'connect' })
  assert.equal(plate({ here: true, state: 'trouble', first, box, reasons: [{ code: 'password_revoked' }] }).kind, 'password'); assert.equal(plate({ here: true, state: 'trouble', first, box, reasons: [{ code: 'model_limit' }] }), null, 'it passes by itself')
  assert.deepEqual(plate({ here: true, state: 'working', first, box, consentAt: today }), { kind: 'works', address: 'anna@gmail.com' }); assert.equal(plate({ here: true, state: 'working', first, box, consentAt: today - 90_000 }), null)
  for (const s of [null, { here: false }, { here: true, state: 'off', first, settings: { on: false } }]) assert.equal(plate(s), null)
})
