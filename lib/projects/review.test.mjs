// 993-11-4: the morning question kept in the matter's own chat — its words, its two keys, one per matter; the press rewrites it once.
// The real chat store over a real SQLite in memory (npm run test:projects). Exit code 1 on a miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { ensureChatTables, loadChat, openAsksOf, saveMessage } from '../chat/store.mjs'
import { chooseDraft, openDrafts, proposeMatter } from './choices.mjs'
import { keepQuestion, questionParts, reviewAsk, settleQuestion } from './review.mjs'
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
  assert.equal(questionParts({ notice: 'n', href: HREF, last: { text: '$& $1', at: LAST.at }, lang: 'en' })[0].text, '⏰ Is this matter still alive?\nThe last step — 18 December: “$& $1”.', 'negative: a step\'s own signs are never a pattern')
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

test('the press rewrites the question ONCE: the outcome\'s words, no keys; a second press, another matter and an empty outcome change nothing', async () => {
  const sql = await fresh()
  await keepQuestion(sql, { notice: 'a1b2c3d4', file: FILE, href: HREF, lang: 'ru', at: 2000 })
  await keepQuestion(sql, { notice: 'a1b2c3d4', file: OTHER, href: HREF, lang: 'ru', at: 2000 })
  assert.equal(await settleQuestion(sql, { notice: 'a1b2c3d4', file: FILE, text: '' }), 0, 'negative: no words — the question keeps its keys')
  assert.equal(await settleQuestion(sql, { notice: 'dead0000', file: FILE, text: 'x' }), 0, 'negative: another notice')
  assert.equal((await openAsksOf(sql, FILE)).length, 1)
  assert.equal(await settleQuestion(sql, { notice: 'a1b2c3d4', file: FILE, text: ' ✅ Закрыто в 08:12 —  дело выполнено. ' }), 1)
  assert.equal(await settleQuestion(sql, { notice: 'a1b2c3d4', file: FILE, text: 'второе нажатие' }), 0)
  const [q] = await talk(sql)
  assert.deepEqual([q.parts, q.metadata.at], [[{ type: 'text', text: '✅ Закрыто в 08:12 — дело выполнено.' }], 2000], 'the message stays where it stood')
  assert.equal(keysOf((await talk(sql, OTHER))[0]).length, 1, 'negative: the same card\'s other matter still waits')
  assert.deepEqual(await openAsksOf(sql, FILE), [])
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
