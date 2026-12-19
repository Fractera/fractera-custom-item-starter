// Samples of the Mini App's start parameter (core step 974-2; npm run test:projects): a link opens that very matter — a file, a bare id,
// a proposal's start window or the file it bore; a deleted proposal, a foreign or broken parameter → the home. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addThread, ensureTables } from './threads.mjs'
import { proposeMatter } from './choices.mjs'
import { startTarget } from './start.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const draft = (sql) => proposeMatter(sql, { project: 'home/repairs', title: 'Сломалась посудомойка', text: 'Не сливает воду', retold: 'Найду мастера · нужна марка', recommend: 'work' })

test('a file — by f_<id> and by the bare id the core\'s reminder window gives; the language prefix kept', async () => {
  const sql = await fresh()
  const f = await addThread(sql, { project: 'home/repairs', title: 'Заменить главный кран воды', text: 'Кран течёт' })
  assert.equal(await startTarget(sql, `f_${f.id}`, '/ru'), `/ru/tg/projects/home/repairs/${f.id}`)
  assert.equal(await startTarget(sql, f.id, ''), `/tg/projects/home/repairs/${f.id}`)
})

test('a proposal — its start window while it waits; the file it bore once pressed; nothing once deleted', async () => {
  const sql = await fresh()
  const d = await draft(sql)
  assert.equal(await startTarget(sql, `p_${d.id}`, '/en'), `/en/tg/choice/${d.id}`)
  const f = await addThread(sql, { project: 'home/repairs', title: 'Сломалась посудомойка', text: 'Не сливает воду' })
  await sql("UPDATE tg_matter_drafts SET chosen = 'work', file = ? WHERE id = ?", [f.id, d.id])
  assert.equal(await startTarget(sql, `p_${d.id}`, '/en'), `/en/tg/projects/home/repairs/${f.id}`)
  const gone = await draft(sql)
  await sql("UPDATE tg_matter_drafts SET chosen = 'delete' WHERE id = ?", [gone.id])
  assert.equal(await startTarget(sql, `p_${gone.id}`, '/en'), null)
})

test('NEGATIVE: an unknown id, a path, a host, capitals, a foreign prefix, nothing → the home (null), never a throw', async () => {
  const sql = await fresh()
  for (const raw of ['f_mxpdvinxf903a71f', 'p_mxpdvinxf903a71f', '../admin', 'f_../x', 'https://evil.example', 'F_MXPDVINXF903A71F', 'f_short', 'x_mxpdvinxf903a71f', '', null, undefined]) {
    assert.equal(await startTarget(sql, raw, '/ru'), null, String(raw))
  }
  const f = await addThread(sql, { project: 'home/repairs', title: 'Кран', text: 'Течёт' })
  assert.equal(await startTarget(sql, f.id, '//evil.example'), null)
  assert.equal(await startTarget(sql, f.id, '/ru/x'), null)
})
