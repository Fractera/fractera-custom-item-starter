// The router's hand-over (node step 970-3; npm run test:chat): a part of a main-feed phrase goes into its matter's talk and its
// executor starts on the model the policy gives — the person's own choice wins, a build is Opus always, on high. A real SQLite in memory, a
// fake core; no network, no model.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { loadChat } from '../chat/store.mjs'
import { inputOf } from '../chat/doors.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { reviewRoute, handTask, handWords, routeOf, routingTable } from './hand.mjs'
import { matterModel, matterPerson } from './dispatch.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = () => sqlOnFile(new Database(':memory:'))
const dir = mkdtempSync(join(tmpdir(), 'hand-'))
mkdirSync(join(dir, 'logs'), { recursive: true })
writeFileSync(join(dir, 'logs', 'runtime.json'), JSON.stringify({ port: 24680, hostname: 'localhost' }))
mkdirSync(join(dir, 'svc', 'channel', 'telegram'), { recursive: true })
writeFileSync(join(dir, 'svc', 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=1:x\n')
writeFileSync(join(dir, 'svc', 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42', '43'] }))
const env = { NODE_DOMAIN_FILE: join(dir, 'data', 'node-domain.json'), SETTINGS_SECRET: 'own-key', SERVICE_DATA_DIR: join(dir, 'svc') }
const core = () => {
  const calls = []
  return { calls, fetchImpl: async (url, init) => { calls.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, started: true })) } }
}
const table = routingTable()

test('970-3: the policy — Roma\'s three loves; a build is Opus high unless the person chose its effort; the person\'s choice wins everything else', () => {
  const r = (kind, chosen) => { const x = routeOf({ kind, chosen, table }); return `${x.model}/${x.effort}/${x.by}` }
  assert.equal(r('talk'), 'haiku/medium/router')
  assert.equal(r('hint'), 'haiku/medium/router')
  assert.equal(r('text'), 'sonnet/medium/router')
  assert.equal(r('plan'), 'sonnet/medium/router')
  assert.equal(r('research'), 'sonnet/medium/router')
  assert.equal(r('build'), 'opus/high/router')
  const person = { model: 'opus', effort: 'high', by: 'person' }
  assert.equal(r('talk', person), 'opus/high/person', 'the person raised this matter — the router never lowers it')
  assert.equal(r('text', { model: 'haiku', effort: 'medium', by: 'person' }), 'haiku/medium/person', 'nor raises it')
  assert.equal(r('talk', { model: 'sonnet', effort: 'medium', by: 'default' }), 'haiku/medium/router', 'a default is the router\'s to choose')
  assert.equal(r('build', { model: 'haiku', effort: 'medium', by: 'person' }), 'opus/high/router', 'a build is never routed down to another model (1628)')
  assert.equal(r('build', { model: 'opus', effort: 'max', by: 'person' }), 'opus/max/person', '992: the person chose max — max')
  assert.equal(r('build', { model: 'opus', effort: 'max', by: 'default' }), 'opus/high/router', '992 negative: not the person\'s — high')
  assert.equal(r('nonsense'), 'haiku/medium/router', 'an unknown kind is a talk')
  const broken = join(dir, 'broken.json')
  writeFileSync(broken, '{ "kinds": { "talk": { "model": "gpt-9", "effort": "max" } ')
  assert.deepEqual(routingTable(broken), table, 'a broken policy file — the starting table')
})

test('970-3: a part goes into its matter\'s talk as the person\'s words, with the route beside them; the executor starts on it', async () => {
  const sql = fresh()
  const c = core()
  const r = await handWords(sql, { file: 'k9shkaf', title: 'Ремонт ящика', part: 'Купил уголки и шурупы, попробую сам', kind: 'hint', whole: 'Купил уголки и шурупы, попробую сам. Василий не берёт трубку', tg: '42', msg: 77 }, { env, fetchImpl: c.fetchImpl, table })
  assert.deepEqual([r.ok, r.route.model, r.route.by, r.run.started], [true, 'haiku', 'router', true])
  const [m] = (await loadChat(sql, 'k9shkaf')).messages
  assert.equal(m.metadata.author, 'person:telegram-42')
  assert.deepEqual(m.metadata.route, { kind: 'hint', pick: 'haiku', effort: 'medium', by: 'router' })
  assert.ok(!JSON.stringify(m.metadata).includes('"model"'), 'no «model» word anywhere in the hand-over\'s metadata')
  assert.equal(m.metadata.model, undefined, 'never kept as `model`: the router\'s pick is not the person\'s choice')
  assert.equal(m.metadata.feedMsg, 77)
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: null, effort: null, by: null }, 'the matter still holds no choice of theirs')
  assert.equal(await matterPerson(sql, 'k9shkaf', env), '42', 'its clock answers the same person')
  const [body] = c.calls
  assert.deepEqual([body.why, body.model, body.effort, body.by, body.kind], ['words', 'haiku', 'medium', 'router', 'hint'])
  assert.ok(body.text.includes('«Купил уголки и шурупы, попробую сам»') && body.text.includes('Василий не берёт трубку'), 'the part and the phrase it came from')
  assert.ok(body.text.includes('--chat 42 --open k9shkaf'), 'answers with the matter\'s card')
})

