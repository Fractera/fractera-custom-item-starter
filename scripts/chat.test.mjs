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
const run = (...args) => new Promise((ok) => {
  const env = { ...process.env, REMOTE_DATA_URL: `http://127.0.0.1:${server.address().port}`, ELEMENT_KEY: KEY }
  const p = spawn(process.execPath, [join(ROOT, 'scripts/chat.mjs'), ...args], { cwd: ROOT, env })
  let out = ''
  let err = ''
  p.stdout.on('data', (d) => { out += d })
  p.stderr.on('data', (d) => { err += d })
  p.on('close', (status) => ok({ status, out: out.trim(), err: err.trim() }))
})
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
} finally {
  server.close()
  rmSync(dir, { recursive: true, force: true })
}
if (failed) { console.error(`===CHAT_COMMAND_FAILED=== ${failed}`); process.exit(1) }
console.log('===CHAT_COMMAND_OK=== npm run chat over the data door: a text and a photo kept once, a repeat stored: false, a refusal takes its upload back')
