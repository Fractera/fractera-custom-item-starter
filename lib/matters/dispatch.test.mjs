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
import { inputOf } from '../chat/doors.mjs'
import { lastChoice } from './choice.mjs'
import { coverBusy, elementGroups, elementRoute, elementTask, isElementMatter, linesBefore, matterModel, matterPerson, offerArtifact, personChat, runMatter, runNow, wordsAt, wordsTask } from './dispatch.mjs'
import { addThread, ensureTables } from '../projects/threads.mjs'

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
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: null, effort: null, by: null }, 'an empty talk')
  const say = (author, at, meta = {}) => saveMessage(sql, 'k9shkaf', { role: author.startsWith('person') ? 'user' : 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { via: 'miniapp', author, at, ...meta } })
  await say('person:telegram-42', 1000, { model: 'haiku', effort: 'low' })
  await say('person:telegram-42', 2000, { model: 'opus', effort: 'high' })
  await say('person:telegram-42', 3000)
  await say('executor', 4000, { model: 'sonnet' })
  assert.deepEqual(await matterModel(sql, 'k9shkaf'), { model: 'opus', effort: 'high', by: 'person' }, 'the person\'s last choice — not a message without one, not the executor\'s')
  assert.deepEqual(await matterModel(sql, 'another'), { model: null, effort: null, by: null }, 'another matter chose nothing')
})

test('970-2: the person\'s choice is told apart from the default and survives a run, a clock, a press and a restart', async () => {
  const file = join(dir, 'g2.sqlite')
  let sql = sqlOnFile(new Database(file))
  await ensureChatTables(sql)
  // the field's default, nobody touched the picker: kept as `default`, never as theirs
  await inputOf(sql, 'k9g2', { text: 'привет', model: 'sonnet', effort: 'medium', by: 'default' }, 'telegram-42')
  assert.deepEqual(await matterModel(sql, 'k9g2'), { model: 'sonnet', effort: 'medium', by: 'default' }, 'the default is not the person\'s')
  // they raised it to Opus max: `person`
  await inputOf(sql, 'k9g2', { text: 'подумай глубже', model: 'opus', effort: 'max', by: 'person' }, 'telegram-42')
  // a run answered, a clock spoke, the «Обсудить» press put their ready words with no model, a forged word came in the body
  const say = (author, meta = {}) => saveMessage(sql, 'k9g2', { role: author.startsWith('person') ? 'user' : 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { via: 'node', author, ...meta } })
  await say('executor', { model: 'opus', effort: 'max' })
  await say('clock')
  await inputOf(sql, 'k9g2', { text: 'Давай обсудим' }, 'telegram-42')
  await inputOf(sql, 'k9g2', { text: 'ещё', by: 'router' }, 'telegram-42')
  const want = { model: 'opus', effort: 'max', by: 'person' }
  assert.deepEqual(await matterModel(sql, 'k9g2'), want, 'a run, a clock, a press and a word without a model change nothing')
  // the node restarted: the same file read by a new connection
  sql = sqlOnFile(new Database(file))
  assert.deepEqual(await matterModel(sql, 'k9g2'), want, 'after a restart')
  // the field reopened on the talk: it holds THEIR choice, and sends it as theirs without a new touch
  const rows = (await sql("SELECT author, metadata FROM chat_messages WHERE chat_id = 'k9g2' ORDER BY at, id")).map((r) => ({ metadata: { ...JSON.parse(String(r.metadata ?? '{}')), author: r.author } }))
  assert.deepEqual(lastChoice(rows), want, 'the field restores the person\'s choice')
  // the run carries who chose to the core; a run with no model says nothing of it
  const c = core({ ok: true, started: true })
  await runMatter(sql, { chat: 'k9g2', text: 'будильник', why: 'clock', ...(await matterModel(sql, 'k9g2')) }, { env, fetchImpl: c.fetchImpl })
  await runMatter(sql, { chat: 'k9g2', text: 'без выбора', why: 'clock', by: 'person' }, { env, fetchImpl: c.fetchImpl })
  await runMatter(sql, { chat: 'k9g2', text: 'маршрутизатор', why: 'words', model: 'haiku', by: 'router' }, { env, fetchImpl: c.fetchImpl })
  await runMatter(sql, { chat: 'k9g2', text: 'мусор', why: 'words', model: 'haiku', by: 'boss' }, { env, fetchImpl: c.fetchImpl })
  assert.deepEqual(c.calls.map((x) => x.body.by ?? null), ['person', null, 'router', null])
})

