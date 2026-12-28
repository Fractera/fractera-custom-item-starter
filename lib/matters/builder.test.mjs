// The builder beside the talk, this element's side (node step 983-5; npm run test:chat): an order goes to the builder and never to a matter's
// executor, more words of the same file are «words», an old core keeps the old road, the merge is asked until its end and its answer is said
// in words. A real SQLite in memory, a fake core; no network, no model.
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
import { buildNow, mergeBuild, mergeWords, roleOf, startBuild, startWords, stopBuild, waitWords } from './builder.mjs'
import { buildTask, chosenEffort, handWords } from './hand.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = () => sqlOnFile(new Database(':memory:'))
const dir = mkdtempSync(join(tmpdir(), 'builder-'))
mkdirSync(join(dir, 'logs'), { recursive: true })
writeFileSync(join(dir, 'logs', 'runtime.json'), JSON.stringify({ port: 24680, hostname: 'localhost' }))
const env = { NODE_DOMAIN_FILE: join(dir, 'data', 'node-domain.json'), SETTINGS_SECRET: 'own-key' }
/** A core that answers by the list (the last answer stays); `old` — one without the builder's door. */
const core = (answers = [{ ok: true, started: true }], { old = false } = {}) => {
  const calls = []
  return { calls, fetchImpl: async (url, init = {}) => {
    const path = new URL(url).pathname
    calls.push({ path, method: init.method, key: init.headers['x-node-key'], body: init.body ? JSON.parse(init.body) : null })
    if (old && path === '/api/agents/build') return new Response('<html>', { status: 404 })
    const a = answers.length > 1 ? answers.shift() : answers[0]
    if (a === 'silent') throw new Error('ECONNREFUSED')
    return new Response(JSON.stringify(a), { status: a.ok ? 200 : 400 })
  } }
}

test('983-5: an order goes to the builder\'s door with the file\'s own conversation; the second words of the same file are «words»', async () => {
  const sql = fresh(), c = core()
  const h = { file: 'k9page', title: 'Кнопка', part: 'сделай кнопку «Позвонить»', kind: 'build', whole: 'сделай кнопку «Позвонить» и напомни про врача', tg: '42' }
  const r = await handWords(sql, h, { env, fetchImpl: c.fetchImpl })
  assert.deepEqual([r.ok, r.route.model, r.route.effort, r.run.builder, r.run.started], [true, 'opus', 'high', true, true]) // core step 992: a build starts on Opus high
  const [one] = c.calls
  assert.deepEqual([c.calls.length, one.path, one.method, one.key, one.body.chat, one.body.why, one.body.title, one.body.by], [1, '/api/agents/build', 'POST', 'own-key', 'k9page', 'order', 'Кнопка', 'router'])
  assert.match(one.body.session, /^[0-9a-f-]{36}$/)
  assert.ok(one.body.text.includes('«сделай кнопку «Позвонить»»') && one.body.text.includes('напомни про врача') && /npm --prefix \S+ run projects -- reply .* --chat 42 --open k9page/.test(one.body.text), one.body.text)
  await handWords(sql, { ...h, part: 'нет, красную', whole: null }, { env, fetchImpl: c.fetchImpl })
  assert.deepEqual([c.calls[1].body.why, c.calls[1].body.session], ['words', one.body.session])
  const talk = (await loadChat(sql, 'k9page')).messages
  assert.deepEqual(talk.map((m) => [m.parts[0].text, m.metadata.route.kind]), [['сделай кнопку «Позвонить»', 'build'], ['нет, красную', 'build']], 'their words stay in the file\'s talk')
})

