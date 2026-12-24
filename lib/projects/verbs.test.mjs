// The commands of the dictionary (core step 1011-1): the names of today pass, the names of before do the same work and say the new one.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verbOf } from './verbs.mjs'

const M = 'mxrfznot60536553'
test('the names of today pass with no hint', () => {
  for (const [cmd, plain] of [['event', [M, 'Mercadona']], ['record', [M, 'found', 'Петя чинит ящики']], ['mark', [M, 'done']], ['next', [M, 'позвонить']]])
    assert.deepEqual(verbOf(cmd, plain, plain), { cmd, plain, hint: null })
})
test('an event whose words are one word of a kind is still an event', () => assert.equal(verbOf('event', [M, 'done'], [M, 'done']).cmd, 'event'))
test('before 1011 `event` wrote the history: it is a record now, with a hint', () => {
  const v = verbOf('event', [M, 'found', 'Петя чинит ящики'], [M, 'found', 'Петя чинит ящики'])
  assert.equal(v.cmd, 'record'); assert.equal(v.plain[1], 'found'); assert.match(v.hint, /record/)
})
test('before 1011 `event … --status planned --at` was a planned step: it is an event now, its kind kept', () => {
  for (const flags of [['--status', 'planned'], ['--status', 'active'], ['--at', '2026-12-25 10:00']]) {
    const v = verbOf('event', [M, 'sent', 'письмо', 'Пете'], [M, 'sent', 'письмо', 'Пете', ...flags])
    assert.deepEqual([v.cmd, v.plain, v.kind], ['event', [M, 'письмо Пете'], 'sent']); assert.match(v.hint, /event/)
  }
  assert.equal(verbOf('event', [M, 'done', 'готово'], [M, 'done', 'готово', '--status', 'done']).cmd, 'record')
})
test('`step` moves an event: `mark`', () => assert.equal(verbOf('step', [M, 'done'], [M, 'done']).cmd, 'mark'))
