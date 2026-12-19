// The chat store's samples (node step 968-A2; npm run test:chat): a real SQLite in memory through the same executor a script uses,
// «Хранилище» faked as a Map. T-A2a every part kind round-trips and a broken message leaves no row; T-A2b the (at, id) cursor pages a
// chat whose ten messages share one `at` — and a time-only cursor, shown and never shipped, loses them; T-A2c one Telegram message is
// one row, and deletion takes the files that belong only to what is deleted. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { validateUIMessages } from 'ai'
import { sqlOnFile } from '../projects/store.mjs'
import {
  chatOfTelegram, deleteByAuthor, deleteChat, deleteMessage, ensureChatTables, fileAt, getChat, listChats, loadChat, moveMessages,
  newMessageId, reindexFiles, saveChat, saveMessage, storageUrl,
} from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureChatTables(sql); await ensureChatTables(sql); return sql }
const count = async (sql, table, where = '1', params = []) => (await sql(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, params))[0].n
const say = (text, meta = {}) => ({ role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author: 'person:42', ...meta } })

const EVERY_KIND = [
  { type: 'text', text: 'Вася, сколько за шкаф?' },
  { type: 'file', mediaType: 'image/jpeg', filename: 'шкаф.jpg', url: storageUrl('st-photo') },
  { type: 'reasoning', text: 'сравниваю двух мастеров' },
  { type: 'source-url', sourceId: 's1', url: 'https://example.com/master', title: 'Мастер' },
  { type: 'data-origin', data: { chat: 'k9matter', message: 'm-born-here' } },
  { type: 'tool-search', toolCallId: 'c1', state: 'output-available', input: { q: 'мастер' }, output: { found: 2 } },
  { type: 'dynamic-tool', toolName: 'quote', toolCallId: 'c2', state: 'output-available', input: {}, output: { eur: 10 } },
  { type: 'step-start' },
]

test('T-A2a: every part kind round-trips save → load → validateUIMessages unchanged, with its metadata and its file indexed', async () => {
  const sql = await fresh()
  const meta = { at: 1765700000000, via: 'telegram', author: 'person:42', tg: { chat: 42, msg: 7 }, replyTo: 'm-earlier', mood: 'рад' }
  const saved = await saveMessage(sql, 'k9matter', { id: 'm-every', role: 'assistant', parts: EVERY_KIND, metadata: meta })
  assert.deepEqual(saved, { id: 'm-every', chatId: 'k9matter', stored: true })
  const { messages, before, after } = await loadChat(sql, 'k9matter')
  assert.equal(messages.length, 1)
  assert.deepEqual(messages[0].parts, EVERY_KIND)
  assert.equal(messages[0].id, 'm-every')
  assert.equal(messages[0].role, 'assistant')
  assert.deepEqual(messages[0].metadata, meta)
  assert.deepEqual([before, after], [false, false])
  assert.deepEqual(await validateUIMessages({ messages }), messages)
  assert.equal((await sql('SELECT text FROM chat_messages'))[0].text, 'Вася, сколько за шкаф?')
  assert.deepEqual(await fileAt(sql, 'm-every', 1), { storageId: 'st-photo', mediaType: 'image/jpeg', filename: 'шкаф.jpg', chatId: 'k9matter' })
  assert.equal(await fileAt(sql, 'm-every', 0), null)
})

