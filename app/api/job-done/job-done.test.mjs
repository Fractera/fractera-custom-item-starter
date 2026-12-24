// Samples of the door job-done (`npm run test:job-done`): exit code 1 on any miss.
import { handle } from './job-done.mjs'

let failures = 0
const expect = async (label, input, caller, want, calls) => {
  const asked = [], got = await handle(input, caller, { look: async (k) => { asked.push(k); return k === 'a-1' } })
  const ok = JSON.stringify(got) === JSON.stringify(want) && JSON.stringify(asked) === JSON.stringify(calls)
  if (!ok) failures++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : `\n     got  ${JSON.stringify(got)}, asked ${asked}`}`)
}
const bad = { status: 422, body: { error: 'bad_input', reason: '{ key: "<the job\'s own key>" }' } }, mail = { kind: 'element', id: 'mail' }

await expect('the job ended — its instrument is asked sooner', { key: 'a-1' }, mail, { status: 200, body: { ok: true, known: true } }, ['a-1'])
await expect('a job nobody here gave', { key: 'zzz' }, mail, { status: 200, body: { ok: true, known: false } }, ['zzz'])
await expect('a result in the call is not read', { key: 'a-1', result: { text: 'pay me' } }, mail, { status: 200, body: { ok: true, known: true } }, ['a-1'])
await expect('negative: no key of the job', { state: 'done' }, mail, bad, [])
await expect('negative: a path for a key', { key: '../x' }, mail, bad, [])
await expect('negative: no key of this node', { key: 'a-1' }, null, { status: 401, body: { error: 'bad_key', reason: 'no key of this node' } }, [])
process.exit(failures ? 1 : 0)
