// `npm run chat` end to end (node step 968-A3, T-A3a): the command runs as the node's hooks will run it, over HTTP to a fake data
// element — `/db/migrate` on a real SQLite, `/media/upload` and `DELETE /media/<id>` on a Map, each refusing a call without this
// element's key — so the same remote road as on a node is walked. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sqlOnFile } from '../lib/projects/store.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KEY = 'k9test.0123456789abcdef'
const sql = sqlOnFile(new (createRequire(import.meta.url)('better-sqlite3'))(':memory:'))
const files = new Map()
let next = 0
const body = (req) => new Promise((ok) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => ok(Buffer.concat(c))) })
const server = createServer(async (req, res) => {
  const send = (status, json) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(json)) }
  if (req.headers['x-element-key'] !== KEY) return send(401, { error: 'no key' })
  try {
    if (req.method === 'POST' && req.url === '/db/migrate') { const { sql: text, params } = JSON.parse(String(await body(req))); return send(200, { ok: true, rows: await sql(text, params ?? []) }) }
    if (req.method === 'POST' && req.url === '/media/upload') { const raw = await body(req); const id = `st${String(++next).padStart(8, '0')}`; files.set(id, raw.length); return send(200, { item: { id } }) }
    const drop = /^\/media\/([^/]+)$/.exec(req.url ?? '')
    if (req.method === 'DELETE' && drop) return send(files.delete(decodeURIComponent(drop[1])) ? 200 : 404, {})
    return send(404, { error: 'unknown' })
  } catch (e) { return send(500, { error: String(e.message) }) }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const dir = mkdtempSync(join(tmpdir(), 'chat-cmd-'))
