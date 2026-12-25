import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

// the pure part is TypeScript: compiled here in memory, so the test reads the very file the screens read
const js = ts.transpileModule(readFileSync(new URL('./face.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { plateOf, reasonOf } = await import(`data:text/javascript,${encodeURIComponent(js)}`)

test('the plate: off — 26, broken only while matters wait — 25, all is well or no such element — nothing', () => {
  assert.equal(plateOf({ here: true, allowed: false, ready: 'checking' }), 'off')
  assert.equal(plateOf({ here: true, allowed: true, ready: 'no', reason: 'chrome_closed', jobsWaiting: 2 }), 'broken')
  assert.equal(plateOf({ here: true, allowed: true, ready: 'no', reason: 'chrome_closed', jobsWaiting: 0 }), null, 'nobody waits: the home is not disturbed')
  assert.equal(plateOf({ here: true, allowed: true, ready: 'yes' }), null)
  assert.equal(plateOf({ here: false }), null); assert.equal(plateOf(null), null)
})

test('the reason: what is missing comes before the switch, a strange word is never shown, none while it works or is being checked', () => {
  assert.equal(reasonOf({ here: true, allowed: false, ready: 'no', reason: 'away' }), 'away')
  assert.equal(reasonOf({ here: true, allowed: false, ready: 'checking' }), 'forbidden'); assert.equal(reasonOf({ here: true, allowed: false, ready: 'yes' }), 'forbidden')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'no', reason: 'not_seen' }), 'not_seen')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'no', reason: 'something new' }), 'chrome_closed')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'yes' }), null); assert.equal(reasonOf({ here: true, allowed: true, ready: 'checking' }), null)
})