test('T-A2a negative: a broken message is refused and leaves no row, no chat and no file', async () => {
  const sql = await fresh()
  const broken = [
    [{ role: 'user', parts: [], metadata: { via: 'telegram', author: 'person:42' } }, /not a UIMessage/],
    [{ role: 'user', parts: [{ type: 'text' }], metadata: { via: 'telegram', author: 'person:42' } }, /not a UIMessage/],
    [{ role: 'user', parts: [{ type: 'weird' }], metadata: { via: 'telegram', author: 'person:42' } }, /not a UIMessage/],
    [{ ...say('x'), role: 'robot' }, /role/],
    [{ ...say('x'), id: '' }, /message id/],
    [say('x', { author: 'hacker' }), /author/],
    [say('x', { via: 'email' }), /via/],
    [say('x', { at: '2026-12-14' }), /metadata.at/],
    [say('x', { tg: { chat: 42 } }), /metadata.tg/],
    [{ ...say('x'), parts: [{ type: 'file', mediaType: 'image/png', url: storageUrl('st-big') }, { type: 'text', text: 'я'.repeat(300000) }] }, /at most/],
  ]
  for (const [message, why] of broken) await assert.rejects(saveMessage(sql, 'k9matter', message), why)
  await assert.rejects(saveMessage(sql, '../core', say('x')), /chat id/)
  assert.equal(await count(sql, 'chat_messages'), 0)
  assert.equal(await count(sql, 'chat_chats'), 0)
  assert.equal(await count(sql, 'chat_files'), 0)
})

// 30 messages: ten a second apart, ten that share ONE `at` (a batch Telegram delivered in one second), ten a second apart again.
async function thirty(sql) {
  const base = 1765700000000
  const ids = []
  for (let i = 0; i < 30; i++) {
    const at = i < 10 ? base + i * 1000 : i < 20 ? base + 10_000 : base + 20_000 + i * 1000
    ids.push((await saveMessage(sql, 'k9matter', { id: newMessageId(), ...say(`№${i}`, { at }) })).id)
  }
  return ids
}

test('T-A2b: the (at, id) cursor pages back and forth with no message missing or twice, ten equal times included', async () => {
  const sql = await fresh()
  const ids = await thirty(sql)
  let page = await loadChat(sql, 'k9matter', { limit: 7 })
  const back = [...page.messages]
  while (page.before) { page = await loadChat(sql, 'k9matter', { before: back[0].id, limit: 7 }); back.unshift(...page.messages) }
  assert.deepEqual(back.map((m) => m.id), ids)
  page = await loadChat(sql, 'k9matter', { after: ids[0], limit: 7 })
  const forth = [ids[0], ...page.messages.map((m) => m.id)]
  while (page.after) { page = await loadChat(sql, 'k9matter', { after: forth.at(-1), limit: 7 }); forth.push(...page.messages.map((m) => m.id)) }
  assert.deepEqual(forth, ids)
  const around = await loadChat(sql, 'k9matter', { around: ids[15], limit: 10 })
  assert.deepEqual(around.messages.map((m) => m.id), ids.slice(11, 21))
  assert.deepEqual([around.before, around.after], [true, true])
  await assert.rejects(loadChat(sql, 'other', { around: ids[15] }), /not in chat other/)
})

test('T-A2b negative control: a time-only cursor (`at < ?`) on the same data loses the messages that share one `at` — shown, not shipped', async () => {
  const sql = await fresh()
  const ids = await thirty(sql)
  let rows = await sql('SELECT id, at FROM chat_messages WHERE chat_id = ? ORDER BY at DESC LIMIT 7', ['k9matter'])
  const got = [...rows]
  while (rows.length === 7) {
    rows = await sql('SELECT id, at FROM chat_messages WHERE chat_id = ? AND at < ? ORDER BY at DESC LIMIT 7', ['k9matter', got.at(-1).at])
    got.push(...rows)
  }
  assert.ok(got.length < ids.length, `the time-only cursor found ${got.length} of ${ids.length}`)
  assert.equal(new Set(got.map((r) => r.id)).size, got.length)
})

