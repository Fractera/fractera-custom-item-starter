// 993-11-4: the morning question kept in the matter's own chat — its words, its two keys, one per matter; the press rewrites it once.
// The real chat store over a real SQLite in memory (npm run test:projects). Exit code 1 on a miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { ensureChatTables, loadChat, openAsksOf, saveMessage, settleChat } from '../chat/store.mjs'
import { chooseDraft, openDrafts, proposeMatter } from './choices.mjs'
import { keepQuestion, questionParts, reviewAsk } from './review.mjs'
import { oneKeyboard } from '../chat/one-keyboard.mjs'
import { placeQuestion } from './review-place.mjs'
import { sqlOnFile } from './store.mjs'
import { ensureTables } from './threads.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const FILE = 'mxymsxzzd9754b78'
const OTHER = 'mxz0000000000001'
const HREF = `/ru/tg/projects/home/renovation/${FILE}`
const LAST = { text: 'Нашёл двух сантехников', at: Date.parse('2026-12-18T12:00:00Z') / 1000 }
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); await ensureChatTables(sql); return sql }
const talk = async (sql, id = FILE) => (await loadChat(sql, id, { limit: 50 })).messages
const keysOf = (m) => m.parts.find((p) => p.type === 'data-buttons')?.data.rows ?? null

test('the words: the question, the matter\'s last step by its day; the two keys lead to the matter itself with the notice and the act', () => {
  const [text, keys] = questionParts({ notice: 'a1b2c3d4', href: HREF, last: LAST, lang: 'ru' })
  assert.equal(text.text, '⏰ Это дело ещё живо?\nПоследний шаг — 18 декабря: «Нашёл двух сантехников».')
  assert.deepEqual(keys.data.rows, [[{ label: '✅ Закрыть', href: `${HREF}?review=a1b2c3d4&do=close` }, { label: '⏰ Отложить', href: `${HREF}?review=a1b2c3d4&do=later` }]])
  assert.equal(questionParts({ notice: 'n', href: HREF, lang: 'fr' })[0].text, '⏰ Is this matter still alive?', 'no last step — the question alone; another language — English')
  assert.equal(questionParts({ notice: 'n', href: HREF, last: { text: '$& $1', at: LAST.at }, lang: 'en' })[0].text, '⏰ Is this matter still alive?\nThe last step — December 18: “$& $1”.', 'negative: a step\'s own signs are never a pattern')
})

test('kept once, in the secretary\'s voice, with the notice\'s id; the next morning\'s question takes the place of the unanswered one', async () => {
  const sql = await fresh()
  await saveMessage(sql, FILE, { role: 'user', parts: [{ type: 'text', text: 'Течёт кран' }], metadata: { via: 'telegram', author: 'person:roma', at: 1000 } })
  assert.deepEqual(await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: HREF, last: LAST, lang: 'ru', at: 2000 }), { stored: true, replaced: 0 })
  assert.deepEqual(await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: HREF, last: LAST, lang: 'ru', at: 2001 }), { stored: false, replaced: 0 }, 'the same question twice is one message')
  const [, q] = await talk(sql)
  assert.deepEqual([q.role, q.metadata.author, q.metadata.sender, q.metadata.via, q.metadata.review, q.metadata.ask], ['assistant', 'agent', 'secretary', 'clock', 'a1b2c3d4', `a1b2c3d4${FILE}`])
  assert.deepEqual(await keepQuestion(sql, { notice: 'ffff0000', file: FILE, href: HREF, lang: 'ru', at: 3000 }), { stored: true, replaced: 1 })
  assert.deepEqual((await talk(sql)).map((m) => m.metadata.review ?? m.metadata.author), ['person:roma', 'ffff0000'], 'the person\'s words stay')
})

