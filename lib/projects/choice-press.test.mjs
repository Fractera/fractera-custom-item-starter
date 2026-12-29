// 972: the press in the start window (what the door `tg/api/choice` does after its locks) — a real SQLite in memory, a real calendar file
// in a temporary element folder and a FAKE core that records what reaches its matter door.
//   «В работу» → the file is BORN (its check tomorrow at 10:00), one POST /api/agents/matter with why `step` and the retelling.
//   «Позже»    → born, its start a WORK entry at that minute carrying the task; the birth's check gone; nothing reaches the core now.
//   «Обсудить» → born, «Хочу сначала обсудить…» kept as the person's words in its talk, one POST with why `words` and that message.
//   «Удалить»  → nothing born; the decision kept in the element's talk `general`.
// Negatives: an unknown proposal, a second press, a minute behind (no file left behind), a bad press, a core that refuses (the file born
// ONCE, the press stays open; pressed again — the same file).
//   node lib/projects/choice-press.test.mjs
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { entryOf, readSchedule, saveSchedule } from '../cron/pen.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { stepTask } from '../matters/dispatch.mjs'
import { pressChoice } from './choice-press.mjs'
import { choiceOf, proposeMatter } from './choices.mjs'
import { sqlOnFile } from './store.mjs'
import { ensureTables, getNode, listEvents } from './threads.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const NOW = new Date(2026, 11, 15, 17, 0)
const ENV = { ARCHITECT_URL: 'http://127.0.0.1:24680', SETTINGS_SECRET: 'node-key' }
const RETOLD = 'Набросаю текст и макет · нужен тираж'

/** A proposal as the agent's answer leaves it: a draft, nothing in Projects, an empty calendar. */
async function world({ core = { ok: true, started: true }, status = 200 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'choice-press-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  await ensureChatTables(sql)
  const { id } = await proposeMatter(sql, { project: 'marketing/print', title: 'Буклеты в типографии', text: 'Заехать в типографию заказать буклеты', retold: RETOLD, recommend: 'work' })
  const calls = []
  let answer = { core, status }
  const fetchImpl = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body), key: init.headers['x-node-key'] }); return new Response(JSON.stringify(answer.core), { status: answer.status }) }
  const press = (pick, extra = {}) => pressChoice({ sql, chatSql: sql, dir }, { id, pick, lang: 'ru', tg: '42', person: 'telegram-42', ...extra }, { env: ENV, fetchImpl, now: NOW })
  const files = async () => (await sql("SELECT id FROM tg_nodes WHERE kind = 'file'", [])).map((r) => r.id)
  return { dir, sql, id, calls, press, files, setCore: (c, s = 200) => { answer = { core: c, status: s } } }
}

test('«В работу»: the file is born with its 10:00 check; one POST to the matter door with why step; the press and a decided step kept', async () => {
  const w = await world()
  const r = await w.press('work')
  const [file] = await w.files()
  assert.deepEqual(r, { status: 200, body: { ok: true, started: true, file, project: 'marketing/print' } })
  const node = await getNode(w.sql, file)
  assert.deepEqual([node.title, node.project, node.state], ['Буклеты в типографии', 'marketing/print', 'open'])
  const check = entryOf(readSchedule(w.dir), node.next_entry)
  assert.deepEqual([check.event, check.time], ['node-notice', '10:00'], 'born with its first check (914)')
  assert.equal(w.calls.length, 1)
  assert.equal(w.calls[0].url, 'http://127.0.0.1:24680/api/agents/matter')
  assert.equal(w.calls[0].key, 'node-key')
  assert.deepEqual([w.calls[0].body.why, w.calls[0].body.chat], ['step', file])
  assert.match(w.calls[0].body.text, /Набросаю текст и макет · нужен тираж/)
  assert.match(w.calls[0].body.text, new RegExp(`--chat 42 --open ${file}`), 'the answer goes to the one who pressed')
  assert.deepEqual(await choiceOf(w.sql, w.id).then((c) => [c.chosen, c.file]), ['work', file])
  const events = await listEvents(w.sql, file)
  assert.ok(events.some((e) => e.kind === 'said' && /Заехать в типографию/.test(e.text)), 'the file opens with how it started')
  assert.deepEqual(events.filter((e) => e.kind === 'decided').map((e) => e.text), ['Выбрано: в работу'])
})

