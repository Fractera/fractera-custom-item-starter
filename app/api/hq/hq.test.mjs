// Samples of the door hq (core step 974-3; `npm run test:hq`): the core probes these Projects and their map, finds a matter by words,
// proposes one into an existing place; a neighbour, a missing place or a broken body is refused. A real SQLite in memory; the graph
// does not answer here, so find goes by words. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { handle } from './hq.mjs'
import { addThread, ensureTables } from '../../../lib/projects/threads.mjs'
import { draftOf } from '../../../lib/projects/choices.mjs'
import { sqlOnFile } from '../../../lib/projects/store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const NODE = { kind: 'node' }
const MAP = { home: [['upkeep', 'Быт и обслуживание'], ['renovation', 'Ремонт и интерьер']], family: [['school', 'Школа']] }
const deps = async () => {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  return { sql, ask: async () => { throw new Error('no graph in samples') }, map: () => MAP }
}

test('probe: these Projects answer with their map of places', async () => {
  const d = await deps()
  assert.deepEqual(await handle({ do: 'probe' }, NODE, d), { status: 200, body: { ok: true, projects: true, map: MAP } })
})

test('propose: a proposal in an existing place — it waits for the person\'s press, nothing is born', async () => {
  const d = await deps()
  const r = await handle({ do: 'propose', project: 'home/upkeep', title: 'Сломалась посудомойка', text: 'Не сливает воду', choice: 'Найду мастера · нужна марка машины', recommend: 'work' }, NODE, d)
  assert.equal(r.status, 200)
  const draft = await draftOf(d.sql, r.body.id)
  assert.equal(draft.title, 'Сломалась посудомойка')
  assert.equal(draft.project, 'home/upkeep')
  assert.equal(draft.chosen ?? null, null)
  assert.equal((await d.sql("SELECT COUNT(*) AS n FROM tg_nodes WHERE kind = 'file'"))[0].n, 0, 'no file before the press')
})

test('find: by words when the graph is silent — the matter with its place and state', async () => {
  const d = await deps()
  const f = await addThread(d.sql, { project: 'home/upkeep', title: 'Заменить главный кран воды', text: 'Кран холодной воды течёт' })
  const r = await handle({ do: 'find', words: 'кран воды' }, NODE, d)
  assert.equal(r.status, 200)
  assert.deepEqual(r.body.files[0], { id: f.id, title: 'Заменить главный кран воды', project: 'home/upkeep', state: 'open' })
  assert.equal(r.body.by, 'words')
})

test('NEGATIVE: a neighbour, a missing place, an empty proposal, no words, an unknown act → refused, nothing written', async () => {
  const d = await deps()
  const ok = { do: 'propose', project: 'home/upkeep', title: 'Т', text: 'Т', choice: 'Т', recommend: 'work' }
  assert.equal((await handle({ do: 'probe' }, { kind: 'element', id: 'shop' }, d)).status, 403)
  assert.equal((await handle({ ...ok, project: 'home/garage' }, NODE, d)).status, 422)
  assert.equal((await handle({ ...ok, project: '../x' }, NODE, d)).status, 422)
  assert.equal((await handle({ ...ok, title: '' }, NODE, d)).status, 422)
  assert.equal((await handle({ ...ok, recommend: 'now' }, NODE, d)).status, 422)
  assert.equal((await handle({ do: 'find', words: '  ' }, NODE, d)).status, 400)
  assert.equal((await handle({ do: 'delete' }, NODE, d)).status, 400)
  assert.equal((await handle(null, NODE, d)).status, 400)
  assert.equal((await d.sql('SELECT COUNT(*) AS n FROM tg_matter_drafts'))[0].n, 0)
})

process.on('exit', (code) => console.log(code ? '===TEST_HQ_FAILED===' : '===TEST_HQ_OK==='))
