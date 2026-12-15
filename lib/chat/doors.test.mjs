// The chat's doors without Next (node step 968-A3; npm run test:chat): `pageOf` and `inputOf` on a real SQLite in memory, and the
// locks of the four routes read from their files — the core's two by this element's own key only, the Mini App's two by its admin.
// Who is let in is proven live on an element (T-A6); here, that every route still asks. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { sqlOnFile } from '../projects/store.mjs'
import { inputOf, pageOf, stateOf } from './doors.mjs'
import { ensureChatTables, isChatFile, saveMessage, storageUrl } from './store.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureChatTables(sql); return sql }
const say = (text, meta = {}) => ({ role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author: 'person:42', ...meta } })

test('T-A3b: a page by its query — latest, around, the trunk, a Telegram message found; a wrong query 400, a foreign anchor 404', async () => {
  const sql = await fresh()
  const ids = []
  for (let i = 0; i < 5; i++) ids.push((await saveMessage(sql, 'k9shkaf', say(`№${i}`, { at: 1765700000000 + i, tg: { chat: 42, msg: 100 + i } }))).id)
  await saveMessage(sql, 'k9shkaf', say('Вася: 10 €', { at: 1765700000009, author: 'party:Вася', branch: 'e-vasya' }))
  const latest = await pageOf(sql, { chat: 'k9shkaf', limit: '3' })
  assert.equal(latest.status, 200)
  assert.deepEqual(latest.body.messages.map((m) => m.parts[0].text), ['№3', '№4', 'Вася: 10 €'])
  assert.equal(latest.body.before, true)
  const around = await pageOf(sql, { chat: 'k9shkaf', around: ids[2], limit: '3' })
  assert.deepEqual(around.body.messages.map((m) => m.id), ids.slice(1, 4))
  const trunk = await pageOf(sql, { chat: 'k9shkaf', trunk: '1' })
  assert.equal(trunk.body.messages.length, 5)
  const vasya = await pageOf(sql, { chat: 'k9shkaf', branch: 'e-vasya' })
  assert.deepEqual(vasya.body.messages.map((m) => m.metadata.author), ['party:Вася'])
  assert.deepEqual((await pageOf(sql, { tg_chat: '42', tg_msg: '102' })).body, { ok: true, chatId: 'k9shkaf', messageId: ids[2] })
  assert.equal((await pageOf(sql, { tg_chat: '42', tg_msg: '999' })).status, 404)
  for (const q of [{ chat: '../x' }, { chat: 'k9shkaf', limit: '0' }, { chat: 'k9shkaf', around: ids[0], after: ids[1] }, { chat: 'k9shkaf', branch: 'a b' }, { tg_chat: 'x', tg_msg: '1' }]) {
    assert.equal((await pageOf(sql, q)).status, 400, JSON.stringify(q))
  }
  assert.equal((await pageOf(sql, { chat: 'k9other', around: ids[0] })).status, 404)
})

test('T-A3d: the Mini App\'s words are kept as the session\'s person, via miniapp; a broken input is refused and leaves no row', async () => {
  const sql = await fresh()
  const kept = await inputOf(sql, 'k9shkaf', { text: '  согласны за 8 €  ', branch: 'e-vasya', author: 'agent' }, 'user-7f3a')
  assert.equal(kept.status, 201)
  const [m] = (await pageOf(sql, { chat: 'k9shkaf' })).body.messages
  assert.deepEqual([m.parts[0].text, m.metadata.author, m.metadata.via, m.metadata.branch], ['согласны за 8 €', 'person:user-7f3a', 'miniapp', 'e-vasya'])
  for (const [chat, body] of [['k9shkaf', { text: '   ' }], ['k9shkaf', { text: 'я'.repeat(4097) }], ['k9shkaf', null], ['../x', { text: 'x' }], ['k9shkaf', { text: 'x', branch: 'a b' }]]) {
    assert.equal((await inputOf(sql, chat, body, 'user-7f3a')).status, 400, JSON.stringify([chat, body]).slice(0, 80))
  }
  assert.equal((await inputOf(sql, 'k9shkaf', { text: 'x' }, '')).status, 401)
  assert.equal((await sql('SELECT COUNT(*) AS n FROM chat_messages'))[0].n, 1)
})