test('983-5, negative: a core without the builder — the matter\'s executor as before; a refusal of the builder is said, never a second road', async () => {
  const old = core(undefined, { old: true })
  const r = await handWords(fresh(), { file: 'k9page', part: 'сделай кнопку', kind: 'build', tg: '42' }, { env, fetchImpl: old.fetchImpl })
  assert.deepEqual([r.run.builder ?? null, old.calls.map((x) => x.path), old.calls[1].body.model, old.calls[1].body.effort], [null, ['/api/agents/build', '/api/agents/matter'], 'opus', 'high'])
  const no = core([{ ok: false, reason: 'the queue holds 20 matters already' }])
  const n = await handWords(fresh(), { file: 'k9page', part: 'сделай кнопку', kind: 'build' }, { env, fetchImpl: no.fetchImpl })
  assert.deepEqual([n.run.ok, n.run.builder, no.calls.length, startWords(n.run)], [false, true, 1, 'NOT started — the queue holds 20 matters already'])
  const loop = core(undefined, { old: true })
  const e = await handWords(fresh(), { file: 'k9page', part: 'сделай кнопку', kind: 'build' }, { env: { ...env, FRACTERA_RUN_ROLE: 'matter' }, fetchImpl: loop.fetchImpl })
  assert.deepEqual([e.run.ok, /no builder yet/.test(e.run.reason), loop.calls.map((x) => x.path)], [false, true, ['/api/agents/build']], 'negative: a matter\'s executor never hands code to itself')
  const talk = core()
  await handWords(fresh(), { file: 'k9page', part: 'как дела с кнопкой?', kind: 'talk' }, { env, fetchImpl: talk.fetchImpl })
  assert.equal(talk.calls[0].path, '/api/agents/matter', 'a talk about a build is no order')
})