test('970-2: a talk kept before 970-2 has no `by` — only a model other than the default proves a hand on the picker', () => {
  const p = (meta) => ({ metadata: { author: 'person:telegram-42', ...meta } })
  assert.deepEqual(lastChoice([p({ model: 'haiku', effort: 'medium' })]), { model: 'haiku', effort: 'medium', by: 'person' })
  assert.deepEqual(lastChoice([p({ model: 'sonnet', effort: 'medium' })]), { model: 'sonnet', effort: 'medium', by: 'default' })
  assert.deepEqual(lastChoice([p({ model: 'opus', by: 'default' })]), { model: 'opus', effort: null, by: 'default' }, 'a kept word wins')
  assert.deepEqual(lastChoice([p({ model: 'gpt-9' }), { metadata: { author: 'executor', model: 'opus' } }]), { model: null, effort: null, by: null }, 'not a model of the node, not the person')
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

test('993-16: a matter of «Разработка элементов» runs on Opus max with the design\'s task, whatever road brought it; another section untouched', async () => {
  // the section is read from the element's own catalog — the real one of this template
  const groups = elementGroups()
  assert.deepEqual([...groups].sort(), ['browser', 'content-stream', 'monitoring', 'video'])
  assert.equal(elementGroups({ sections: [{ slug: 'life', groups: [{ slug: 'home' }] }] }).size, 0, 'negative: a catalog with no such section')
  const sql = fresh()
  await ensureTables(sql)
  const parse = (await addThread(sql, { project: 'monitoring/competitors', title: 'Конкурентный анализ', text: 'Каждую неделю парсить конкурентов и их API' })).id
  const drawer = (await addThread(sql, { project: 'social/instagram', title: 'Ремонт ящика', text: 'Сломался ящик' })).id
  assert.equal(await isElementMatter(sql, parse), true)
  assert.equal(await isElementMatter(sql, drawer), false, 'negative: a matter of another section')
  assert.equal(await isElementMatter(sql, 'k9nosuch'), false, 'negative: no such matter')
  // the policy's row, the person's own Opus effort wins, any other choice gives way
  assert.deepEqual(elementRoute({ model: 'haiku', effort: 'medium', by: 'router' }), { model: 'opus', effort: 'max', by: 'router' })
  assert.deepEqual(elementRoute({ model: 'sonnet', effort: 'medium', by: 'person' }), { model: 'opus', effort: 'max', by: 'router' })
  assert.deepEqual(elementRoute({ model: 'opus', effort: 'high', by: 'person' }), { model: 'opus', effort: 'high', by: 'person' })
  assert.deepEqual(elementRoute({}, { model: 'opus', effort: 'nonsense' }), { model: 'opus', effort: 'max', by: 'router' }, 'a broken row — max')
  // the run: Opus max, the kind, the design's task after the run's own — by the feed's words and by the clock alike
  for (const why of ['words', 'clock', 'step']) {
    const c = core({ ok: true, started: true })
    assert.deepEqual(await runMatter(sql, { chat: parse, title: 'Конкурентный анализ', text: 'спроектируй', why, model: 'haiku', effort: 'medium', by: 'router', kind: 'talk' }, { env, fetchImpl: c.fetchImpl }), { ok: true, started: true })
    const b = c.calls[0].body
    assert.equal(b.model, 'opus'); assert.equal(b.effort, 'max'); assert.equal(b.kind, 'element'); assert.equal(b.by, 'router')
    assert.ok(b.text.startsWith('спроектируй\n\n'), 'the run\'s own task first')
    assert.ok(b.text.endsWith(elementTask()))
    assert.match(b.text, /npm run need --/); assert.match(b.text, /Never build it into this element/)
  }
  // negative: a matter of another section goes as it was asked
  const c = core({ ok: true, started: true })
  await runMatter(sql, { chat: drawer, title: 'Ремонт ящика', text: 'проверь', why: 'words', model: 'haiku', effort: 'medium', by: 'router', kind: 'talk' }, { env, fetchImpl: c.fetchImpl })
  assert.equal(c.calls[0].body.model, 'haiku'); assert.equal(c.calls[0].body.kind, 'talk')
  // 993-10-8: its own words, then the matter at this minute — and never the design's task
  assert.ok(c.calls[0].body.text.startsWith('проверь\n\n⟦matter now⟧')); assert.ok(!c.calls[0].body.text.includes(elementTask()))
  // a cover is never a design
  const cov = core({ ok: true, started: true })
  await runMatter(sql, { chat: parse, title: 'x', text: 'draw', why: 'cover' }, { env, fetchImpl: cov.fetchImpl })
  assert.equal(cov.calls[0].body.model ?? null, null); assert.equal(cov.calls[0].body.text, 'draw')
})

test('993-11-2 runNow: what this matter\'s executor does now — its act, its place in the queue; negatives: another matter, a cover, a word outside the dictionary, a silent core', async () => {
  const says = (answer, status = 200) => ({ env, fetchImpl: async (url, init) => { assert.equal(url, 'http://localhost:24680/api/agents/matter'); assert.equal(init.headers['x-node-key'], 'own-key'); return new Response(JSON.stringify(answer), { status }) } })
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: { chat: 'k9x', why: 'words', act: 'read' }, queue: [] })), { running: true, act: 'read' })
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: { chat: 'k9x', why: 'clock' }, queue: [] })), { running: true, act: null }, 'before its first call: no act yet')
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: { chat: 'k9x', why: 'words', act: '<b>rm</b>' }, queue: [] })), { running: true, act: null }, 'negative: a word outside the dictionary is never shown')
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: { chat: 'k9y', why: 'words', act: 'edit' }, queue: [{ chat: 'k9z', why: 'step' }, { chat: 'k9x', why: 'words' }] })), { running: false, queued: 2 })
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: { chat: 'k9x', why: 'cover', act: 'edit' }, queue: [] })), { running: false }, 'negative: its cover is not its work')
  assert.deepEqual(await runNow('k9x', says({ ok: true, running: null, queue: [] })), { running: false })
  assert.equal(await runNow('k9x', says({ ok: false, reason: 'no-agent-kit' }, 503)), null)
  assert.equal(await runNow('k9x', { env, fetchImpl: async () => { throw new Error('ECONNREFUSED') } }), null)
  assert.equal(await runNow('../etc', { env, fetchImpl: async () => { throw new Error('never asked') } }), null, 'negative: not a chat id — the core is never asked')
})