test('970-3: the person raised a matter in the Mini App — a later hand-over keeps their model; a refused part starts nothing', async () => {
  const sql = fresh()
  await ensureChatTables(sql)
  await inputOf(sql, 'k9shkaf', { text: 'подумай глубже', model: 'opus', effort: 'max', by: 'person' }, 'telegram-42')
  const c = core()
  const r = await handWords(sql, { file: 'k9shkaf', part: 'как там ящик?', kind: 'talk', tg: '42' }, { env, fetchImpl: c.fetchImpl, table })
  assert.deepEqual([r.route.model, r.route.effort, r.route.by], ['opus', 'max', 'person'])
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: 'opus', effort: 'max', by: 'person' }, 'and it stays theirs')
  assert.deepEqual(await handWords(sql, { file: 'k9shkaf', part: '  ', kind: 'talk' }, { env, fetchImpl: c.fetchImpl, table }), { ok: false, reason: 'the part is empty' })
  assert.equal((await handWords(sql, { file: 'k9shkaf', part: 'x', kind: 'chat' }, { env, fetchImpl: c.fetchImpl, table })).ok, false)
  assert.equal(c.calls.length, 1, 'only the good hand-over reached the core')
})

test('970-3: the executor\'s task — the whole phrase only when it is more than the part; no Telegram — the talk', () => {
  const one = handTask({ chat: 'k9shkaf', message: 'm1', part: 'как там ящик?', whole: 'как там ящик?', tg: '42' })
  assert.ok(!one.includes('It is a part of'))
  const local = handTask({ chat: 'k9shkaf', message: 'm1', part: 'x' })
  assert.ok(local.includes('npm run chat -- save --chat k9shkaf') && !local.includes('projects -- reply'))
})

test('989-14: the morning review runs on the policy\'s review row — Haiku medium, and the same when the row is missing or broken', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  assert.deepEqual(reviewRoute(), { model: 'haiku', effort: 'medium' })
  const dir = mkdtempSync(join(tmpdir(), 'review-route-'))
  writeFileSync(join(dir, 'r.json'), JSON.stringify({ review: { model: 'sonnet', effort: 'medium' } }))
  assert.deepEqual(reviewRoute(join(dir, 'r.json')), { model: 'sonnet', effort: 'medium' })
  writeFileSync(join(dir, 'bad.json'), JSON.stringify({ review: { model: 'gpt', effort: 'ultra' } }))
  assert.deepEqual(reviewRoute(join(dir, 'bad.json')), { model: 'haiku', effort: 'medium' })
  assert.deepEqual(reviewRoute(join(dir, 'none.json')), { model: 'haiku', effort: 'medium' })
})

test('993-10 item 7: what code already did with their words rides the task — the next time set — so the executor says it and never sets another', () => {
  const told = 'Code already set this matter\'s next time from their words: «Мастер придёт в субботу в 11» — 2026-12-26 11:00 on their clock (a reminder at that minute, calendar entry e1). Say it in your answer in words; never set another unless they ask.'
  const t = handTask({ chat: 'k9shkaf', message: 'm7', part: 'Мастер придёт в субботу в 11', tg: '42', told })
  assert.ok(t.includes(`«Мастер придёт в субботу в 11». ${told} `), 'right after their words')
  assert.match(t, /Answer them: npm run projects -- reply/)
  const bare = handTask({ chat: 'k9shkaf', message: 'm7', part: 'Мастер придёт в субботу в 11', tg: '42' })
  assert.ok(!bare.includes('Code already set'), 'negative: nothing done — nothing told')
  assert.equal(bare, handTask({ chat: 'k9shkaf', message: 'm7', part: 'Мастер придёт в субботу в 11', tg: '42', told: null }))
})