test('983-5: an order that waits says why and until when; `force` travels only when the person said it', async () => {
  const until = new Date(2026, 11, 17, 6, 50, 20).getTime()
  const c = core([{ ok: true, waits: { why: 'fiveHour', until }, queued: 1 }])
  const r = await handWords(fresh(), { file: 'k9page', part: 'сделай кнопку', kind: 'build' }, { env, fetchImpl: c.fetchImpl })
  assert.match(startWords(r.run), /^it waits: the five hours of the account's limit are nearly spent, until Thu,? 17 Dec,? 06:50 .*--force$/)
  assert.equal('force' in c.calls[0].body, false)
  await startBuild(fresh(), { chat: 'k9page', text: 'x', why: 'go', force: true, pass: 'design' }, { env, fetchImpl: c.fetchImpl })
  assert.deepEqual([c.calls[1].body.force, c.calls[1].body.why, c.calls[1].body.pass], [true, 'go', 'design'])
  assert.match(waitWords({ why: 'memory' }), /as soon as it can$/)
  assert.equal((await startBuild(fresh(), { chat: 'k9page', text: 'x', why: 'clock' }, { env, fetchImpl: c.fetchImpl })).ok, false, 'a clock never starts a build')
  assert.equal((await startBuild(fresh(), { chat: 'k9page', text: 'x', pass: '../x' }, { env, fetchImpl: c.fetchImpl })).ok, false)
  assert.equal(c.calls.length, 2, 'what is refused here never reaches the core')
})

test('992 (Roma, card 5dd95b87: «Если пользователь сам переключит на максимальный режим — пусть так и будет»): the effort the person chose in the matter reaches the core with the order and with «go»; nobody else\'s does', async () => {
  const sql = fresh()
  await ensureChatTables(sql)
  await inputOf(sql, 'k9page', { text: 'построй на максимуме', model: 'opus', effort: 'max', by: 'person' }, 'telegram-42')
  const c = core()
  const r = await handWords(sql, { file: 'k9page', title: 'Кнопка', part: 'сделай кнопку', kind: 'build', tg: '42' }, { env, fetchImpl: c.fetchImpl })
  // ✗ until 2026-12-22 only `by: person` travelled: the core, told no effort, built on high while the talk's note said max
  assert.deepEqual([r.route.effort, c.calls[0].body.by, c.calls[0].body.effort], ['max', 'person', 'max'])
  await startBuild(sql, { chat: 'k9page', text: 'go on', why: 'go', ...(await chosenEffort(sql, 'k9page')) }, { env, fetchImpl: c.fetchImpl })
  assert.deepEqual([c.calls[1].body.by, c.calls[1].body.effort], ['person', 'max'], 'a build that was stopped goes on with the effort they chose')
  const d = core()
  await handWords(fresh(), { file: 'k9page', part: 'сделай кнопку', kind: 'build' }, { env, fetchImpl: d.fetchImpl })
  assert.deepEqual([d.calls[0].body.by, 'effort' in d.calls[0].body], ['router', false], 'negative: nobody chose — the core\'s own default decides, no effort is sent')
  await startBuild(fresh(), { chat: 'k9page', text: 'x', by: 'router', effort: 'max' }, { env, fetchImpl: d.fetchImpl })
  await startBuild(fresh(), { chat: 'k9page', text: 'x', by: 'person', effort: 'ultra' }, { env, fetchImpl: d.fetchImpl })
  assert.deepEqual(d.calls.slice(1).map((x) => 'effort' in x.body), [false, false], 'negative: the router never raises a build, an unknown level is nobody\'s')
  assert.deepEqual(await chosenEffort(fresh(), 'k9page'), {}, 'negative: a matter with no choice — «go» says nothing of the effort')
})

test('983-5: the merge is asked until its end — the stages are told once, a silent moment of the core is no end', async () => {
  const run = (stage, seconds, round = 1) => ({ ok: true, running: {}, check: { state: 'running', stage, seconds, round } })
  const c = core([run('ready', 0), run('prebuild', 3), run('prebuild', 8), 'silent', run('build', 70), { ok: true, check: { ok: true, state: 'done', commit: 'abcdef1234', files: ['a', 'b'], seconds: 140 } }])
  const told = []
  const r = await mergeBuild({ env, fetchImpl: c.fetchImpl, pause: 1, onStage: (s) => told.push(s.stage) })
  assert.deepEqual([r.ok, told, c.calls[0].body, c.calls.slice(1).every((x) => x.method === 'GET')], [true, ['prebuild', 'build'], { action: 'merge' }, true])
  assert.match(mergeWords(r)[0], /^===BUILD_MERGED=== abcdef1 .*2 file\(s\).*«разверни»/)
  assert.match(mergeWords({ ok: true, already: true, commit: 'abcdef1234' })[0], /already/)
  const gone = await mergeBuild({ env, fetchImpl: core([run('ready', 0), { ok: true, running: null, check: { ok: true, state: 'none' } }]).fetchImpl, pause: 1 })
  assert.deepEqual([gone.ok, /started again/.test(gone.reason)], [false, true], 'the core was started again: the check is gone, not waited for for ever')
  const dead = await mergeBuild({ env, fetchImpl: core([run('ready', 0), 'silent']).fetchImpl, pause: 1, silence: 20 })
  assert.equal(dead.ok, false, 'a core that is silent for long is said')
  assert.deepEqual(await mergeBuild({ env, fetchImpl: core([{ ok: false, reason: 'no-build-runs' }]).fetchImpl, pause: 1 }), { ok: false, reason: 'no-build-runs' })
})

test('983-5: a red check in words — the reason, the files, the guard\'s own lines, the main code untouched', () => {
  const red = mergeWords({ ok: false, reason: 'prebuild-red', seconds: 64, lines: ['✗ a heading has raw classes'], log: '/d/check.log' })
  assert.match(red[0], /^===BUILD_NOT_MERGED=== the prebuild refused \(64 s\)\. The main code is as it was\.$/)
  assert.deepEqual(red.slice(1), ['  ✗ a heading has raw classes', 'the whole log: /d/check.log'])
  assert.deepEqual(mergeWords({ ok: false, reason: 'dirty-copy', files: ['page.ts'] }).slice(1), ['  page.ts'])
  assert.match(mergeWords({ ok: false, reason: 'a word nobody knows' })[0], /a word nobody knows/)
})

test('983-5: who runs, what runs, the stop; the task without Telegram answers in the talk; a main folder with a space is quoted', async () => {
  assert.deepEqual([roleOf({ FRACTERA_RUN_ROLE: 'build' }), roleOf({ FRACTERA_RUN_ROLE: 'root' }), roleOf({})], ['build', null, null])
  const c = core([{ ok: true, running: null, queue: [] }])
  assert.equal((await buildNow({ env, fetchImpl: c.fetchImpl })).running, null)
  await stopBuild('k9page', { env, fetchImpl: c.fetchImpl })
  assert.deepEqual(c.calls.map((x) => [x.method, x.body]), [['GET', null], ['POST', { action: 'stop', chat: 'k9page' }]])
  assert.equal((await buildNow({ env: {}, fetchImpl: c.fetchImpl })).ok, false, 'no key — nobody is asked')
  const local = buildTask({ chat: 'k9page', message: 'm1', part: 'x', main: '/Users/a b/el' })
  assert.ok(local.includes('npm --prefix "/Users/a b/el" run chat -- save --chat k9page') && !local.includes('projects -- reply'), local)
})
