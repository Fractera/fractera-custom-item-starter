// Core steps 993-11-1 and 993-15 (Roma, 2026-12-21, Telegram 3499, 3524; the mock 3564–3567): the keyboard an answer carried in Telegram
// is kept beside its words and drawn under its bubble in Projects; the place question is its own message, and once answered only that
// message changes — in Telegram and in the chat store. A real SQLite in memory, Telegram faked; a negative control in every case.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { validateUIMessages } from 'ai'
import { DATA_SCHEMAS, ensureChatTables, loadChat, messagesOfAsk, replaceParts, saveMessage } from '../chat/store.mjs'
import { sqlOnFile } from './store.mjs'
import { addThread, ensureTables } from './threads.mjs'
import { askDoneText, askPlace } from './my-places.mjs'
import { cardForm, cardRowsOf, feedButtons, placeAskOf } from './feed-card.mjs'
import { closeAsk, keepReply, keptRows, messageWithButtons, rowsOf } from './telegram.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); await ensureChatTables(sql); return sql }
const SITE = 'https://kub97.example.dev'
const FILE = 'k9tap0000001'
const CHAT_HREF = `/ru/tg/projects/home/renovation/${FILE}`
const FEED = feedButtons({ lang: 'ru', chatHref: CHAT_HREF, artifacts: [{ id: 'art1' }], model: 'sonnet' })
const ASK = placeAskOf({ lang: 'ru', ask: 'mxyz1234abcd', kind: 'строительный магазин' })
const sent = (rows) => rows.map((r) => r.map((b) => ({ label: b.text, href: b.web_app.url.slice(SITE.length) })))

test('the keyboard the bot sends is the keyboard the chat keeps — one grouping for a message and one for a card', () => {
  const cases = [
    [[{ label: '💬 Шкаф', href: '/ru/a' }, { label: '💬 Кран', href: '/ru/b' }, { label: '💬 Ящик', href: '/ru/c' }, { label: '💬 Лишний', href: '/ru/d' }], 3],
    [FEED, 4],
    [[...ASK.buttons, ...FEED], 4],
    [[{ label: 'x'.repeat(70), href: '/ru/long', row: 2 }, { label: 'y', href: '/ru/y' }], 3],
  ]
  for (const [buttons, max] of cases) {
    const body = messageWithButtons({ chat: '42', text: 'ответ', site: SITE, buttons, max })
    assert.deepEqual(sent(body.reply_markup.inline_keyboard), rowsOf(buttons, max))
  }
  assert.equal(rowsOf(cases[0][0], 3).length, 3, 'without rows: one key a row, at most max')
  assert.equal(rowsOf(cases[3][0], 3)[1][0].label.length, 60, 'a label is clipped the same way it is sent')
  for (const buttons of [FEED, [{ label: '💬 В Проекты', href: CHAT_HREF }, { label: '🚀 Выложить', href: '/ru/tg/deploy' }]]) {
    const form = cardForm({ chat: '42', photo: Buffer.from([1]), caption: 'c', site: SITE, buttons })
    assert.deepEqual(sent(JSON.parse(form.get('reply_markup')).inline_keyboard), cardRowsOf(buttons))
  }
  assert.equal(cardRowsOf([{ label: 'a', href: '/a' }, { label: 'b', href: '/b' }]).length, 1, 'negative: a card keeps its keys side by side, unlike a message')
})

test('kept beside the words: the answer\'s rows, less the key into this very chat; validated by the AI SDK', async () => {
  const sql = await fresh()
  await keepReply(sql, { files: [FILE], chat: '42', messageId: 7, text: 'Записал покупку', rows: rowsOf(FEED, 4) })
  const [m] = (await loadChat(sql, FILE)).messages
  assert.deepEqual(m.parts, [{ type: 'text', text: 'Записал покупку' }, { type: 'data-buttons', data: { rows: [
    [{ label: '📄 В артефакты', href: `${CHAT_HREF}/art1` }],
    [{ label: '⬇️ Haiku', href: `${CHAT_HREF}?up=haiku-medium` }, { label: '⬆️ Opus', href: `${CHAT_HREF}?up=opus-high` }],
  ] } }], '«💬 В Проекты» dropped: inside Projects the person is already there')
  await validateUIMessages({ messages: [m], dataSchemas: DATA_SCHEMAS })
  await keepReply(sql, { files: [FILE], chat: '42', messageId: 8, text: 'Без кнопок' })
  await keepReply(sql, { files: [FILE], chat: '42', messageId: 9, text: 'Только своя', rows: [[{ label: '💬 В Проекты', href: CHAT_HREF }]] })
  const rest = (await loadChat(sql, FILE)).messages.slice(1)
  assert.deepEqual(rest.map((x) => x.parts.length), [1, 1], 'negative: no rows, or only the key into this chat — no data part')
  await keepReply(sql, { files: [FILE, 'k9other00001'], chat: '42', messageId: 10, text: 'Оба', rows: [[{ label: '💬 Кран', href: CHAT_HREF }]] })
  assert.equal((await loadChat(sql, 'general')).messages[0].parts[1].data.rows[0][0].label, '💬 Кран', 'in `general` a key into a matter is a real way')
  assert.deepEqual(keptRows([[{ label: 'evil', href: 'https://evil.example' }, { label: 'p', href: '//evil.example' }, { label: ' ', href: '/ru/x' }]], FILE), [],
    'negative: a scheme, `//` or an empty label is never kept')
})