test('«В работу» with a core that refuses → 502, the file born ONCE, the press open; pressed again → the same file, started', async () => {
  const w = await world({ core: { ok: false, reason: 'the element is off' }, status: 409 })
  const r = await w.press('work')
  assert.equal(r.status, 502)
  assert.match(r.body.error, /the element is off/)
  const born = await w.files()
  assert.equal(born.length, 1)
  assert.deepEqual(await choiceOf(w.sql, w.id).then((c) => [c.chosen, c.file]), [null, born[0]], 'negative: the press is still theirs')
  w.setCore({ ok: true, queued: 2 })
  const again = await w.press('work')
  assert.deepEqual(again.body, { ok: true, queued: 2, file: born[0], project: 'marketing/print' })
  assert.deepEqual(await w.files(), born, 'no second file')
})

test('«Позже · через час»: born; the birth\'s check replaced by a WORK entry an hour ahead with the task; nothing reaches the core now', async () => {
  const w = await world()
  const r = await w.press('later', { when: Math.floor(NOW.getTime() / 1000) + 3600 })
  const [file] = await w.files()
  assert.deepEqual(r.body, { ok: true, at: '2026-12-15 18:00', file, project: 'marketing/print' })
  assert.equal(w.calls.length, 0, 'the executor wakes at that minute, not now')
  const plan = readSchedule(w.dir)
  assert.equal(plan.schedules.length, 1, 'the birth\'s check gave way')
  const node = await getNode(w.sql, file)
  const e = entryOf(plan, node.next_entry)
  assert.deepEqual([e.event, e.start, e.time, e.repeat, e.thread], ['agent-task', '2026-12-15', '18:00', 'once', file])
  assert.equal(e.message, stepTask({ chat: file, retold: RETOLD, tg: '42' }))
  assert.equal(node.next_step, 'Начать работу по делу')
  assert.equal((await choiceOf(w.sql, w.id)).chosen, 'later')
  assert.deepEqual((await listEvents(w.sql, file)).filter((x) => x.kind === 'decided').map((x) => x.text), ['Выбрано: позже — 2026-12-15 18:00'])
})

test('«Обсудить»: born; the ready words kept as the person\'s in its talk; the executor wakes on THAT message (why words)', async () => {
  const w = await world()
  const r = await w.press('talk')
  const [file] = await w.files()
  assert.deepEqual(r.body, { ok: true, talk: true, run: 'started', file, project: 'marketing/print' })
  const [msg] = await w.sql('SELECT id, role, author, via, text FROM chat_messages WHERE chat_id = ?', [file])
  assert.deepEqual([msg.role, msg.author, msg.via, msg.text], ['user', 'person:telegram-42', 'miniapp', 'Хочу сначала обсудить это дело. Что тебе нужно от меня?'])
  assert.equal(w.calls.length, 1)
  assert.deepEqual([w.calls[0].body.why, w.calls[0].body.chat], ['words', file])
  assert.match(w.calls[0].body.text, new RegExp(`message ${msg.id}`))
  assert.equal((await choiceOf(w.sql, w.id)).chosen, 'talk')
})

test('«Удалить»: nothing born; the decision kept in the element\'s talk for the model; the proposal closed', async () => {
  const w = await world()
  assert.deepEqual((await w.press('drop')).body, { ok: true, dropped: true })
  assert.deepEqual(await w.files(), [], 'no file')
  assert.equal(w.calls.length, 0)
  assert.deepEqual(readSchedule(w.dir).schedules, [], 'no clock')
  const [line] = await w.sql("SELECT author, text FROM chat_messages WHERE chat_id = 'general'", [])
  assert.deepEqual([line.author, line.text], ['person:telegram-42', '🗑 Отказался от дела «Буклеты в типографии» — его не будет'])
  assert.deepEqual(await choiceOf(w.sql, w.id).then((c) => [c.chosen, c.file]), ['drop', null])
})

test('negatives: an unknown proposal, a bad press, a minute behind (no file left), a second press — nothing born twice, nothing sent', async () => {
  const w = await world()
  assert.deepEqual(await pressChoice({ sql: w.sql, chatSql: w.sql, dir: w.dir }, { id: 'zz404nothing', pick: 'work', lang: 'ru' }, { env: ENV, fetchImpl: async () => { throw new Error('sent') }, now: NOW }),
    { status: 404, body: { ok: false, error: 'no-draft' } })
  assert.equal((await w.press('soon')).status, 400)
  assert.equal((await w.press('later', { when: 'tomorrow' })).status, 400)
  assert.deepEqual(await w.press('later', { when: Math.floor(NOW.getTime() / 1000) - 60 }), { status: 409, body: { ok: false, error: 'past' } })
  assert.deepEqual(await w.files(), [], 'a refused minute leaves no file behind')
  await w.press('drop')
  const second = await w.press('work')
  assert.deepEqual([second.status, second.body.error, second.body.chosen], [409, 'chosen', 'drop'])
  assert.equal(w.calls.length, 0, 'the second press reached no core')
  assert.deepEqual(await w.files(), [])
})
