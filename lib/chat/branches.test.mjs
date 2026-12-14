// Branches in the chat (node step 968-D1; Roma 1121, 1149, 1151; npm run test:chat): a real SQLite in memory through a script's executor.
// T-D1a a matter with Вася and Петя, two variants under Вася: the trunk, one branch, a whole subtree, the tiles with each subtree's last
// moment — and the refusals (a state for an unknown branch, a parent from another chat, a branch without a title, a data part nobody
// declared) leave no row. T-D1b a close and a reopen are messages of the branch; the index rebuilt from the parts alone is the same, and
// an index row set wrong by hand comes back right — the index has no truth of its own. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { branchesOf, ensureChatTables, getBranch, loadChat, reindexChat, saveMessage } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureChatTables(sql); return sql }
const count = async (sql, table, where = '1', params = []) => (await sql(`SELECT COUNT(*) AS n FROM ${table} WHERE ${where}`, params))[0].n
const T = 1765700000000
let n = 0
const msg = (text, { at, branch = null, author = 'agent', role = 'assistant', data = [] } = {}) => ({
  id: `m${String(++n).padStart(4, '0')}`, role, parts: [...(text ? [{ type: 'text', text }] : []), ...data],
  metadata: { at: T + (at ?? n) * 60_000, via: author.startsWith('party:') ? 'relay' : author.startsWith('person:') ? 'miniapp' : 'telegram', author, ...(branch ? { branch } : {}) },
})
const open = (id, title, parent = null, parties = []) => ({ type: 'data-branch', data: { id, title, parties, parent } })
const state = (branch, s, reason = null) => ({ type: 'data-branch-state', data: { branch, state: s, reason } })

async function matter() {
  const sql = await fresh()
  const M = 'k9matter'
  await saveMessage(sql, M, msg('Ящик у шкафа выпал. Найди мастера.', { author: 'person:42', role: 'user', at: 1 }))
  await saveMessage(sql, M, msg('Нашёл двоих: Вася и Петя.', { at: 2, data: [open('bvasya', 'Вася · мастер', null, ['Вася']), open('bpetya', 'Петя · мастер', null, ['Петя'])] }))
  await saveMessage(sql, M, msg('Могу завтра за 30 $ или через месяц за 5 $.', { author: 'party:Вася', role: 'user', branch: 'bvasya', at: 3 }))
  await saveMessage(sql, M, msg('Только в четверг. Смета 35 €.', { author: 'party:Петя', role: 'user', branch: 'bpetya', at: 4 }))
  await saveMessage(sql, M, msg('Уточняю оба варианта.', { branch: 'bvasya', at: 5, data: [open('bv30', 'Завтра · 30 $', 'bvasya'), open('bv5', 'Через месяц · 5 $', 'bvasya')] }))
  await saveMessage(sql, M, msg('Завтра — точно 30 $.', { author: 'party:Вася', role: 'user', branch: 'bv30', at: 6 }))
  await saveMessage(sql, M, msg('Через месяц, день назову позже.\nСпасибо', { author: 'party:Вася', role: 'user', branch: 'bv5', at: 9 }))
  return { sql, M }
}

