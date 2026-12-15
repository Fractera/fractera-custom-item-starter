// The matter's dispatcher (node step 968-C2; npm run test:chat): what falls due in a matter goes to the core's door with the matter's
// own uuid — made once, kept with its chat, sent every time; a refusal in words; an older core is told apart, so an alarm is never lost.
// A real SQLite in memory, a fake core; no network, no model.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { sqlOnFile } from '../projects/store.mjs'
import { getChat, saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { coverBusy, matterModel, matterPerson, offerArtifact, personChat, runMatter, wordsTask } from './dispatch.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = () => sqlOnFile(new Database(':memory:'))
const dir = mkdtempSync(join(tmpdir(), 'matter-'))
mkdirSync(join(dir, 'logs'), { recursive: true })
writeFileSync(join(dir, 'logs', 'runtime.json'), JSON.stringify({ port: 24680, hostname: 'localhost' }))
const env = { NODE_DOMAIN_FILE: join(dir, 'data', 'node-domain.json'), SETTINGS_SECRET: 'own-key' }
const core = (answer, status = 200) => {
  const calls = []
  return { calls, fetchImpl: async (url, init) => { calls.push({ url, key: init.headers['x-node-key'], body: JSON.parse(init.body) }); return new Response(answer === null ? 'not found' : JSON.stringify(answer), { status }) } }
}

test('C2a: the matter\'s uuid is made once and sent with every run; the core starts or queues it', async () => {
  const sql = fresh()
  const started = core({ ok: true, started: true })
  assert.deepEqual(await runMatter(sql, { chat: 'k9shkaf', title: 'Шкаф', text: 'проверь', why: 'clock' }, { env, fetchImpl: started.fetchImpl }), { ok: true, started: true })
  const [c] = started.calls
  assert.equal(c.url, 'http://localhost:24680/api/agents/matter')
  assert.equal(c.key, 'own-key')
  assert.match(c.body.session, /^[0-9a-f-]{36}$/)
  assert.equal((await getChat(sql, 'k9shkaf')).session_id, c.body.session, 'kept with the matter\'s chat')
  const queued = core({ ok: true, queued: 2 })
  assert.deepEqual(await runMatter(sql, { chat: 'k9shkaf', text: 'ещё', why: 'words', model: 'haiku', effort: 'medium' }, { env, fetchImpl: queued.fetchImpl }), { ok: true, queued: 2 })
  assert.deepEqual([queued.calls[0].body.session, queued.calls[0].body.model], [c.body.session, 'haiku'], 'the same conversation again')
})

test('C2b: refusals in words — the core\'s reason, an older core told apart (noDoor), no key, no core, a wrong why; nothing thrown', async () => {
  const sql = fresh()
  assert.deepEqual(await runMatter(sql, { chat: 'k9x', text: 'x', why: 'words' }, { env, fetchImpl: core({ ok: false, reason: 'memory' }, 503).fetchImpl }), { ok: false, reason: 'memory' })
  assert.equal((await runMatter(sql, { chat: 'k9x', text: 'x', why: 'words' }, { env, fetchImpl: core(null, 404).fetchImpl })).noDoor, true)
  const silent = { fetchImpl: async () => { throw new Error('ECONNREFUSED') } }
  assert.match((await runMatter(sql, { chat: 'k9x', text: 'x', why: 'words' }, { env, ...silent })).reason, /did not answer: ECONNREFUSED/)
  assert.match((await runMatter(sql, { chat: 'k9x', text: 'x', why: 'words' }, { env: { ...env, SETTINGS_SECRET: '' }, ...silent })).reason, /no node key/)
  assert.match((await runMatter(sql, { chat: 'k9x', text: 'x', why: 'words' }, { env: { SETTINGS_SECRET: 'k' }, ...silent })).reason, /core's address/)
  assert.equal((await runMatter(sql, { chat: 'k9x', text: 'x', why: 'later' }, { env, ...silent })).ok, false)
})

test('C2c: the task of the person\'s words names the message, each file\'s command, the branch and where to answer', () => {
  const t = wordsTask({ chat: 'k9shkaf', message: 'm7', text: 'Вот фото', files: [{ filename: 'ящик.png', mediaType: 'image/png' }], branch: 'b1', tg: '42' })
  assert.match(t, /message m7 in the branch b1: «Вот фото»/)
  assert.match(t, /npm run chat -- file --message m7 --idx 1/)
  assert.match(t, /reply "<your answer>" --gist "<one paragraph of its gist>" --chat 42 --open k9shkaf/, '971-3: with the gist of the card')
  assert.match(wordsTask({ chat: 'k', message: 'm8', text: '', files: [{ mediaType: 'image/png' }] }), /--idx 0/, 'no text — the file is the first part')
  mkdirSync(join(dir, 'svc', 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'svc', 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=1:x\n')
  writeFileSync(join(dir, 'svc', 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42', '43'] }))
})

test('C2d: the answer reaches the one who wrote, never «the first admitted»; nobody known among several — it stays in the talk', async () => {
  const bot = { SERVICE_DATA_DIR: join(dir, 'svc') } // admits 42 and 43
  assert.equal(personChat('43', bot), '43', 'the second person gets their own answer')
  assert.equal(personChat('99', bot), null, 'a person the bot does not admit — nobody')
  assert.equal(personChat(null, bot), null, 'two admitted, the writer unknown — no guess')
  mkdirSync(join(dir, 'one', 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'one', 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=1:x\n')
  writeFileSync(join(dir, 'one', 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  assert.equal(personChat(null, { SERVICE_DATA_DIR: join(dir, 'one') }), '42', 'the bot\'s only person')
  assert.equal(personChat(null, { SERVICE_DATA_DIR: join(dir, 'none') }), null)
  const sql = fresh()
  await ensureChatTables(sql)
  const say = (author, at, meta = {}) => saveMessage(sql, 'k9shkaf', { role: author.startsWith('person') ? 'user' : 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { via: 'telegram', author, at, ...meta } })
  assert.equal(await matterPerson(sql, 'k9shkaf', bot), null, 'an empty talk')
  await say('person:42', 1000, { tg: { chat: 42, msg: 1 } })
  await say('person:telegram-43', 2000, { via: 'miniapp' })
  await say('agent', 3000)
  assert.equal(await matterPerson(sql, 'k9shkaf', bot), '43', 'the last person, from the Mini App')
  await say('person:42', 4000, { tg: { chat: 42, msg: 2 } })
  assert.equal(await matterPerson(sql, 'k9shkaf', bot), '42')
  await say('person:user-7f3a', 5000, { via: 'miniapp' })
  assert.equal(await matterPerson(sql, 'k9shkaf', bot), null, 'written from a browser — not in Telegram')
})

test('968-G1a-1: a clock works by the model and effort the person chose last in this matter; nothing chosen, a broken record — the default', async () => {
  const sql = fresh()
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: null, effort: null }, 'an empty talk')
  const say = (author, at, meta = {}) => saveMessage(sql, 'k9shkaf', { role: author.startsWith('person') ? 'user' : 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { via: 'miniapp', author, at, ...meta } })
  await say('person:telegram-42', 1000, { model: 'haiku', effort: 'low' })
  await say('person:telegram-42', 2000, { model: 'opus', effort: 'high' })
  await say('person:telegram-42', 3000)
  await say('executor', 4000, { model: 'sonnet' })
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: 'opus', effort: 'high' }, 'the person\'s last choice — not a message without one, not the executor\'s')
  assert.deepEqual(await matterModel(sql, 'another'), { model: null, effort: null }, 'another matter chose nothing')
})

test('968-G1a-1: every run is told to OFFER an artifact for a result, with the command whole; the press stays the person\'s', () => {
  const t = wordsTask({ chat: 'k9shkaf', message: 'm7', text: 'Составь план ремонта', tg: '42' })
  assert.ok(t.includes(offerArtifact('k9shkaf', '42')), 'in the task of the person\'s words')
  assert.match(t, /offer it in this same answer/)
  assert.match(t, /projects -- artifact k9shkaf "<a title a stranger understands>" --description/)
  assert.match(t, /--open <artifact id> beside --open k9shkaf/)
  assert.match(t, /only the person opens it to everybody/)
  assert.match(t, /Answer them: npm run projects -- reply/, 'the answer\'s command still closes the task')
  assert.match(t, /reply "<your answer>" --gist "<one paragraph of its gist>"/, '971-3: the task asks the executor for the gist of the card')
  assert.doesNotMatch(wordsTask({ chat: 'k9shkaf', message: 'm8', text: 'ок' }), /--open <artifact id>/, 'nobody\'s Telegram known — no button to give')
})

test('972-7 coverBusy: the core\'s own word — this matter\'s cover works or waits; negative: its words, another matter\'s cover; null when it does not say', async () => {
  const says = (answer, status = 200) => ({ env, fetchImpl: async (url, init) => { assert.equal(url, 'http://localhost:24680/api/agents/matter'); assert.equal(init.headers['x-node-key'], 'own-key'); return new Response(JSON.stringify(answer), { status }) } })
  assert.equal(await coverBusy('k9x', says({ ok: true, running: { chat: 'k9x', why: 'cover' }, queue: [] })), true)
  assert.equal(await coverBusy('k9x', says({ ok: true, running: { chat: 'k9y', why: 'words' }, queue: [{ chat: 'k9x', why: 'cover' }] })), true)
  assert.equal(await coverBusy('k9x', says({ ok: true, running: { chat: 'k9x', why: 'words' }, queue: [{ chat: 'k9y', why: 'cover' }] })), false)
  assert.equal(await coverBusy('k9x', says({ ok: true, running: null, queue: [] })), false)
  assert.equal(await coverBusy('k9x', says({ ok: false, reason: 'no-agent-kit' }, 503)), null)
  assert.equal(await coverBusy('k9x', { env, fetchImpl: async () => { throw new Error('ECONNREFUSED') } }), null)
  assert.equal(await coverBusy('k9x', { env: { SETTINGS_SECRET: 'k' }, fetchImpl: async () => { throw new Error('never asked') } }), null)
})

test('972-8: one default model (Roma, Telegram 1529: «по умолчанию элемент должен оставаться на модели Sonnet Medium») — the folder\'s file the core starts every session by, the field of a matter\'s talk and the model choice of the Mini App say the same', () => {
  const at = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')
  const tg = 'app/[lang]/(protectedLayer)/tg'
  assert.equal(at('.claude/launch-model.txt').trim(), 'sonnet', 'the core reads one word of this file; Sonnet always runs on medium')
  assert.equal(/useState<Model>\("(\w+)"\)/.exec(at(`${tg}/_widgets/dynamic/widget-dynamic-tg-projects/matter-field.client.tsx`))?.[1], 'sonnet', 'a matter nobody chose a model for')
  assert.equal(/\? agent\.model : "(\w+)"\)/.exec(at(`${tg}/_components/tg-model-pick.client.tsx`))?.[1], 'sonnet', 'an agent whose model is unknown')
})