test('993-11-2 round 2 runNow: the steps its draft drew in Telegram — keys of the closed set with their time, the last six; negatives: a strange key, a line without a time', async () => {
  const says = (running) => ({ env, fetchImpl: async () => new Response(JSON.stringify({ ok: true, running: { chat: 'k9x', why: 'words', ...running }, queue: [] })) })
  const at = Date.UTC(2026, 11, 22, 11, 3, 21)
  assert.deepEqual(await runNow('k9x', says({ startedAt: new Date(at).toISOString(), act: 'read', steps: [{ t: at + 2000, key: 'read' }, { t: at + 8000, key: 'page' }] })),
    { running: true, act: 'read', since: at, steps: [{ t: at + 2000, key: 'read' }, { t: at + 8000, key: 'page' }] })
  assert.deepEqual((await runNow('k9x', says({ steps: [{ t: at, key: '<b>rm</b>' }, { key: 'read' }, { t: at, key: 'answer', path: '/Users/x' }] }))).steps, [{ t: at, key: 'answer' }])
  assert.equal('steps' in (await runNow('k9x', says({ steps: 'read' }))), false, 'negative: an older or a broken core — no steps, the one line stands')
  assert.equal((await runNow('k9x', says({ steps: Array.from({ length: 9 }, (_, i) => ({ t: at + i, key: 'work' })) }))).steps.length, 6)
})