const photo = join(dir, 'шкаф.jpg')
writeFileSync(photo, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))
// The command runs in a child process: the fake data element answers from this one, so the child must never be awaited synchronously.
// 971-1: the run's model and effort start EMPTY in every child (a test run inside an agent session inherits its own), set only where a case names them
const runWith = (extra, ...args) => new Promise((ok) => {
  const env = { ...process.env, FRACTERA_RUN_MODEL: '', FRACTERA_RUN_EFFORT: '', REMOTE_DATA_URL: `http://127.0.0.1:${server.address().port}`, ELEMENT_KEY: KEY, ...extra }
  const p = spawn(process.execPath, [join(ROOT, 'scripts/chat.mjs'), ...args], { cwd: ROOT, env })
  let out = ''
  let err = ''
  p.stdout.on('data', (d) => { out += d })
  p.stderr.on('data', (d) => { err += d })
  p.on('close', (status) => ok({ status, out: out.trim(), err: err.trim() }))
})
const run = (...args) => runWith({}, ...args)
let failed = 0
const check = async (name, fn) => { try { await fn(); console.log(`  ✓ ${name}`) } catch (e) { failed++; console.error(`  ✗ ${name}: ${e.message}`) } }
try {
  let first
  await check('T-A3a: a text and a photo from the command line → one message, parts text + file storage:<id>, the photo in «Хранилище»', async () => {
    const r = await run('save', '--chat', 'k9shkaf', '--via', 'telegram', '--author', 'person:42', '--tg', '42:100', '--text', 'вот шкаф', '--file', photo)
    assert.equal(r.status, 0, r.err)
    first = JSON.parse(r.out)
    assert.equal(first.stored, true)
    const [m] = await sql('SELECT * FROM chat_messages')
    const parts = JSON.parse(m.parts)
    assert.deepEqual(parts.map((p) => p.type), ['text', 'file'])
    assert.equal(parts[1].url, 'storage:st00000001')
    assert.equal(parts[1].mediaType, 'image/jpeg')
    assert.deepEqual([m.tg_chat, m.tg_msg, m.author, m.via], [42, 100, 'person:42', 'telegram'])
    assert.deepEqual([...files.keys()], ['st00000001'])
    assert.equal((await sql('SELECT storage_id FROM chat_files'))[0].storage_id, 'st00000001')
  })
  await check('T-A3a negative: the same Telegram message again → still one row, stored: false, nothing uploaded', async () => {
    const r = await run('save', '--chat', 'k9shkaf', '--via', 'telegram', '--author', 'person:42', '--tg', '42:100', '--text', 'вот шкаф', '--file', photo)
    assert.equal(r.status, 0, r.err)
    assert.deepEqual(JSON.parse(r.out), { id: first.id, chatId: 'k9shkaf', stored: false })
    assert.equal((await sql('SELECT COUNT(*) AS n FROM chat_messages'))[0].n, 1)
    assert.equal(files.size, 1)
  })
  await check('a refused message takes its upload back; load and of-telegram answer', async () => {
    const r = await run('save', '--chat', 'k9shkaf', '--via', 'email', '--author', 'person:42', '--file', photo)
    assert.equal(r.status, 1)
    assert.match(r.err, /via/)
    assert.equal(files.size, 1)
    const page = JSON.parse((await run('load', '--chat', 'k9shkaf')).out)
    assert.equal(page.messages[0].id, first.id)
    const of = await run('of-telegram', '42', '100')
    assert.deepEqual(JSON.parse(of.out), { chatId: 'k9shkaf', messageId: first.id })
    assert.equal((await run('of-telegram', '42', '101')).status, 1)
  })
  await check('968-D1: the agent opens a branch and a variant under it, closes it with the reason, the tiles say so · a close without a reason or of a foreign branch is refused', async () => {
    const o = await run('branch', 'open', '--chat', 'k9shkaf', '--title', 'Вася · мастер', '--party', 'Вася', '--text', 'Написал Васе.')
    assert.equal(o.status, 0, o.err)
    const { branch } = JSON.parse(o.out)
    const v = JSON.parse((await run('branch', 'open', '--chat', 'k9shkaf', '--title', 'Завтра · 30 $', '--parent', branch)).out)
    assert.equal((await run('save', '--chat', 'k9shkaf', '--via', 'relay', '--author', 'party:Вася', '--branch', v.branch, '--text', 'Завтра за 30 $')).status, 0)
    const c = await run('branch', 'close', '--chat', 'k9shkaf', '--branch', v.branch, '--reason', 'дорого', '--text', 'Закрыл: дорого.')
    assert.equal(c.status, 0, c.err)
    const top = JSON.parse((await run('branches', '--chat', 'k9shkaf')).out)
    assert.deepEqual(top.map((t) => [t.title, t.state, t.branches, t.lastLine]), [['Вася · мастер', 'open', 1, 'Закрыл: дорого.']])
    const low = JSON.parse((await run('branches', '--chat', 'k9shkaf', '--parent', branch)).out)
    assert.deepEqual(low.map((t) => [t.title, t.state, t.reason]), [['Завтра · 30 $', 'closed', 'дорого']])
    const tree = JSON.parse((await run('load', '--chat', 'k9shkaf', '--branch', branch, '--subtree', '--limit', '50')).out)
    assert.equal(tree.messages.length, 3, 'the variant\'s opening, Вася\'s words and the close')
    assert.equal((await run('branch', 'close', '--chat', 'k9shkaf', '--branch', v.branch)).status, 2, 'no reason')
    assert.equal((await run('branch', 'close', '--chat', 'k9other', '--branch', v.branch, '--reason', 'x')).status, 2, 'a foreign chat')
  })
  await check('971-1: an answer keeps the model and effort of its session; the person\'s message never does', async () => {
    const env = { FRACTERA_RUN_MODEL: 'haiku', FRACTERA_RUN_EFFORT: 'medium' }
    const a = await runWith(env, 'save', '--chat', 'k9model', '--via', 'clock', '--author', 'executor', '--role', 'assistant', '--text', 'Готово')
    assert.equal(a.status, 0, a.err)
    const p = await runWith(env, 'save', '--chat', 'k9model', '--via', 'telegram', '--author', 'person:42', '--text', 'спасибо')
    assert.equal(p.status, 0, p.err)
    const none = await run('save', '--chat', 'k9model', '--via', 'clock', '--author', 'executor', '--role', 'assistant', '--text', 'Без модели')
    assert.equal(none.status, 0, none.err)
    const kept = JSON.parse((await run('load', '--chat', 'k9model')).out).messages
    assert.deepEqual(kept.map((m) => [m.metadata.author, m.metadata.model ?? null, m.metadata.effort ?? null]),
      [['executor', 'haiku', 'medium'], ['person:42', null, null], ['executor', null, null]], 'negative: no model in the env — none kept, never a guess')
  })
} finally {
  server.close()
  rmSync(dir, { recursive: true, force: true })
}
if (failed) { console.error(`===CHAT_COMMAND_FAILED=== ${failed}`); process.exit(1) }
console.log('===CHAT_COMMAND_OK=== npm run chat over the data door: a text and a photo kept once, a repeat stored: false, a refusal takes its upload back')