test('the store refuses a broken keyboard and writes no row (negative)', async () => {
  const sql = await fresh()
  const keys = (rows) => ({ role: 'assistant', parts: [{ type: 'text', text: 't' }, { type: 'data-buttons', data: { rows } }], metadata: { via: 'telegram', author: 'agent' } })
  for (const rows of [[[{ label: 'evil', href: 'https://evil.example' }]], [[{ label: 'p', href: '//evil.example' }]], [[{ label: 'я'.repeat(61), href: '/ru/x' }]], [[]], [[{ label: 'x', href: '/x', extra: 1 }]]]) {
    await assert.rejects(saveMessage(sql, FILE, keys(rows)), /not a UIMessage/)
  }
  assert.equal((await sql('SELECT COUNT(*) AS n FROM chat_messages', []))[0].n, 0)
  await saveMessage(sql, FILE, keys([[{ label: 'я'.repeat(60), href: '/ru/x?up=opus-high' }]]))
  assert.equal((await sql('SELECT COUNT(*) AS n FROM chat_messages', []))[0].n, 1, 'sixty letters and an own path with a query are kept')
})

test('a message rewritten whole: its words and no keys; a branch-holding message never (negative)', async () => {
  const sql = await fresh()
  const { id } = await saveMessage(sql, FILE, { role: 'assistant', parts: [{ type: 'text', text: 'Вопрос?' }, { type: 'data-buttons', data: { rows: [[{ label: 'Да', href: '/ru/y' }]] } }], metadata: { via: 'telegram', author: 'agent' } })
  assert.equal(await replaceParts(sql, id, [{ type: 'text', text: '✅ Ответ' }]), true)
  const [m] = (await loadChat(sql, FILE)).messages
  assert.deepEqual(m.parts, [{ type: 'text', text: '✅ Ответ' }])
  assert.equal((await sql('SELECT text FROM chat_messages WHERE id = ?', [id]))[0].text, '✅ Ответ', 'the searchable text follows')
  assert.equal(await replaceParts(sql, 'm-none', [{ type: 'text', text: 'x' }]), false, 'negative: no such message — nothing')
  await assert.rejects(replaceParts(sql, id, [{ type: 'data-buttons', data: { rows: [[{ label: 'x', href: 'https://x' }]] } }]), /not a UIMessage/)
  await assert.rejects(replaceParts(sql, id, [{ type: 'data-branch', data: { id: 'b1', title: 'Вася', parties: [], parent: null } }]), /branches/)
  assert.deepEqual((await loadChat(sql, FILE)).messages[0].parts, [{ type: 'text', text: '✅ Ответ' }], 'a refused rewrite changes nothing')
})

test('993-15: the place question\'s own message closes into the outcome — Telegram and the store; the answer above untouched', async () => {
  const sql = await fresh()
  const t = await addThread(sql, { project: 'home/renovation', title: 'Кран', text: 'купил кран', at: 3_000_000 })
  const a = await askPlace(sql, { thread: t.id, kind: 'строительный магазин' })
  const q = placeAskOf({ lang: 'ru', ask: a.id, kind: a.kind })
  await keepReply(sql, { files: [t.id], chat: '42', messageId: 178, text: 'Записал покупку', rows: rowsOf(FEED, 4) })
  await keepReply(sql, { files: [t.id], chat: '42', messageId: 179, text: q.line, rows: rowsOf(q.buttons, 4), ask: a.id })
  assert.deepEqual((await messagesOfAsk(sql, a.id)).map((m) => m.metadata.tg.msg), [179])
  assert.deepEqual(await messagesOfAsk(sql, a.id.slice(0, -1)), [], 'negative: a prefix of the id finds nothing')
  const fs = await import('node:fs')
  const dir = fs.mkdtempSync(`${(await import('node:os')).tmpdir()}/answer-keys-`)
  fs.mkdirSync(`${dir}/channel/telegram`, { recursive: true })
  fs.writeFileSync(`${dir}/channel/telegram/.env`, 'TELEGRAM_BOT_TOKEN=123:abc\n')
  fs.writeFileSync(`${dir}/channel/telegram/access.json`, JSON.stringify({ allowFrom: ['42'] }))
  const calls = []
  const fake = async (url, init) => { calls.push({ method: url.split('/').pop(), body: JSON.parse(init.body) }); return { json: async () => ({ ok: true, result: true }), status: 200 } }
  const words = askDoneText({ lang: 'ru', state: 'saved', name: 'Leroy Merlin Adeje', kind: a.kind })
  assert.equal(words, '✅ Добавил «Leroy Merlin Adeje» в ваши места на карте')
  const r = await closeAsk(sql, { SERVICE_DATA_DIR: dir }, { ask: a.id, text: words }, fake)
  assert.deepEqual([r.messages, r.edited, r.kept], [1, 1, 1])
  assert.deepEqual(calls, [{ method: 'editMessageText', body: { chat_id: '42', message_id: 179, text: words, reply_markup: { inline_keyboard: [] } } }])
  const [answer, closed] = (await loadChat(sql, t.id)).messages
  assert.deepEqual(closed.parts, [{ type: 'text', text: words }], 'the question became its outcome, no keys')
  assert.equal(answer.parts.length, 2, 'the answer above keeps its words and its keys')
  const none = await closeAsk(sql, { SERVICE_DATA_DIR: dir }, { ask: 'zzzz9999zzzz', text: 'x' }, fake)
  assert.deepEqual([none.messages, calls.length], [0, 1], 'negative: another question touches nothing')
  assert.equal(askDoneText({ lang: 'ru', state: 'declined', kind: 'строительный  магазин' }), 'Хорошо, «строительный магазин» не запоминаю')
  assert.equal(askDoneText({ lang: 'de', state: 'saved', name: '', kind: 'shop' }), '✅ Added «shop» to your places on the map', 'no name — the kind')
  fs.rmSync(dir, { recursive: true, force: true })
})

