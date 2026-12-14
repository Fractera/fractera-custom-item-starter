// T-A2d (node step 968-A2; `npm run bench:chat`, by hand — a measurement, never a guard of the build): a page of a chat that holds
// 100 000 messages beside a neighbour of 100 000 (every third message shares its `at` with two others), through the same executor a
// script uses, on a database FILE; then 8 writers × 100 messages at once into one chat — 800 rows, each writer's order kept.
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureChatTables, loadChat, newMessageId, saveMessage } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dir = mkdtempSync(join(tmpdir(), 'chat-bench-'))
const db = new Database(join(dir, 'app.db'))
db.pragma('journal_mode = WAL')
const sql = sqlOnFile(db)
const problems = []
try {
  await ensureChatTables(sql)
  const base = 1765700000000
  const ins = db.prepare('INSERT INTO chat_messages (id, chat_id, role, at, via, author, parts, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
  const fill = db.transaction((chat, n) => {
    for (let i = 0; i < n; i++) {
      const text = `сообщение ${i}`
      ins.run(newMessageId(), chat, i % 2 ? 'assistant' : 'user', base + Math.floor(i / 3) * 1000, 'telegram', 'person:42', JSON.stringify([{ type: 'text', text }]), text)
    }
  })
  let t = performance.now()
  fill('k9big', 100_000)
  fill('k9other', 100_000)
  console.log(`filled 200 000 messages in ${Math.round(performance.now() - t)} ms`)
  const ids = db.prepare('SELECT id FROM chat_messages WHERE chat_id = ? ORDER BY at, id').all('k9big').map((r) => r.id)
  const time = async (name, fn) => {
    const ms = []
    for (let i = 0; i < 200; i++) { const s = performance.now(); await fn(); ms.push(performance.now() - s) }
    ms.sort((a, b) => a - b)
    const row = { name, p50: +ms[100].toFixed(3), p95: +ms[190].toFixed(3), max: +ms[199].toFixed(3) }
    if (row.p95 >= 20) problems.push(`${name}: p95 ${row.p95} ms ≥ 20 ms`)
    return row
  }
  console.table([
    await time('latest 10', () => loadChat(sql, 'k9big')),
    await time('before the middle', () => loadChat(sql, 'k9big', { before: ids[50_000] })),
    await time('after the middle', () => loadChat(sql, 'k9big', { after: ids[50_000] })),
    await time('around the middle', () => loadChat(sql, 'k9big', { around: ids[50_000] })),
    await time('before the 10th', () => loadChat(sql, 'k9big', { before: ids[10] })),
    await time('latest 10 of the trunk', () => loadChat(sql, 'k9big', { branch: null })),
  ])
  const plan = db.prepare('EXPLAIN QUERY PLAN SELECT * FROM chat_messages WHERE chat_id = ? AND (at, id) < (?, ?) ORDER BY at DESC, id DESC LIMIT ?')
    .all('k9big', base, 'm', 11).map((r) => r.detail).join(' | ')
  console.log(`the before-page's plan: ${plan}`)
  if (!/chat_messages_page/.test(plan) || /TEMP B-TREE/.test(plan)) problems.push(`the page does not walk the (chat_id, at, id) index: ${plan}`)

  t = performance.now()
  const written = await Promise.all(Array.from({ length: 8 }, async (_, w) => {
    const mine = []
    for (let k = 0; k < 100; k++) {
      mine.push((await saveMessage(sql, 'k9race', { role: 'user', parts: [{ type: 'text', text: `w${w}#${k}` }], metadata: { via: 'miniapp', author: `person:${w}` } })).id)
    }
    return mine
  }))
  const took = performance.now() - t
  const all = []
  let page = await loadChat(sql, 'k9race', { limit: 200 })
  all.unshift(...page.messages)
  while (page.before) { page = await loadChat(sql, 'k9race', { before: all[0].id, limit: 200 }); all.unshift(...page.messages) }
  const order = all.map((m) => m.id)
  const kept = written.every((mine) => { const pos = mine.map((id) => order.indexOf(id)); return pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1])) })
  console.log(`8 writers × 100: ${all.length} rows, ${new Set(order).size} distinct, each writer's order ${kept ? 'kept' : 'BROKEN'}; ${Math.round(took)} ms, ${(took / 800).toFixed(2)} ms a message`)
  if (all.length !== 800 || new Set(order).size !== 800 || !kept) problems.push('the 8 writers did not give 800 rows in each writer\'s order')
} finally {
  db.close()
  rmSync(dir, { recursive: true, force: true })
}
if (problems.length) { for (const p of problems) console.error(`  ✗ ${p}`); console.error('===CHAT_BENCH_FAILED==='); process.exit(1) }
console.log('===CHAT_BENCH_OK=== every page under 20 ms at 100 000 messages; 800 rows from 8 writers, order kept')
