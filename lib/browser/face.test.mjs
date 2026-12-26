import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

// the pure part is TypeScript: compiled here in memory, so the test reads the very file the screens read
const js = ts.transpileModule(readFileSync(new URL('./face.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { plateOf, reasonOf, worksSinceToday } = await import(`data:text/javascript,${encodeURIComponent(js)}`)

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

test('turned on today: the home keeps one thin line till the end of that day; yesterday, off, not ready or a silent «since» — nothing', () => {
  const now = new Date(2026, 11, 26, 14, 0), at = (h, day = 26) => new Date(2026, 11, day, h, 52, 20).getTime() / 1000, on = { here: true, allowed: true, ready: 'yes' }
  assert.equal(worksSinceToday({ ...on, since: at(8) }, now), at(8) * 1000); assert.equal(plateOf({ ...on, since: at(8) }), null, 'the orange plate is gone all the same')
  for (const s of [{ ...on, since: at(23, 25) }, { ...on, since: null }, { ...on, allowed: false, since: at(8) }, { ...on, ready: 'no', since: at(8) }, { ...on, here: false, since: at(8) }, null]) assert.equal(worksSinceToday(s, now), null)
})
