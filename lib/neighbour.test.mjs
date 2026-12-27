// Samples of a neighbour's door (npm run test:neighbour): a made-up core and made-up neighbours on real ports. The mail element was given
// another port while the HQ lived (26 December 2026), and the HQ called the dead one until its restart: here the neighbour moves, refuses,
// breaks off in the middle, and what is asked of the core is counted.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { neighbourFetch } from './neighbour.mjs'

const root = mkdtempSync(join(tmpdir(), 'neighbour-')), open = new Set()
const listen = (hear) => new Promise((done) => { const s = createServer(hear); open.add(s); s.listen(0, '127.0.0.1', () => done({ port: s.address().port, close: () => new Promise((r) => { open.delete(s); s.closeAllConnections(); s.close(r) }) })) })
after(async () => { for (const s of open) { s.closeAllConnections(); s.close() } rmSync(root, { recursive: true, force: true }) })
const says = (at, status = 200, heard = []) => (req, res) => { heard.push(req.headers['x-node-key']); res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify({ at })) }

const where = {}, asked = {}
const core = await listen((req, res) => {
  const id = new URL(req.url, 'http://core').searchParams.get('to')
  asked[id] = (asked[id] ?? 0) + 1
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, port: where[id], key: `pair-${id}` }))
})
mkdirSync(join(root, 'logs')); mkdirSync(join(root, 'data'))
writeFileSync(join(root, 'logs', 'runtime.json'), JSON.stringify({ port: core.port, hostname: '127.0.0.1' }))
const env = { SETTINGS_SECRET: 'mine', NODE_DOMAIN_FILE: join(root, 'data', 'domain.json') }
const call = (id, init) => neighbourFetch(id, '/api/door', init, { env })

test('a neighbour that stays is asked of the core once for ten calls', async () => {
  where.stays = (await listen(says('here'))).port
  for (let i = 0; i < 10; i++) assert.equal((await (await call('stays')).json()).at, 'here')
  assert.equal(asked.stays, 1)
})

test('a neighbour that moved to another port is found at once, and a letter is written once', async () => {
  const before = await listen(says('old')), heard = []
  where.moves = before.port
  assert.equal((await (await call('moves')).json()).at, 'old')
  await before.close()
  where.moves = (await listen(says('new', 200, heard))).port
  const r = await call('moves', { method: 'POST', body: '{"a":1}' })
  assert.equal((await r.json()).at, 'new'); assert.equal(asked.moves, 2); assert.deepEqual(heard, ['pair-moves'])
})

test('a neighbour that is down says so, and is asked for again when it is called again', async () => {
  const s = await listen(says('x')); where.down = s.port
  await call('down'); await s.close()
  await assert.rejects(call('down')); assert.equal(asked.down, 2, 'one more look at the core, no loop')
  where.down = (await listen(says('back'))).port
  assert.equal((await (await call('down')).json()).at, 'back')
})

test('a call that broke off in the middle is never made twice; the next one asks the core', async () => {
  let heard = 0
  where.breaks = (await listen((req) => { heard++; req.socket.destroy() })).port
  await assert.rejects(call('breaks', { method: 'POST', body: '{}' })); await assert.rejects(call('breaks', { method: 'POST', body: '{}' }))
  assert.equal(heard, 2); assert.equal(asked.breaks, 2)
})

test('a refusal comes back as it is, the same key is shown again, and another element at the old port does not hold us for ever', async () => {
  const heard = []; where.refuses = (await listen(says('no', 401, heard))).port
  assert.equal((await call('refuses')).status, 401); assert.equal((await call('refuses')).status, 401)
  assert.deepEqual(heard, ['pair-refuses', 'pair-refuses']); assert.equal(asked.refuses, 2)
  where.refuses = (await listen(says('it'))).port
  assert.equal((await call('refuses')).status, 200)
})
