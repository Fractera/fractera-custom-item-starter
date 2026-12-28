// The matter at this minute in the run's task (core step 993-10, item 8; npm run test:chat): code reads the file's brief and the last
// lines of its talk and puts them after the run's own words — the executor's first tool turn is gone. A real SQLite in memory, a fake
// core; no network, no model. Negative controls: a cover, no such file, a silent database, a task near the core's ceiling.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { addEvent, addFolder, addThread, ensureTables, setNext } from '../projects/threads.mjs'
import { NOW_HEAD, TEXT_MAX, matterNow, talkLine, withNow } from './matter-now.mjs'
import { runMatter, wordsTask } from './dispatch.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); await ensureChatTables(sql); return sql }
const dir = mkdtempSync(join(tmpdir(), 'matter-now-'))
mkdirSync(join(dir, 'logs'), { recursive: true })
writeFileSync(join(dir, 'logs', 'runtime.json'), JSON.stringify({ port: 24680, hostname: 'localhost' }))
const env = { NODE_DOMAIN_FILE: join(dir, 'data', 'node-domain.json'), SETTINGS_SECRET: 'own-key' }
const core = () => { const calls = []; return { calls, fetchImpl: async (url, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, started: true })) } } }

async function drawer() {
  const sql = await fresh()
  const home = await addFolder(sql, { project: 'home/upkeep', title: 'Кухня' })
  const file = await addThread(sql, { project: 'home/upkeep', parent: home.id, title: 'Ремонт выдвижного ящика', text: 'Сломался ящик комода' })
  await addEvent(sql, { thread: file.id, kind: 'decided', text: 'Купить новые петли' })
  await setNext(sql, file.id, { step: 'Поставить петли в субботу' })
  const t0 = new Date(2026, 11, 21, 18).getTime()
  for (let i = 0; i < 13; i++) {
    await saveMessage(sql, file.id, { role: i % 2 ? 'assistant' : 'user', parts: [{ type: 'text', text: `сообщение ${i}` }], metadata: { via: 'telegram', author: i % 2 ? 'executor' : 'person:42', at: t0 + i * 60_000 } })
  }
  return { sql, file }
}

test('993-10-8: the insert — the brief, then the last 12 messages of the talk oldest first, who and when; the run\'s words stay first', async () => {
  const { sql, file } = await drawer()
  const now = await matterNow(sql, file.id)
  const lines = now.split('\n')
  assert.ok(lines[0].startsWith(NOW_HEAD))
  assert.match(lines[1], /^The matter: «Ремонт выдвижного ящика» in home\/upkeep › Кухня · open · next: Поставить петли в субботу/)
  assert.match(lines[1], /npm run projects -- brief /, 'the full file is one command away when the brief is not enough')
  assert.equal(lines[2], 'Its talk, the last 12 message(s), oldest first:')
  assert.equal(lines[3], '- executor 2026-12-21 18:01: сообщение 1', 'the oldest of the twelve — the thirteenth back is left out')
  assert.equal(lines.at(-1), '- person 2026-12-21 18:12: сообщение 12')
  const c = core()
  const task = wordsTask({ chat: file.id, message: 'm9', text: 'Петли купил', tg: '42' })
  assert.deepEqual(await runMatter(sql, { chat: file.id, title: 'Ремонт', text: task, why: 'words' }, { env, fetchImpl: c.fetchImpl }), { ok: true, started: true })
  assert.equal(c.calls[0].text, `${task}\n\n${now}`)
})

test('993-10-8: a file in the talk comes with the command that opens it; a message with no words says so', () => {
  const line = talkLine({ id: 'm7', role: 'user', parts: [{ type: 'text', text: 'Вот фото' }, { type: 'file', mediaType: 'image/jpeg', filename: 'ящик.jpg', url: 'storage:abc' }], metadata: { author: 'person:42', at: new Date(2026, 11, 21, 18).getTime() } })
  assert.equal(line, '- person 2026-12-21 18:00: Вот фото [ящик.jpg image/jpeg — npm run chat -- file --message m7 --idx 1]')
  assert.equal(talkLine({ id: 'm8', role: 'assistant', parts: [], metadata: { author: 'clock' } }), '- clock: (no words)')
})

test('993-10-8 negative: a cover, no such file, a folder, a silent database and a task near the ceiling — the task as it was', async () => {
  const { sql, file } = await drawer()
  const c = core()
  await runMatter(sql, { chat: file.id, text: 'нарисуй обложку', why: 'cover' }, { env, fetchImpl: c.fetchImpl })
  assert.equal(c.calls[0].text, 'нарисуй обложку', 'a cover needs no matter')
  assert.equal(await matterNow(sql, 'k9nosuchfile00'), '')
  const folder = (await sql("SELECT id FROM tg_nodes WHERE kind = 'folder'"))[0].id
  assert.equal(await matterNow(sql, folder), '', 'a folder is no matter')
  assert.equal(await withNow(async () => { throw new Error('data 503') }, file.id, 'проверь'), 'проверь')
  const long = 'x'.repeat(TEXT_MAX - 100)
  assert.equal(await withNow(sql, file.id, long), long, 'the insert never pushes a task over the core\'s ceiling')
  const empty = await fresh()
  const bare = await addThread(empty, { project: 'home/upkeep', title: 'Новое дело', text: 'x' })
  assert.match(await matterNow(empty, bare.id), /\nIts talk: no message yet\.$/)
})
