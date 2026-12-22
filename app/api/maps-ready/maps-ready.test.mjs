// Samples of the door maps-ready (`npm run test:maps-ready`): exit code 1 on any miss.
import { handle } from './maps-ready.mjs'

let failures = 0
const node = { kind: 'node' }
const expect = async (label, input, caller, want, calls) => {
  let told = 0
  const got = await handle(input, caller, { tell: async () => { told++; return ['r1'] } })
  const ok = JSON.stringify(got) === JSON.stringify(want) && told === calls
  if (!ok) failures++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : `\n     got  ${JSON.stringify(got)}, told ${told}\n     want ${JSON.stringify(want)}, told ${calls}`}`)
}
const bad = { status: 422, body: { error: 'bad_input', reason: '{ area: "<its id>", state: "ready" | "failed", why? }' } }

await expect('the engine says «ready» — the engine is asked and the person told', { area: 'r1', state: 'ready', why: null }, { kind: 'element', id: 'geochron' }, { status: 200, body: { ok: true, told: ['r1'] } }, 1)
await expect('«failed» is an end too', { area: 'at28.1_-16.7', state: 'failed', why: 'network' }, node, { status: 200, body: { ok: true, told: ['r1'] } }, 1)
await expect('negative: a percent is no end', { area: 'r1', state: 'loading' }, node, bad, 0)
await expect('negative: no area', { state: 'ready' }, node, bad, 0)
await expect('negative: a path for an area', { area: '../x', state: 'ready' }, node, bad, 0)
await expect('negative: no key', { area: 'r1', state: 'ready' }, null, { status: 401, body: { error: 'bad_key', reason: 'no key of this node' } }, 0)

if (failures) { console.error(`===TEST_MAPS_READY_FAILED=== ${failures}`); process.exit(1) }
console.log('===TEST_MAPS_READY_OK===')