test('4778: the deed settles the question, whatever it was — its words stay, its keys go, once; another matter, a later question and one of another kind keep theirs', async () => {
  const sql = await fresh(), settled = async (id = FILE) => (await talk(sql, id)).map((m) => [m.metadata.review ?? m.metadata.ask, m.metadata.settled ?? null, Boolean(keysOf(m))])
  const place = (at, ask) => ({ role: 'assistant', parts: [{ type: 'text', text: 'Запомнить это место?' }, { type: 'data-buttons', data: { rows: [[{ label: '📍 Да', href: '/ru/tg/place/x' }]] } }], metadata: { via: 'telegram', author: 'agent', at, ask } })
  await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: HREF, lang: 'ru', at: 2000 })
  await keepQuestion(sql, { notice: 'a1b2c3d4', file: OTHER, href: HREF, lang: 'ru', at: 2000 })
  await saveMessage(sql, FILE, place(2500, 'placeask0001'))
  assert.equal(await settleChat(sql, FILE, { at: 1500, did: 'closed' }), 0, 'negative: asked after that moment — it waits')
  assert.equal(await settleChat(sql, FILE, { at: 3000, did: 'moved', to: 9000 }), 1)
  assert.deepEqual(await settled(), [['a1b2c3d4', { at: 3000, did: 'moved', to: 9000 }, false], ['placeask0001', null, true]], 'negative: another hour is no answer to «save this place?»')
  const words = questionParts({ notice: 'a1b2c3d4', href: HREF, lang: 'ru' })[0]
  assert.deepEqual((await talk(sql))[0].parts, [words], 'what was asked is still said by its own words')
  await saveMessage(sql, FILE, place(5000, 'placeask0002'))
  assert.equal(await settleChat(sql, FILE, { at: 4000, did: 'closed' }), 1, 'a matter that is over settles every question asked before it')
  assert.deepEqual(await settled(), [['a1b2c3d4', { at: 3000, did: 'moved', to: 9000 }, false], ['placeask0001', { at: 4000, did: 'closed' }, false], ['placeask0002', null, true]], 'the first deed is never written over; a question asked after the end lives')
  assert.deepEqual(await settled(OTHER), [['a1b2c3d4', null, true]], 'negative: the same card\'s other matter still waits')
  assert.deepEqual((await openAsksOf(sql, FILE)).map((m) => m.metadata.ask), ['placeask0002'])
})

test('a new question never takes away another kind of question; a wrong id or address keeps nothing', async () => {
  const sql = await fresh()
  const place = { role: 'assistant', parts: [{ type: 'text', text: 'Запомнить это место?' }, { type: 'data-buttons', data: { rows: [[{ label: '📍 Да', href: '/ru/tg/place/x' }]] } }], metadata: { via: 'telegram', author: 'agent', at: 1000, ask: 'placeask0001' } }
  await saveMessage(sql, FILE, place)
  assert.deepEqual(await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: HREF, lang: 'ru', at: 2000 }), { stored: true, replaced: 0 })
  assert.equal((await talk(sql)).length, 2, 'negative: the place question stays')
  assert.ok((await keepQuestion(sql, { notice: 'bad id', file: FILE, href: HREF })).error)
  assert.ok((await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: 'https://evil.example' })).error)
  assert.equal(reviewAsk('a1b2c3d4', 'не файл'), null)
  assert.equal(reviewAsk('---', FILE), null, 'negative: a notice id with nothing of its own never becomes the matter\'s bare id')
  assert.equal(reviewAsk('A'.repeat(64), FILE).length, 40)
  assert.equal((await talk(sql)).length, 2)
})

test('«Ждёт вашего решения»: only proposals nobody pressed, the newest first, at most four, and how many wait in all', async () => {
  const sql = await fresh()
  const ids = []
  for (let i = 0; i < 6; i++) ids.push((await proposeMatter(sql, { project: 'home/renovation', title: `Дело ${i}`, text: 'Течёт', retold: 'Я найду мастера, от тебя — адрес.', recommend: 'work' }, 1000 + i)).id)
  assert.equal(ids.filter(Boolean).length, 6)
  await chooseDraft(sql, { id: ids[5], chosen: 'work' })
  await chooseDraft(sql, { id: ids[3], chosen: 'drop' })
  const { rows, all } = await openDrafts(sql)
  assert.deepEqual([rows.map((r) => r.title), all], [['Дело 4', 'Дело 2', 'Дело 1', 'Дело 0'], 4])
  assert.deepEqual((await openDrafts(sql, 2)).rows.length, 2)
  assert.deepEqual(await openDrafts(await fresh()), { rows: [], all: 0 }, 'negative: nothing proposed — nothing waits')
})