test('T-D1a: the trunk, one branch, a subtree and the tiles; refusals leave no row', async () => {
  const { sql, M } = await matter()
  const all = await loadChat(sql, M, { limit: 50 })
  assert.equal(all.messages.length, 7)
  assert.deepEqual(all.messages.map((m) => m.metadata.at), [...all.messages.map((m) => m.metadata.at)].sort((a, b) => a - b))
  const trunk = await loadChat(sql, M, { branch: null, limit: 50 })
  assert.equal(trunk.messages.length, 2)
  const own = await loadChat(sql, M, { branch: 'bvasya', limit: 50 })
  assert.deepEqual(own.messages.map((m) => m.parts[0].text), ['Могу завтра за 30 $ или через месяц за 5 $.', 'Уточняю оба варианта.'])
  const tree = await loadChat(sql, M, { branch: 'bvasya', subtree: true, limit: 50 })
  assert.equal(tree.messages.length, 4)
  assert.ok(tree.messages.every((m) => ['bvasya', 'bv30', 'bv5'].includes(m.metadata.branch)), 'none of Петя in Вася\'s subtree')
  const tiles = await branchesOf(sql, M)
  assert.deepEqual(tiles.map((t) => [t.id, t.state, t.lastAt - T, t.lastLine, t.branches]), [
    ['bvasya', 'open', 9 * 60_000, 'Через месяц, день назову позже.', 2],
    ['bpetya', 'open', 4 * 60_000, 'Только в четверг. Смета 35 €.', 0],
  ])
  assert.deepEqual((await branchesOf(sql, M, 'bvasya')).map((t) => t.title), ['Через месяц · 5 $', 'Завтра · 30 $'], 'the freshest first')

  const before = [await count(sql, 'chat_messages'), await count(sql, 'chat_branches')]
  const other = 'k9other'
  await saveMessage(sql, other, msg('другое дело', { at: 20, data: [open('bkolya', 'Коля', null)] }))
  const refused = [
    ['a state for an unknown branch', M, msg('закрыть', { at: 21, data: [state('bnobody', 'closed', 'нет')] })],
    ['a parent from another chat', M, msg('ветка', { at: 22, data: [open('bx', 'X', 'bkolya')] })],
    ['a branch without a title', M, msg('ветка', { at: 23, data: [open('by', '  ', null)] })],
    ['a state outside the list', M, msg('ветка', { at: 24, data: [state('bvasya', 'paused', null)] })],
    ['a data part nobody declared', M, msg('шаг', { at: 25, data: [{ type: 'data-mystery', data: { x: 1 } }] })],
    ['an id of another chat\'s branch', M, msg('ветка', { at: 26, data: [open('bkolya', 'Коля снова', null)] })],
  ]
  for (const [why, chat, m] of refused) await assert.rejects(saveMessage(sql, chat, m), undefined, why)
  assert.deepEqual([await count(sql, 'chat_messages'), await count(sql, 'chat_branches')], [before[0] + 1, before[1] + 1], 'only the other matter\'s message and branch')
})

test('T-D1b: close and reopen are messages of the branch; the index rebuilt from parts is the same, a wrong row comes back right', async () => {
  const { sql, M } = await matter()
  await saveMessage(sql, M, msg('Долго и дороговато. С Петей больше не общаемся.', { author: 'person:42', role: 'user', branch: 'bpetya', at: 10 }))
  await saveMessage(sql, M, msg('Закрыл ветку Пети: не договорились.', { branch: 'bpetya', at: 11, data: [state('bpetya', 'closed', 'не договорились')] }))
  let p = await getBranch(sql, 'bpetya')
  assert.deepEqual([p.state, p.stateAt - T, p.reason], ['closed', 11 * 60_000, 'не договорились'])
  await saveMessage(sql, M, msg(null, { author: 'person:42', role: 'user', branch: 'bv30', at: 12, data: [state('bv30', 'closed', 'дорого')] }))
  await saveMessage(sql, M, msg(null, { author: 'person:42', role: 'user', branch: 'bv30', at: 13, data: [state('bv30', 'open', null)] }))
  const v30 = await getBranch(sql, 'bv30')
  assert.deepEqual([v30.state, v30.reason], ['open', null])
  assert.equal((await loadChat(sql, M, { branch: 'bv30', limit: 50 })).messages.length, 3, 'its talk and both decisions kept')

  const snapshot = async () => sql('SELECT * FROM chat_branches ORDER BY id')
  const was = await snapshot()
  await sql('DELETE FROM chat_branches', [])
  assert.equal(await count(sql, 'chat_branches'), 0)
  await reindexChat(sql, M)
  assert.deepEqual(await snapshot(), was, 'rebuilt from the parts alone')

  await sql("UPDATE chat_branches SET state = 'open', reason = NULL WHERE id = 'bpetya'", [])
  assert.equal((await getBranch(sql, 'bpetya')).state, 'open')
  await reindexChat(sql, M)
  p = await getBranch(sql, 'bpetya')
  assert.deepEqual([p.state, p.reason], ['closed', 'не договорились'], 'the index has no truth of its own')
})
