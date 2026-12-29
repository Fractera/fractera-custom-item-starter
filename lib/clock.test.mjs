// The clock of an element (core step 1034): the person's zone beats the node's, the node's beats the machine's; a living process takes it at once.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { zoneHere } from './clock.mjs'

const base = mkdtempSync(join(tmpdir(), 'clock-'))
process.on('exit', () => rmSync(base, { recursive: true, force: true }))
const data = (name, zone) => { const d = join(base, name), ch = join(d, 'channel', 'telegram'); mkdirSync(ch, { recursive: true }); if (zone !== undefined) writeFileSync(join(ch, 'zone.json'), zone); return d }
const here = pathToFileURL(fileURLToPath(new URL('./clock-here.mjs', import.meta.url))).href
/** What a fresh process under these variables says of one moment: 2026-12-28T23:30 on the Canaries. */
const say = (env) => {
  const code = `await import(${JSON.stringify(here)}); const d = new Date('2026-12-28T23:30:00Z'); console.log(d.getDate(), d.getHours(), new Date(2026, 11, 28, 9).toISOString(), Intl.DateTimeFormat().resolvedOptions().timeZone)`
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: base, env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, ...env }, encoding: 'utf8', windowsHide: true })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim()
}

test('the person of this element beats the zone the node gave', () => {
  const env = { SERVICE_DATA_DIR: data('tokyo', '{"tz":"Asia/Tokyo"}'), TZ: 'Atlantic/Canary' }
  assert.deepEqual(zoneHere(env), { tz: 'Asia/Tokyo', from: 'person' })
  assert.equal(say(env), '29 8 2026-12-28T00:00:00.000Z Asia/Tokyo')
})
test('nobody said the zone here: the one the node gave', () => {
  const env = { SERVICE_DATA_DIR: data('none'), TZ: 'Atlantic/Canary' }
  assert.deepEqual(zoneHere(env), { tz: 'Atlantic/Canary', from: 'node' })
  assert.equal(say(env), '28 23 2026-12-28T09:00:00.000Z Atlantic/Canary')
})
test('a broken file or a zone nobody knows is no zone', () => {
  for (const bad of ['{', '{"tz":"Mars/Base"}', '{}']) assert.deepEqual(zoneHere({ SERVICE_DATA_DIR: data(`bad-${bad.length}`, bad), TZ: 'Asia/Kolkata' }), { tz: 'Asia/Kolkata', from: 'node' })
})
test('neither the person nor the node: the machine, and the caller hears it', () => {
  assert.equal(zoneHere({ SERVICE_DATA_DIR: data('machine') }).from, 'machine')
})
test('the edges of the planet: one moment, two days', () => {
  const at = (tz) => say({ SERVICE_DATA_DIR: data(tz.replace('/', '-'), JSON.stringify({ tz })) }).split(' ').slice(0, 2).join(' ')
  assert.deepEqual([at('Pacific/Pago_Pago'), at('Asia/Kolkata'), at('Pacific/Kiritimati')], ['28 12', '29 5', '29 13'])
})
test('their file is gone while the process lives: it goes back to the zone it was started with, never on by the hour of whoever was here before', () => {
  const code = `import { rmSync } from 'node:fs'; import { join } from 'node:path'; const { setClock } = await import(${JSON.stringify(pathToFileURL(fileURLToPath(new URL('./clock.mjs', import.meta.url))).href)})
    const hour = () => new Date('2026-12-28T23:30:00Z').getHours(), a = setClock(), x = hour(); rmSync(join(process.env.SERVICE_DATA_DIR, 'channel', 'telegram', 'zone.json')); const b = setClock(); console.log(a.from, x, b.from, hour(), setClock().tz === b.tz)`
  const live = (name, env) => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: base, env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT, SERVICE_DATA_DIR: data(name, '{"tz":"Asia/Tokyo"}'), ...env }, encoding: 'utf8', windowsHide: true })
    assert.equal(r.status, 0, r.stderr)
    return r.stdout.trim()
  }
  assert.equal(live('gone-1', { TZ: 'Asia/Kolkata' }), 'person 8 node 5 true')
  assert.equal(live('gone-2', { TZ: 'Asia/Kolkata', TZ_GIVEN: 'Pacific/Niue' }), 'person 8 node 5 true', 'the zone the node gave, not the machine\'s it names beside')
  const machines = new Date('2026-12-28T23:30:00Z').toLocaleString('en-GB', { timeZone: spawnSync(process.execPath, ['-p', 'Intl.DateTimeFormat().resolvedOptions().timeZone'], { env: { PATH: process.env.PATH, SYSTEMROOT: process.env.SYSTEMROOT }, encoding: 'utf8' }).stdout.trim(), hour: 'numeric', hourCycle: 'h23' })
  assert.equal(live('gone-3', {}), `person 8 machine ${Number(machines)} true`)
})