test('where the question stands: in its place, or the talk\'s last message for the one who came for it — never twice, one keyboard drawn', () => {
  const K = [[{ label: 'k', href: '/x' }]]
  const msg = (id, buttons) => ({ id, text: id, who: 'w', buttons })
  const base = { who: '📅 Секретарь', reviews: [undefined, 'n1', undefined], talk: [msg('a'), msg('q', K), msg('b')] }
  const ids = (list) => list.map((m) => m.id).join(' ')
  const drawn = (list) => oneKeyboard(list).filter((m) => m.buttons).map((m) => m.id).join(' ')
  const plain = placeQuestion(base)
  assert.deepEqual([ids(plain), drawn(plain), plain[1].who], ['a q b', 'q', '📅 Секретарь'])
  assert.equal(drawn(placeQuestion({ ...base, closed: true })), '', 'negative: a finished matter is asked no more')
  assert.equal(ids(placeQuestion({ ...base, asked: 'n1' })), 'a q b', 'no keyboard below it — it stays where it was asked')
  const busy = { ...base, talk: [msg('a'), msg('q', K), msg('b', K)] }
  assert.deepEqual([ids(placeQuestion(busy)), drawn(placeQuestion(busy))], ['a q b', 'b'], 'opened from Projects — the last keyboard wins')
  const came = placeQuestion({ ...busy, asked: 'n1' })
  assert.deepEqual([ids(came), drawn(came)], ['a b q', 'q'], 'opened from the card — the same question, last')
  const stood = placeQuestion({ ...base, asked: 'n1', stand: msg('s', K) })
  assert.deepEqual([ids(stood), drawn(stood)], ['a b s q', 'q'], 'the node\'s own message never hides what the person came for')
  const made = msg('live', K)
  assert.deepEqual([ids(placeQuestion({ ...base, asked: 'old', made })), drawn(placeQuestion({ ...base, asked: 'old', made }))], ['a q b live', 'live'])
  assert.equal(ids(placeQuestion({ ...base, asked: 'old', made, closed: true })), 'a q b', 'negative: never asked about a finished matter')
  const small = { title: 'Кран', line: 'Вы отметили это 25 дек, 11:45:22' }, pressed = placeQuestion({ ...busy, asked: 'n1', closed: true, settled: { id: 'n1', small } })
  assert.deepEqual([ids(pressed), pressed.at(-1).small, pressed.at(-1).text, drawn(pressed)], ['a b q', small, null, 'b'], 'the small card stands where the question stood')
  assert.equal(placeQuestion({ ...base, asked: 'old', made, settled: { id: 'old', small } }).at(-1).small, small)
  // 4778: closed by words — the store keeps the deed, the question is read back small and with no keys: the one who came for it finds it in its own place, never under the last words
  const kept = { ...msg('q'), small }, byWords = placeQuestion({ ...base, talk: [msg('a'), kept, msg('b', K)], asked: 'n1', closed: true, made })
  assert.deepEqual([ids(byWords), byWords[1] === kept, drawn(byWords)], ['a q b', true, 'b'])
  const answered = { ...base, talk: [msg('a'), msg('q'), msg('b')] }
  assert.equal(ids(placeQuestion({ ...answered, asked: 'n1', made })), 'a q b', 'negative: a question answered before is not asked again')
})

test('a door over the element\'s own local file takes ONE statement at a time: the question is kept and settled there too', async () => {
  const db = new Database(':memory:')
  // the server\'s own executor (tg/api/next): prepare → all for a reading, run for a writing — never the whole table text at once
  const door = async (text, params = []) => (/^\s*(select|with|pragma)\b/i.test(text) ? db.prepare(text).all(...params) : (db.prepare(text).run(...params), []))
  assert.throws(() => db.prepare('SELECT 1; SELECT 2'), /more than one statement/, 'negative: such an executor refuses two')
  assert.deepEqual(await keepQuestion(door, { notice: 'a1b2c3d4', file: FILE, href: HREF, lang: 'ru', at: 2000 }), { stored: true, replaced: 0 })
  assert.equal(await settleChat(door, FILE, { at: 3000, did: 'closed' }), 1)
  await assert.rejects(ensureChatTables(async () => { throw new Error('database is locked') }), /locked/, 'negative: another trouble is never swallowed')
})