test('a branch inside a matter: loadChat by branch gives that branch only, the trunk by null, the whole matter interleaved', async () => {
  const sql = await fresh()
  const at = 1765700000000
  await saveMessage(sql, 'k9shkaf', say('нужен мастер', { at }))
  await saveMessage(sql, 'k9shkaf', say('за 10 €', { at: at + 1, author: 'party:Вася', branch: 'e-vasya' }))
  await saveMessage(sql, 'k9shkaf', say('за 12 €', { at: at + 2, author: 'party:Петя', branch: 'e-petya' }))
  const texts = async (opts) => (await loadChat(sql, 'k9shkaf', opts)).messages.map((m) => m.parts[0].text)
  assert.deepEqual(await texts({}), ['нужен мастер', 'за 10 €', 'за 12 €'])
  assert.deepEqual(await texts({ branch: 'e-vasya' }), ['за 10 €'])
  assert.deepEqual(await texts({ branch: null }), ['нужен мастер'])
})

test('T-A2c: one Telegram message written twice is one row; the same message saved again changes nothing', async () => {
  const sql = await fresh()
  const first = await saveMessage(sql, 'k9matter', say('фото шкафа', { tg: { chat: 42, msg: 100 } }))
  const again = await saveMessage(sql, 'k9matter', say('фото шкафа', { tg: { chat: 42, msg: 100 } }))
  assert.equal(first.stored, true)
  assert.deepEqual(again, { id: first.id, chatId: 'k9matter', stored: false })
  const same = { id: 'm-same', ...say('ещё раз') }
  await saveMessage(sql, 'k9matter', same)
  assert.deepEqual(await saveMessage(sql, 'k9matter', same), { id: 'm-same', chatId: 'k9matter', stored: true })
  assert.equal(await count(sql, 'chat_messages'), 2)
  assert.deepEqual(await chatOfTelegram(sql, 42, 100), { chatId: 'k9matter', messageId: first.id })
  assert.equal(await chatOfTelegram(sql, 42, 101), null)
})

test('T-A2c: a deleted chat leaves no row and no file in «Хранилище»; the neighbour chat keeps its own; deletion by author and by message', async () => {
  const sql = await fresh()
  const storage = new Map(['st-a1', 'st-a2', 'st-b1', 'st-v1', 'st-shared'].map((s) => [s, 'bytes']))
  const dropFile = async (s) => { storage.delete(s) }
  const photo = (text, st, meta = {}) => ({ ...say(text, meta), parts: [{ type: 'text', text }, { type: 'file', mediaType: 'image/jpeg', url: storageUrl(st) }] })
  await saveChat(sql, { id: 'k9a', title: 'Шкаф', sessionId: 's-1' })
  await saveMessage(sql, 'k9a', photo('шкаф', 'st-a1'))
  await saveMessage(sql, 'k9a', photo('дверца', 'st-a2'))
  await saveMessage(sql, 'k9a', say('спасибо'))
  await saveMessage(sql, 'k9b', photo('другое дело', 'st-b1'))
  await assert.rejects(deleteChat(sql, 'k9a'), /dropFile/)
  assert.equal(await count(sql, 'chat_messages', 'chat_id = ?', ['k9a']), 3)
  assert.deepEqual(await deleteChat(sql, 'k9a', { dropFile }), { messages: 3, files: 2 })
  assert.deepEqual([...storage.keys()], ['st-b1', 'st-v1', 'st-shared'])
  assert.equal(await count(sql, 'chat_messages', 'chat_id = ?', ['k9a']), 0)
  assert.equal(await count(sql, 'chat_files', 'storage_id IN (?, ?)', ['st-a1', 'st-a2']), 0)
  assert.equal(await getChat(sql, 'k9a'), null)
  assert.equal((await loadChat(sql, 'k9b')).messages.length, 1)
  await saveMessage(sql, 'k9b', photo('от Васи', 'st-v1', { author: 'party:Вася' }))
  await saveMessage(sql, 'k9b', say('Вася ещё', { author: 'party:Вася' }))
  assert.deepEqual(await deleteByAuthor(sql, 'party:Вася', { dropFile }), { messages: 2, files: 1 })
  assert.equal(storage.has('st-v1'), false)
  const one = await saveMessage(sql, 'k9b', photo('общая', 'st-shared'))
  await saveMessage(sql, 'k9c', photo('та же картинка', 'st-shared'))
  assert.deepEqual(await deleteMessage(sql, one.id, { dropFile }), { messages: 1, files: 0 })
  assert.equal(storage.has('st-shared'), true)
})

