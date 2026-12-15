// 972-3: the press of a matter's start choice (what the door `tg/api/choice` does after its locks) — a real SQLite in memory, a real
// calendar file in a temporary element folder and a FAKE core that records what reaches its matter door.
//   «В работу» → one POST /api/agents/matter with why `step` and the agent's retelling; the choice and a decided step kept.
//   «Позже»    → the birth's check replaced by a WORK-mode entry at that minute, carrying the same task; nothing reaches the core now.
//   «Обсудить» → nothing starts; the choice kept.
// Negatives: an unknown matter, a second press, a closed matter, a minute behind, a core that refuses — nothing sent, nothing kept.
//   node lib/projects/choice-press.test.mjs
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { entryOf, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { stepTask } from '../matters/dispatch.mjs'
import { defaultAt, planCheck } from './clock.mjs'
import { pressChoice } from './choice-press.mjs'
import { keepChoice, matterChoice } from './choices.mjs'
import { sqlOnFile } from './store.mjs'
import { addThread, ensureTables, getNode, listEvents, setNext, setState } from './threads.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const NOW = new Date(2026, 11, 15, 17, 0)
const ENV = { ARCHITECT_URL: 'http://127.0.0.1:24680', SETTINGS_SECRET: 'node-key' }

/** A new matter as its birth leaves it: the file, its check tomorrow at 10:00 on the calendar, the agent's retelling waiting. */
async function world({ core = { ok: true, started: true }, status = 200 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'choice-press-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  await ensureChatTables(sql)
  const { id } = await addThread(sql, { project: 'home/byt', title: 'Ремонт дверцы шкафа', text: 'дверца висит' })
  const plan = readSchedule(dir)
  const r = planCheck(plan, await getNode(sql, id), { at: defaultAt(NOW), check: 0 }, { events: ['node-notice', 'agent-task'], now: NOW })
  saveSchedule(dir, plan)
  await setNext(sql, id, { step: null, entry: r.entry.id })
  await keepChoice(sql, { node: id, retold: 'Подберу петли и ремкомплект · нужно фото петли', recommend: 'work' })
  const calls = []
  const fetchImpl = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body), key: init.headers['x-node-key'] }); return new Response(JSON.stringify(core), { status }) }
  const press = (pick, extra = {}) => pressChoice({ sql, chatSql: sql, dir }, { file: id, pick, lang: 'ru', tg: '42', ...extra }, { env: ENV, fetchImpl, now: NOW })
  return { dir, sql, id, birth: r.entry.id, calls, press }
}

test('«В работу»: one POST to the core\'s matter door with why step and the retelling; the choice and a decided step kept', async () => {
  const w = await world()
  const r = await w.press('work')
  assert.deepEqual(r, { status: 200, body: { ok: true, started: true } })
  assert.equal(w.calls.length, 1)
  assert.equal(w.calls[0].url, 'http://127.0.0.1:24680/api/agents/matter')
  assert.equal(w.calls[0].key, 'node-key')
  assert.equal(w.calls[0].body.why, 'step')
  assert.equal(w.calls[0].body.chat, w.id)
  assert.match(w.calls[0].body.text, /Подберу петли и ремкомплект · нужно фото петли/)
  assert.match(w.calls[0].body.text, /--chat 42 --open /, 'the answer goes to the one who pressed')
  assert.match(w.calls[0].body.session, /^[0-9a-f-]{36}$/, 'the matter\'s own conversation')
  assert.equal((await matterChoice(w.sql, w.id)).chosen, 'work')
  assert.deepEqual((await listEvents(w.sql, w.id)).filter((e) => e.kind === 'decided').map((e) => e.text), ['Выбрано: в работу'])
  assert.ok(entryOf(readSchedule(w.dir), w.birth), 'the birth\'s check stays — the safety line of 914')
})

test('«В работу» with the executor busy → queued; a core that refuses → 502, nothing kept', async () => {
  const q = await world({ core: { ok: true, queued: 2 } })
  assert.deepEqual((await q.press('work')).body, { ok: true, queued: 2 })
  const no = await world({ core: { ok: false, reason: 'the element is off' }, status: 409 })
  const r = await no.press('work')
  assert.equal(r.status, 502)
  assert.match(r.body.error, /the element is off/)
  assert.equal((await matterChoice(no.sql, no.id)).chosen, null, 'negative: the choice is still theirs')
  assert.equal((await listEvents(no.sql, no.id)).filter((e) => e.kind === 'decided').length, 0)
})

test('«Позже · через час»: the birth\'s check replaced by a WORK entry an hour ahead with the task; nothing reaches the core now', async () => {
  const w = await world()
  const hour = Math.floor(NOW.getTime() / 1000) + 3600
  const r = await w.press('later', { when: hour })
  assert.deepEqual(r, { status: 200, body: { ok: true, at: '2026-12-15 18:00' } })
  assert.equal(w.calls.length, 0, 'the executor wakes at that minute, not now')
  const plan = readSchedule(w.dir)
  assert.equal(entryOf(plan, w.birth), null, 'the birth\'s check is gone')
  const file = await getNode(w.sql, w.id)
  const e = entryOf(plan, file.next_entry)
  assert.deepEqual([e.event, e.start, e.time, e.repeat, e.thread], ['agent-task', '2026-12-15', '18:00', 'once', w.id])
  assert.equal(e.message, stepTask({ chat: w.id, retold: 'Подберу петли и ремкомплект · нужно фото петли', tg: '42' }))
  assert.equal(file.next_step, 'Начать работу по делу')
  assert.equal((await matterChoice(w.sql, w.id)).chosen, 'later')
  assert.deepEqual((await listEvents(w.sql, w.id)).filter((x) => x.kind === 'decided').map((x) => x.text), ['Выбрано: позже — 2026-12-15 18:00'])
})

test('«Обсудить»: nothing starts, the choice kept', async () => {
  const w = await world()
  const r = await w.press('talk')
  assert.deepEqual(r, { status: 200, body: { ok: true, talk: true, project: 'home/byt' } })
  assert.equal(w.calls.length, 0)
  assert.equal((await matterChoice(w.sql, w.id)).chosen, 'talk')
})

test('negatives: an unknown matter, a second press, a closed matter, a minute behind, a bad choice — nothing sent, nothing kept', async () => {
  const w = await world()
  assert.deepEqual(await pressChoice({ sql: w.sql, chatSql: w.sql, dir: w.dir }, { file: 'zz404nothing', pick: 'work', lang: 'ru' }, { env: ENV, fetchImpl: async () => { throw new Error('sent') }, now: NOW }),
    { status: 404, body: { ok: false, error: 'no-file' } })
  assert.equal((await w.press('soon')).status, 400)
  const past = await w.press('later', { when: Math.floor(NOW.getTime() / 1000) - 60 })
  assert.deepEqual(past, { status: 409, body: { ok: false, error: 'past' } })
  assert.equal((await matterChoice(w.sql, w.id)).chosen, null, 'a minute behind keeps nothing')
  assert.equal((await w.press('later', { when: 'tomorrow' })).status, 400)
  await w.press('talk')
  assert.deepEqual(await w.press('work'), { status: 409, body: { ok: false, error: 'chosen', chosen: 'talk' } })
  assert.equal(w.calls.length, 0, 'the second press reached no core')
  const c = await world()
  await setState(c.sql, c.id, 'cancelled')
  assert.deepEqual(await c.press('work'), { status: 409, body: { ok: false, error: 'closed' } })
  assert.equal(c.calls.length, 0)
})
