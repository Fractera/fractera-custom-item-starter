// The raises' journal (core step 993-10-6; npm run test:chat): the person's own model above the one that answered last is a raise and
// leaves one line; the same model or a lower one leaves nothing. A real SQLite in memory; no network, no model.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { saveMessage } from '../chat/store.mjs'
import { keepRaise, lastRunModel, raiseOf } from './raises.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')

test('a raise is a model above the last answer\'s; the same or lower is none', () => {
  assert.deepEqual(raiseOf({ from: 'haiku', to: 'sonnet', effort: 'medium' }), { from: 'haiku', to: 'sonnet', effort: 'medium' })
  assert.deepEqual(raiseOf({ from: 'claude-haiku-5-5', to: 'opus' }), { from: 'claude-haiku-5-5', to: 'opus' })
  assert.equal(raiseOf({ from: 'sonnet', to: 'sonnet' }), null, 'negative: the same model')
  assert.equal(raiseOf({ from: 'opus', to: 'haiku' }), null, 'negative: a lower model')
  assert.equal(raiseOf({ from: null, to: 'opus' }), null, 'negative: nothing answered yet')
})

test('the last answer\'s model is read from the matter\'s talk', async () => {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureChatTables(sql)
  assert.equal(await lastRunModel(sql, 'mxpdvinxf903a71f'), null, 'negative: no answer — no model')
  await saveMessage(sql, 'mxpdvinxf903a71f', { role: 'assistant', parts: [{ type: 'text', text: 'Шуруповёрт — правильное решение' }], metadata: { via: 'telegram', author: 'agent', at: 1000, model: 'haiku', effort: 'medium' } })
  await saveMessage(sql, 'mxpdvinxf903a71f', { role: 'user', parts: [{ type: 'text', text: 'ответь ещё раз' }], metadata: { via: 'node', author: 'person:1', at: 2000, model: 'sonnet' } })
  assert.equal(await lastRunModel(sql, 'mxpdvinxf903a71f'), 'haiku', 'the person\'s own row is never the answer\'s model')
})

test('a raise leaves one line, never the words', () => {
  const dir = mkdtempSync(join(tmpdir(), 'raises-'))
  assert.equal(keepRaise(dir, 'mxpdvinxf903a71f', raiseOf({ from: 'haiku', to: 'sonnet', effort: 'medium' }), 5000), true)
  const lines = readFileSync(join(dir, 'matters', 'raises.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  assert.deepEqual(lines, [{ at: 5000, chat: 'mxpdvinxf903a71f', from: 'haiku', to: 'sonnet', effort: 'medium' }])
  assert.equal(keepRaise(dir, 'x', null), false, 'negative: no raise — no line')
  assert.equal(keepRaise('', 'x', { from: 'haiku', to: 'opus' }), false, 'negative: no data folder — nothing, no failure')
  assert.ok(existsSync(join(dir, 'matters', 'raises.jsonl')))
})
