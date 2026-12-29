// Samples of the morning review's one question (node step 989-14; npm run test:projects): which entry each matter's tap closes it by,
// the body the core's notice door takes, and what the core's answer means. A real SQLite in memory, a fake fetch. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { getNode, addThread, ensureTables, setNext, setState } from './threads.mjs'
import { planCheck, planNext } from './clock.mjs'
import { askBody, askCore, askPlan, askQuestion, filesForAsk, settleCore } from './ask.mjs'
import { readFileSync } from 'node:fs'
import { VALUE_FLAGS, plainOf } from './args.mjs'
import { parseAt } from '../cron/pen.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'telegram-message', 'agent-task']
const minute = (days, hhmm) => { const d = new Date(Date.now() + days * 86_400_000); const p = (n) => String(n).padStart(2, '0'); return parseAt(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${hhmm}`) }
const ctx = { events: EVENTS, now: new Date(Date.now() - 3 * 86_400_000) }

test('each matter is asked by its latest check that is on, else by its next entry; closed and quiet ones are left out', async () => {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  const plan = { repeatsPaused: false, schedules: [] }
  const box = await addThread(sql, { project: 'home/upkeep', title: 'Ремонт выдвижного ящика', text: 'Сломался' })
  const old = planCheck(plan, box, { at: minute(-2, '10:00'), check: 0 }, ctx).entry
  const fresh = planCheck(plan, box, { at: minute(1, '10:00'), check: 1, drop: false }, { events: EVENTS }).entry
  fresh.saidAt = new Date(Date.now() + 1000).toISOString()
  const tap = await addThread(sql, { project: 'home/upkeep', title: 'Заменить кран', text: 'Течёт' })
  const nx = await planNext(plan, await getNode(sql, tap.id), { step: 'Позвонить сантехнику', at: minute(1, '13:00') }, { events: EVENTS })
  await setNext(sql, tap.id, { step: 'Позвонить сантехнику', entry: nx.entry.id })
  const done = await addThread(sql, { project: 'home/upkeep', title: 'Купить лампы', text: 'Купить' })
  await setState(sql, done.id, 'done', 'куплены')
  const files = await filesForAsk(sql, plan, [box.id, tap.id, done.id, box.id, 'mxnosuchfile0000'], 'ru')
  assert.deepEqual(files.map((f) => [f.thread, f.entry]), [[box.id, fresh.id], [tap.id, nx.entry.id]])
  assert.notEqual(files[0].entry, old.id, 'the latest check, not the one that fired')
  assert.equal(files[0].href, `/ru/tg/projects/home/upkeep/${box.id}`)
})

test('993-2: a matter left out comes back with why — closed, quiet, no time, not found; the card keeps only the ones it can ask', async () => {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  const plan = { repeatsPaused: false, schedules: [] }
  const box = await addThread(sql, { project: 'home/upkeep', title: 'Ремонт выдвижного ящика', text: 'Сломался' })
  planCheck(plan, box, { at: minute(1, '10:00'), check: 0 }, { events: EVENTS })
  const tap = await addThread(sql, { project: 'home/upkeep', title: 'Заменить главный кран', text: 'Течёт' })
  await setState(sql, tap.id, 'waiting', 'не напоминай') // quiet: waiting with no next entry (clock.mjs isQuiet)
  const lamp = await addThread(sql, { project: 'home/upkeep', title: 'Купить лампы', text: 'Купить' })
  await setState(sql, lamp.id, 'done', 'куплены')
  const bare = await addThread(sql, { project: 'home/upkeep', title: 'Без времени', text: 'x' })
  const { files, dropped } = await askPlan(sql, plan, [box.id, tap.id, lamp.id, bare.id, 'mxnosuchfile0000'], 'ru')
  assert.deepEqual(files.map((f) => f.thread), [box.id])
  assert.deepEqual(dropped.map((d) => [d.title, d.why]), [['Заменить главный кран', 'quiet'], ['Купить лампы', 'closed'], ['Без времени', 'no-time'], [null, 'not-found']])
  assert.deepEqual((await filesForAsk(sql, plan, [box.id, tap.id], 'ru')).map((f) => f.thread), [box.id], 'the old call gives the same files')
})

test('993-2: the question is the code\'s, by the number of buttons — never «два» over one button', () => {
  assert.equal(askQuestion(1, 'ru'), 'Это дело ещё живо?')
  assert.equal(askQuestion(2, 'ru'), 'Эти два дела ещё живы?')
  assert.equal(askQuestion(4, 'ru'), 'Эти четыре дела ещё живы?')
  assert.equal(askQuestion(5, 'ru'), 'Эти 5 дел ещё живы?')
  assert.equal(askQuestion(1, 'en'), 'Is this matter still alive?')
  assert.equal(askQuestion(3, 'en-GB'), 'Are these three matters still alive?')
  assert.equal(askQuestion(2, 'es'), 'Are these two matters still alive?', 'another language gets English')
  assert.ok(!/два/.test(askQuestion(1, 'ru')), 'negative: one matter is never «два»')
})

test('993-2: the ids of `ask --file` never stay among the words of the question', () => {
  const rest = ['Эти', 'два', 'дела', 'ещё', 'живы?', '--file', 'mxrfznot60536553', '--file', 'mxpdvinxf903a71f']
  assert.deepEqual(plainOf(rest), ['Эти', 'два', 'дела', 'ещё', 'живы?'])
  const before = new Set([...VALUE_FLAGS].filter((f) => f !== '--file'))
  assert.ok(plainOf(rest, before).includes('mxrfznot60536553'), 'negative control: without --file among the value flags the id leaks (the defect of 13:57)')
})

test('every flag whose value `npm run projects` reads is a value flag', () => {
  const src = readFileSync(new URL('../../scripts/projects.mjs', import.meta.url), 'utf8')
  const read = [...new Set([...src.matchAll(/\b(?:one|many)\('([a-z-]+)'\)/g)].map((m) => `--${m[1]}`))]
  assert.ok(read.length > 30, 'the command is really read')
  assert.deepEqual(read.filter((f) => !VALUE_FLAGS.has(f)), [], 'a flag missing here leaves its value among the plain words')
  const rest = ['m1', '--from', 'трактор', '--to', 'Fractera']
  assert.deepEqual(plainOf(rest), ['m1'])
  assert.ok(plainOf(rest, new Set([...VALUE_FLAGS].filter((f) => f !== '--from'))).includes('трактор'), 'negative control: the defect of kub97')
})

test('the body: the question for the own card (no overdue line — ask), the titles for the main chat, never a second own copy', () => {
  const b = askBody({ from: 'kub97', question: 'Похоже, давно сделаны — закрыть?', files: [{ thread: 't', entry: 'e', step: null, title: 'Ремонт ящика', href: '/ru/tg/projects/home/upkeep/t' }] })
  assert.equal(b.ownBot, false)
  assert.equal(b.own.ask, true)
  assert.equal(b.own.text, 'Похоже, давно сделаны — закрыть?')
  assert.equal(b.text, 'Похоже, давно сделаны — закрыть?\n• «Ремонт ящика»')
  assert.ok(askBody({ from: 'k', question: 'я'.repeat(2000), files: [] }).text.length <= 1500)
})

test('the core\'s answer: own counted → delivered; an older core → own null; no core → not ok', async () => {
  const coreEnv = { SETTINGS_SECRET: 'kub97.mac', ARCHITECT_URL: 'http://127.0.0.1:24680' }
  const answer = (json, status = 200) => async () => ({ status, json: async () => json })
  const files = [{ thread: 't', entry: 'e', step: null, title: 'Т', href: '/ru/tg/projects/home/upkeep/t' }]
  const base = { from: 'kub97', question: 'Закрыть?', files }
  const ok = await askCore(base, { env: coreEnv, fetchImpl: answer({ ok: true, sent: 1, own: 1, detail: 'sent' }) })
  assert.equal(ok.own, 1)
  assert.equal(ok.ok, true)
  // NEGATIVE: no node key → nothing is sent at all
  assert.equal((await askCore(base, { env: { ARCHITECT_URL: 'http://127.0.0.1:24680' }, fetchImpl: answer({ ok: true, own: 1 }) })).own, null)
  assert.equal((await askCore(base, { env: coreEnv, fetchImpl: answer({ ok: true, sent: 1 }) })).own, null)
  const down = await askCore(base, { env: coreEnv, fetchImpl: async () => { throw new Error('ECONNREFUSED') } })
  assert.equal(down.ok, false)
  assert.equal(down.own, null)
})

test('990-3 settleCore: the core\'s notice door gets { from, settle } with the node key; a bad id, no key or a silent core send nothing', async () => {
  const coreEnv = { SETTINGS_SECRET: 'kub97.mac', ARCHITECT_URL: 'http://127.0.0.1:24680' }
  const calls = []
  const spy = (json, status = 200) => async (url, init) => { calls.push({ url, body: JSON.parse(init.body), key: init.headers['x-node-key'] }); return { status, json: async () => json } }
  const ok = await settleCore({ from: 'kub97', notice: 'n7' }, { env: coreEnv, fetchImpl: spy({ ok: true, settled: 1 }) })
  assert.deepEqual([ok.ok, ok.settled], [true, 1])
  assert.deepEqual(calls[0], { url: 'http://127.0.0.1:24680/api/node/notice', body: { from: 'kub97', settle: 'n7' }, key: 'kub97.mac' })
  // NEGATIVE
  assert.equal((await settleCore({ from: 'kub97', notice: 'bad id!' }, { env: coreEnv, fetchImpl: spy({ ok: true }) })).ok, false)
  assert.equal((await settleCore({ from: 'kub97', notice: 'n7' }, { env: { ARCHITECT_URL: 'http://127.0.0.1:24680' }, fetchImpl: spy({ ok: true }) })).ok, false)
  assert.equal(calls.length, 1, 'only the good call reached the core')
  const down = await settleCore({ from: 'kub97', notice: 'n7' }, { env: coreEnv, fetchImpl: async () => { throw new Error('ECONNREFUSED') } })
  assert.equal(down.ok, false)
})
