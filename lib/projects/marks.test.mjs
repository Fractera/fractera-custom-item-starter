// Samples of the status marks of Projects (node step 916): overdue · active · done over files and the calendar, summed up the tree.
// A negative control in every case: the same file a minute earlier, switched off, repeating, or with its step done is not overdue.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileMarks, sumMarks } from './marks.mjs'

const now = new Date(2026, 11, 6, 12, 0)
const once = (id, start, time, extra = {}) => ({ id, name: id, repeat: 'once', start, time, enabled: true, ...extra })
const plan = {
  schedules: [
    once('e-late', '2026-12-06', '10:00'),
    once('e-soon', '2026-12-07', '10:00'),
    once('e-off', '2026-12-05', '10:00', { enabled: false }),
    { id: 'e-daily', name: 'd', repeat: 'daily', start: '2026-12-01', time: '09:00', enabled: true },
    once('e-step', '2026-12-06', '11:59'),
    once('e-step-later', '2026-12-06', '12:01'),
  ],
}

test('a file whose next step passed is overdue; ahead, off or repeating it is active', () => {
  const files = [
    { id: 'late', state: 'open', next_entry: 'e-late' },
    { id: 'soon', state: 'open', next_entry: 'e-soon' },
    { id: 'off', state: 'waiting', next_entry: 'e-off' },
    { id: 'daily', state: 'open', next_entry: 'e-daily' },
    { id: 'quiet', state: 'open', next_entry: null },
    { id: 'gone', state: 'open', next_entry: 'no-such-entry' },
  ]
  const m = fileMarks(files, [], plan, now)
  assert.equal(m.get('late'), 'overdue')
  for (const id of ['soon', 'off', 'daily', 'quiet', 'gone']) assert.equal(m.get(id), 'active', id)
})

test('a planned step behind makes its file overdue; a minute before it is not', () => {
  const files = [{ id: 'a', state: 'open', next_entry: 'e-soon' }, { id: 'b', state: 'open', next_entry: 'e-soon' }]
  const planned = [{ thread: 'a', id: 's1', entry: 'e-step', status: 'planned' }, { thread: 'b', id: 's2', entry: 'e-step-later', status: 'planned' }]
  const m = fileMarks(files, planned, plan, now)
  assert.equal(m.get('a'), 'overdue')
  assert.equal(m.get('b'), 'active')
  assert.equal(fileMarks(files, planned, plan, new Date(2026, 11, 6, 11, 58)).get('a'), 'active')
})

test('a finished file is done, a cancelled one counts nowhere — even with an entry behind', () => {
  const m = fileMarks([{ id: 'd', state: 'done', next_entry: 'e-late' }, { id: 'c', state: 'cancelled', next_entry: 'e-late' }], [], plan, now)
  assert.equal(m.get('d'), 'done')
  assert.equal(m.get('c'), null)
})

test('marks are summed over the files below; nothing below is all zeros; no calendar at all — open files are active', () => {
  const m = new Map([['1', 'overdue'], ['2', 'active'], ['3', 'active'], ['4', 'done'], ['5', null]])
  assert.deepEqual(sumMarks(m, ['1', '2', '3', '4', '5']), { overdue: 1, active: 2, done: 1 })
  assert.deepEqual(sumMarks(m, []), { overdue: 0, active: 0, done: 0 })
  assert.equal(fileMarks([{ id: 'x', state: 'open', next_entry: 'e-late' }], [], null, now).get('x'), 'active')
})

test('reminded and nothing came since is overdue; an answer after the reminder is not', () => {
  const files = [{ id: 'r', state: 'open', next_entry: 'e-soon' }, { id: 'a', state: 'open', next_entry: 'e-soon' }, { id: 'w', state: 'waiting', next_entry: 'e-soon' }]
  const kinds = new Map([['r', 'reminder'], ['a', 'said'], ['w', 'reminder']])
  const m = fileMarks(files, [], plan, now, kinds)
  assert.equal(m.get('r'), 'overdue')
  assert.equal(m.get('a'), 'active')
  assert.equal(m.get('w'), 'overdue')
  assert.equal(fileMarks([{ id: 'd', state: 'done', next_entry: null }], [], plan, now, new Map([['d', 'reminder']])).get('d'), 'done')
})