test('T-B3a: files of the field go to «Хранилище» and stand in the message after its text; the choice of model and effort is kept with it', async () => {
  const sql = await fresh()
  const held = new Map()
  const storage = { put: async (bytes, name, type) => { const id = `st${held.size + 1}`; held.set(id, { bytes, name, type }); return id }, drop: async (id) => held.delete(id) }
  const png = `data:image/png;base64,${Buffer.from('PNG-BYTES').toString('base64')}`
  const pdf = `data:application/pdf;base64,${Buffer.from('PDF-BYTES').toString('base64')}`
  const r = await inputOf(sql, 'k9shkaf', { text: 'Вот фото', files: [{ url: png, filename: 'ящик.png' }, { url: pdf, filename: 'инструкция.pdf' }], model: 'opus', effort: 'high' }, '42', { storage })
  assert.equal(r.status, 201)
  assert.deepEqual(r.files.map((f) => [f.url, f.mediaType, f.filename]), [['storage:st1', 'image/png', 'ящик.png'], ['storage:st2', 'application/pdf', 'инструкция.pdf']])
  assert.equal(held.get('st1').bytes.toString(), 'PNG-BYTES')
  const [m] = (await pageOf(sql, { chat: 'k9shkaf' })).body.messages
  assert.deepEqual(m.parts.map((p) => p.type), ['text', 'file', 'file'])
  assert.deepEqual([m.metadata.model, m.metadata.effort, m.metadata.via], ['opus', 'high', 'miniapp'])
  assert.equal(await isChatFile(sql, 'st1'), true, 'the open media route will refuse it')
  // files alone, no words
  assert.equal((await inputOf(sql, 'k9shkaf', { text: '', files: [{ url: png }] }, '42', { storage })).status, 201)
  // negatives: nothing of a refused message stays in «Хранилище», and no row
  const before = [held.size, (await sql('SELECT COUNT(*) AS n FROM chat_messages'))[0].n]
  const big = `data:video/mp4;base64,${Buffer.alloc(21 * 1024 * 1024).toString('base64')}`
  for (const [body, io] of [[{ text: 'x', files: [{ url: png }, { url: 'https://evil.example/x.png' }] }, { storage }], [{ files: [{ url: big }] }, { storage }],
    [{ text: 'x', files: Array.from({ length: 7 }, () => ({ url: png })) }, { storage }], [{ text: '' }, { storage }], [{ text: 'x', files: [{ url: png }] }, {}]]) {
    const st = (await inputOf(sql, 'k9shkaf', body, '42', io)).status
    assert.ok(st === 400 || st === 503, String(st))
  }
  assert.deepEqual([held.size, (await sql('SELECT COUNT(*) AS n FROM chat_messages'))[0].n], before)
})

test('T-A3c: a file is a chat file only when the chat store holds it — the open media route refuses exactly those', async () => {
  const sql = await fresh()
  await saveMessage(sql, 'k9shkaf', { ...say('фото'), parts: [{ type: 'text', text: 'фото' }, { type: 'file', mediaType: 'image/jpeg', url: storageUrl('st-photo') }] })
  assert.equal(await isChatFile(sql, 'st-photo'), true)
  assert.equal(await isChatFile(sql, 'st-public-banner'), false)
})