test('993-10 item 11: their own words and the lines before them ride BESIDE the task, only with `words` — an older caller sends neither', async () => {
  const sql = fresh()
  const c = core({ ok: true, started: true })
  const recent = ['matter: Нашёл двух плиточников.', 'person: Спасибо']
  const go = (job) => runMatter(sql, { chat: 'k9shkaf', text: 'the task', ...job }, { env, fetchImpl: c.fetchImpl })
  await go({ why: 'words', said: '  Напомни в субботу в 11 ', recent })
  assert.deepEqual([c.calls[0].body.said, c.calls[0].body.recent], ['Напомни в субботу в 11', recent])
  assert.ok(!c.calls[0].body.text.includes('Напомни в субботу'), 'never into the executor\'s task: it has them in its own words already')
  await go({ why: 'words', said: 'Первые слова', recent: [] })
  assert.deepEqual([c.calls[1].body.said, 'recent' in c.calls[1].body], ['Первые слова', false], 'no lines before — no field')
  await go({ why: 'clock', said: 'x', recent })
  await go({ why: 'step', said: 'x', recent })
  await go({ why: 'words', said: '   ', recent })
  await go({ why: 'words' })
  for (const { body } of c.calls.slice(2)) assert.deepEqual(['said' in body, 'recent' in body], [false, false], `negative: ${body.why}`)
})

test('993-10 item 11: the lines before a message — whose, in order, the same branch; the moment of the last words; a silent store gives none', async () => {
  const sql = fresh()
  assert.equal(await wordsAt(sql, 'k9shkaf'), null, 'nobody spoke yet')
  let at = 1000
  const say = (role, author, text, more = {}) => saveMessage(sql, 'k9shkaf', { role, parts: [{ type: 'text', text }], metadata: { via: 'miniapp', author, at: ++at, ...more } })
  await say('user', 'person:telegram-42', 'Найди  плиточника')
  await say('assistant', 'executor', 'Нашёл двух.')
  await say('user', 'party:Вася', 'Могу завтра за 30 $.', { branch: 'bvasya' })
  await say('user', 'person:telegram-42', 'Спроси, есть ли скидка', { branch: 'bvasya' })
  const last = await say('user', 'person:telegram-42', 'Опять не то!')
  await say('assistant', 'executor', 'Прости.')
  assert.deepEqual(await linesBefore(sql, 'k9shkaf', last.id), ['person: Найди плиточника', 'matter: Нашёл двух.'], 'the trunk only, never the message itself nor what came after')
  const inBranch = await say('user', 'person:telegram-42', 'Ну что там?', { branch: 'bvasya' })
  assert.deepEqual(await linesBefore(sql, 'k9shkaf', inBranch.id, { branch: 'bvasya' }), ['person: Спроси, есть ли скидка'], 'a party is neither of the two')
  assert.deepEqual(await linesBefore(sql, 'k9shkaf', last.id, { limit: 1 }), ['matter: Нашёл двух.'])
  assert.equal(await wordsAt(sql, 'k9shkaf'), at, 'the person\'s last words, whatever branch')
  assert.deepEqual(await linesBefore(sql, 'k9shkaf', 'nosuchmessage'), [], 'negative: an unknown message')
  assert.deepEqual(await linesBefore(async () => { throw new Error('asleep') }, 'k9shkaf', last.id), [], 'negative: a silent store')
})