test('a chat, its move, its lost file index rebuilt', async () => {
  const sql = await fresh()
  await saveChat(sql, { id: 'k9shkaf', title: 'Мастер для шкафа' })
  await saveChat(sql, { id: 'k9shkaf', sessionId: 's-exec' })
  const vasya = await saveMessage(sql, 'k9shkaf', { ...say('за 10 €', { author: 'party:Вася', branch: 'e-vasya' }), parts: [{ type: 'text', text: 'за 10 €' }, { type: 'file', mediaType: 'image/png', url: storageUrl('st-q') }] })
  const chat = await getChat(sql, 'k9shkaf')
  assert.equal(chat.title, 'Мастер для шкафа')
  assert.equal(chat.session_id, 's-exec')
  assert.equal(typeof chat.last_at, 'number')
  assert.equal(await moveMessages(sql, [vasya.id], 'k9vasya'), 1)
  assert.equal((await loadChat(sql, 'k9shkaf')).messages.length, 0)
  const moved = (await loadChat(sql, 'k9vasya')).messages[0]
  assert.equal(moved.metadata.branch, undefined)
  assert.deepEqual((await listChats(sql)).map((c) => c.id).sort(), ['k9shkaf', 'k9vasya'])
  await sql('DELETE FROM chat_files', [])
  assert.equal(await fileAt(sql, vasya.id, 1), null)
  assert.equal(await reindexFiles(sql, vasya.id), 1)
  assert.equal((await fileAt(sql, vasya.id, 1)).storageId, 'st-q')
})

test('989-3: who spoke — each sender of the closed list round-trips; free text or a person\'s message keeps none; old ones read as hq', async () => {
  const { senderOf } = await import('./store.mjs')
  const sql = await fresh()
  const kinds = ['hq', 'secretary', 'builder', 'reminder', 'node', 'matter:mxpdvinxf903a71f']
  for (const [i, sender] of kinds.entries()) {
    await saveMessage(sql, 'k9talk', { id: `m-s${i}`, role: 'assistant', parts: [{ type: 'text', text: `ответ ${i}` }], metadata: { at: 1765700000000 + i, via: 'telegram', author: 'agent', sender } })
  }
  // NEGATIVE controls: a caller's free text, a person's message claiming a voice, an old message without one
  await saveMessage(sql, 'k9talk', { id: 'm-free', role: 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { at: 1765700000100, via: 'telegram', author: 'agent', sender: 'Рома — главный' } })
  await saveMessage(sql, 'k9talk', { id: 'm-user', role: 'user', parts: [{ type: 'text', text: 'y' }], metadata: { at: 1765700000101, via: 'miniapp', author: 'person:42', sender: 'hq' } })
  await saveMessage(sql, 'k9talk', { id: 'm-old', role: 'assistant', parts: [{ type: 'text', text: 'z' }], metadata: { at: 1765700000102, via: 'telegram', author: 'agent' } })
  const { messages } = await loadChat(sql, 'k9talk', { limit: 50 })
  const by = Object.fromEntries(messages.map((m) => [m.id, m]))
  kinds.forEach((k, i) => assert.equal(by[`m-s${i}`].metadata.sender, k))
  assert.equal(by['m-free'].metadata.sender, undefined, 'free text is dropped, never kept')
  assert.equal(by['m-user'].metadata.sender, undefined, 'a person\'s message has no voice')
  assert.equal(senderOf(by['m-free']), 'hq')
  assert.equal(senderOf(by['m-old']), 'hq', 'an old message reads as its role\'s default')
  assert.equal(senderOf(by['m-s1']), 'secretary')
  assert.equal(senderOf(by['m-user']), null)
})