test('the locks stand: the core\'s chat doors by this element\'s own key only, the Mini App\'s by its admin, the open media route refuses chat files', () => {
  const read = (p) => readFileSync(join(ROOT, p), 'utf8')
  for (const p of ['app/api/chat/route.ts', 'app/api/chat/file/route.ts']) {
    const src = read(p)
    assert.match(src, /if \(!nodeOnly\(req\.headers\.get\("x-node-key"\)\)\) return needNodeKey\(\)/, p)
    assert.doesNotMatch(src, /nodeKeyOk/, `${p}: a neighbour's pair key must not open a person's talk`)
  }
  assert.match(read('app/[lang]/(protectedLayer)/tg/api/chat/route.ts'), /export async function GET[\s\S]*?adminOfMiniApp\(req\)[\s\S]*?export async function POST[\s\S]*?adminSessionOfMiniApp\(req\)/)
  assert.match(read('app/[lang]/(protectedLayer)/tg/api/chat/file/route.ts'), /adminOfMiniApp\(req\)/)
  assert.match(read('app/api/media/[id]/file/route.ts'), /isChatFile\(chatSql, id\)/)
})

test('T-D2b (doors): the tiles of a level with the branch and its path; the person closes and reopens a branch; wrong asks refused', async () => {
  const sql = await fresh()
  const open = (id, title, parent = null) => ({ type: 'data-branch', data: { id, title, parties: [], parent } })
  await saveMessage(sql, 'k9shkaf', { role: 'assistant', parts: [{ type: 'text', text: 'Двое' }, open('bvasya', 'Вася · мастер')], metadata: { via: 'telegram', author: 'agent', at: 1 } })
  await saveMessage(sql, 'k9shkaf', { role: 'assistant', parts: [open('bv30', 'Завтра · 30 $', 'bvasya')], metadata: { via: 'telegram', author: 'agent', at: 2, branch: 'bvasya' } })
  await saveMessage(sql, 'k9other', { role: 'assistant', parts: [open('bkolya', 'Коля')], metadata: { via: 'telegram', author: 'agent', at: 3 } })
  const top = await pageOf(sql, { chat: 'k9shkaf', tiles: '1' })
  assert.equal(top.status, 200)
  assert.deepEqual(top.body.tiles.map((t) => [t.id, t.state, t.branches]), [['bvasya', 'open', 1]])
  assert.equal(top.body.here, null)
  const low = await pageOf(sql, { chat: 'k9shkaf', tiles: '1', parent: 'bv30' })
  assert.deepEqual([low.body.here.title, low.body.here.path.map((p) => p.title)], ['Завтра · 30 $', ['Вася · мастер']])
  assert.equal((await pageOf(sql, { chat: 'k9shkaf', tiles: '1', parent: 'bkolya' })).status, 404, 'another matter\'s branch')
  const closed = await stateOf(sql, 'k9shkaf', { state: 'closed', branch: 'bv30', reason: ' дорого ' }, '42')
  assert.equal(closed.status, 201)
  const after = await pageOf(sql, { chat: 'k9shkaf', tiles: '1', parent: 'bvasya' })
  assert.deepEqual(after.body.tiles.map((t) => [t.state, t.reason]), [['closed', 'дорого']])
  assert.equal((await stateOf(sql, 'k9shkaf', { state: 'open', branch: 'bv30', reason: 'x' }, '42')).status, 201)
  assert.deepEqual((await pageOf(sql, { chat: 'k9shkaf', tiles: '1', parent: 'bvasya' })).body.tiles.map((t) => [t.state, t.reason]), [['open', null]])
  for (const [why, body, person, code] of [
    ['a state outside the list', { state: 'paused', branch: 'bv30' }, '42', 400],
    ['another matter\'s branch', { state: 'closed', branch: 'bkolya' }, '42', 400],
    ['no branch', { state: 'closed' }, '42', 400],
    ['no person', { state: 'closed', branch: 'bv30' }, '', 401],
  ]) assert.equal((await stateOf(sql, 'k9shkaf', body, person)).status, code, why)
  const kept = await pageOf(sql, { chat: 'k9shkaf', branch: 'bv30', limit: '50' })
  assert.deepEqual(kept.body.messages.map((m) => [m.metadata.author, m.parts[0].data.state]), [['person:42', 'closed'], ['person:42', 'open']])
})