test('993-15: the place door closes the question only when the press changed it — a second press of a closed question changes nothing', () => {
  const door = readFileSync(new URL('../../app/[lang]/(protectedLayer)/tg/api/place/route.ts', import.meta.url), 'utf8')
  for (const [made, state] of [['u', 'saved'], ['d', 'declined'], ['s', 'saved']]) {
    assert.match(door, new RegExp(`const closed = ${made}\\.already \\? 0 : await closeQuestion\\(req, ${made}, "${state}"`), `the ${made} outcome`)
  }
  const reply = readFileSync(new URL('../../scripts/projects.mjs', import.meta.url), 'utf8')
  assert.match(reply, /const q = await sendWithButtons\(env, \{ chat, text: shaped\.ask\.text, buttons: shaped\.ask\.buttons, max: 4 \}\)/, 'the question is its own message')
  assert.match(reply, /rows: rowsOf\(shaped\.ask\.buttons, 4\), ask: askId/, 'kept with its id, so its answer finds it')
})

test('993-11-3: a build card kept with its words and keys, moved in place whole; a broken card is refused and writes nothing (negative)', async () => {
  const { partsOf } = await import('./telegram.mjs')
  const sql = await fresh()
  const card = { title: '🛠 Строю · шаг 2 из 4 · с 11:40', sub: '✨ Opus · max', progress: { done: 1, all: 4 }, items: [{ text: 'Прочитал задачу', state: 'done' }, { text: 'Делаю кнопку', state: 'active' }], note: null }
  await keepReply(sql, { files: [FILE], chat: '42', messageId: 300, text: 'сделай кнопку', card: true, rows: [[{ label: '💬 В Проекты', href: CHAT_HREF }]], chatCard: card })
  const [m] = (await loadChat(sql, FILE)).messages
  assert.deepEqual(m.parts.map((p) => p.type), ['text', 'data-card'], 'the key into this very chat dropped; the card beside the words')
  await validateUIMessages({ messages: [m], dataSchemas: DATA_SCHEMAS })
  const moved = { ...card, title: '🛠 Строю · шаг 3 из 4 · с 11:40', progress: { done: 2, all: 4 } }
  assert.equal(await replaceParts(sql, m.id, partsOf({ text: 'сделай кнопку', rows: [[{ label: '🚀 Выложить', href: '/ru/tg/deploy' }]], into: FILE, card: moved })), true)
  const [again] = (await loadChat(sql, FILE)).messages
  assert.deepEqual([again.id, again.parts[1].data.title, again.parts[2].data.rows[0][0].label], [m.id, '🛠 Строю · шаг 3 из 4 · с 11:40', '🚀 Выложить'], 'the same message, its card moved')
  for (const bad of [{ ...card, title: ' ' }, { ...card, items: [{ text: 'x', state: 'maybe' }] }, { ...card, colour: 'red' }, { ...card, progress: { done: 1, all: 0 } }]) {
    await assert.rejects(saveMessage(sql, FILE, { role: 'assistant', parts: [{ type: 'text', text: 't' }, { type: 'data-card', data: bad }], metadata: { via: 'telegram', author: 'agent' } }), /not a UIMessage/)
  }
  assert.equal((await sql('SELECT COUNT(*) AS n FROM chat_messages', []))[0].n, 1, 'nothing written by a broken card')
})
