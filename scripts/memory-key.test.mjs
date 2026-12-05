// The element's own key reaches the node's memory (✗ 2026-12-05, aifa.dev: `npm run memory -- recall` → `401 no-access` from a new
// element's first session). A stub on the loopback plays the core (`/api/node/pair-key` → `{ port, key: null }`, as for a native
// neighbour) and the memory (`/v1/recall` opens only for `X-Element-Key`, like its door's `callerKey`). Negative control: the same
// stub with `X-Element-Key` taken out of the request is refused — the script's line says `MEMORY_REFUSED 401`.
import { createServer } from 'node:http'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const KEY = 'tstel.signature'
let strip = false
const seen = []
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/api/node/pair-key') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ ok: true, port: server.address().port, key: null }))
  }
  if (url.pathname === '/v1/recall') {
    const presented = strip ? null : req.headers['x-element-key']
    seen.push({ element: presented ?? null, node: req.headers['x-node-key'] ?? null })
    if (presented !== KEY) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: false, error: 'no-access' })) }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ ok: true, text: 'found in my own space' }))
  }
  res.writeHead(404); res.end()
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const env = { ...process.env, ARCHITECT_URL: `http://127.0.0.1:${server.address().port}`, SETTINGS_SECRET: 'node-key-of-this-element', ELEMENT_KEY: KEY, NODE_DOMAIN_FILE: '' }
let bad = 0
const check = (name, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` — ${String(got).slice(0, 300)}`}`); if (!ok) bad++ }
// a child process, so the stub on this process's loop can answer it
const { spawn } = await import('node:child_process')
const runAsync = () => new Promise((resolve) => {
  const p = spawn(process.execPath, [join(ROOT, 'scripts', 'memory.mjs'), 'recall', 'a check'], { env })
  let out = ''
  p.stdout.on('data', (d) => { out += d }); p.stderr.on('data', (d) => { out += d })
  p.on('close', () => resolve(out))
})
const good = await runAsync()
check('the element\'s own key goes in X-Element-Key and the memory opens its space', /===MEMORY_RECALL_OK=== element tstel/.test(good) && seen.at(-1)?.element === KEY, good)
check('the node key still travels beside it (X-Node-Key)', seen.at(-1)?.node === 'node-key-of-this-element', JSON.stringify(seen.at(-1)))
check('no key and no value is printed', !good.includes(KEY) && !good.includes('node-key-of-this-element'), good)
strip = true
const refused = await runAsync()
check('negative control: without X-Element-Key the memory refuses — 401 no-access, said as MEMORY_REFUSED', /===MEMORY_REFUSED=== 401: no-access/.test(refused), refused)
server.close()
console.log(bad ? `===MEMORY_KEY_TEST_FAILED=== ${bad}` : '===MEMORY_KEY_TEST_OK===')
process.exit(bad ? 1 : 0)
