// 972-7: one matter — one card in the person's chat, the last one. The sweep on a fake Telegram (deleted, older than 48 hours, already
// gone, no network) and the agent's `reply` end to end in a child process with Telegram stubbed. Negatives: another matter's card, another
// person's chat, a plain message and the answers themselves stay; a card that did not go is tried again.
//   node lib/projects/one-card.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { lastCard, loadChat, standingCards } from '../chat/store.mjs'
import { leaveOneCard } from './one-card.mjs'
import { sqlOnFile } from './store.mjs'
import { keepReply, removeCard } from './telegram.mjs'
import { addThread, ensureTables } from './threads.mjs'
import { limit } from '../../scripts/proof-limit.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async (file = ':memory:') => { const sql = sqlOnFile(new Database(file)); await ensureTables(sql); return sql }
function data(allowFrom = ['42', '43']) {
  const dir = mkdtempSync(join(tmpdir(), 'onecard-'))
  const d = join(dir, 'data')
  mkdirSync(join(d, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(d, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(d, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom }))
  writeFileSync(join(d, 'domain.json'), JSON.stringify({ url: 'https://el.example.com' }))
  return { dir, env: { SERVICE_DATA_DIR: d } }
}
/** A fake Telegram: `answers[method]` — what it says (default ok), every call kept. */
function telegram(answers = {}) {
  const calls = []
  return { calls, fetchImpl: async (url, init) => {
    const method = String(url).split('/').at(-1), body = JSON.parse(init.body)
    calls.push({ method, ...body })
    const a = answers[method]
    if (a === 'network') throw new Error('ECONNRESET')
    return new Response(JSON.stringify(a ? { ok: false, description: a } : { ok: true, result: true }))
  } }
}
const card = (sql, file, msg, at, chat = '42') => keepReply(sql, { files: [file], chat, messageId: msg, text: `ответ ${msg}`, at, gist: 'суть', card: true })

test('the newest card stays, every earlier card of the same matter in the same chat is deleted once — and its answer stays in the talk', async () => {
  const sql = await fresh(), { env } = data(), tg = telegram()
  for (const [msg, at] of [[31, 1000], [33, 2000], [35, 3000]]) await card(sql, 'carfile1', msg, at)
  await card(sql, 'booklets1', 34, 2500)
  await card(sql, 'carfile1', 51, 2600, '43')
  await keepReply(sql, { files: ['carfile1'], chat: '42', messageId: 36, text: 'просто сообщение', at: 3100 })
  assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35 }, tg.fetchImpl), { deleted: 2, folded: 0, left: 0 })
  assert.deepEqual(tg.calls, [{ method: 'deleteMessage', chat_id: '42', message_id: 31 }, { method: 'deleteMessage', chat_id: '42', message_id: 33 }],
    'negative: the other matter\'s card 34, the other person\'s 51 and the plain message 36 are never touched')
  assert.deepEqual((await standingCards(sql, 'carfile1', 42)).map((m) => m.metadata.tg.msg), [35])
  assert.deepEqual((await loadChat(sql, 'carfile1')).messages.map((m) => m.parts[0].text), ['ответ 31', 'ответ 33', 'ответ 51', 'ответ 35', 'просто сообщение'], 'every answer is still in the talk')
  assert.equal((await lastCard(sql, 'carfile1')).metadata.tg.msg, 35, 'the cover is shown on the card that stands')
  assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35 }, tg.fetchImpl), { deleted: 0, folded: 0, left: 0 })
  assert.equal(tg.calls.length, 2, 'a card that went is never asked about again')
})

test('older than 48 hours Telegram does not delete — the card is folded: no buttons, «новая … ниже»; a message already gone is done', async () => {
  const sql = await fresh(), { env } = data()
  await card(sql, 'carfile1', 11, 1000)
  const old = telegram({ deleteMessage: "Bad Request: message can't be deleted for everyone" })
  assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35, lang: 'ru' }, old.fetchImpl), { deleted: 0, folded: 1, left: 0 })
  const fold = old.calls[1]
  assert.deepEqual([fold.method, fold.message_id, fold.caption, fold.reply_markup], ['editMessageCaption', 11, '⤵️ <i>Новая карточка этого дела — ниже</i>', undefined])
  await card(sql, 'carfile1', 12, 1100)
  const missing = telegram({ deleteMessage: 'Bad Request: message to delete not found' })
  assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35 }, missing.fetchImpl), { deleted: 1, folded: 0, left: 0 })
  assert.equal(missing.calls.length, 1, 'the person deleted it by hand — nothing to fold')
})

test('negative: no network, a stopped bot or a chat it never admitted — the card stays marked as standing and is tried with the next one', async () => {
  const sql = await fresh(), { env } = data(['42'])
  await card(sql, 'carfile1', 21, 1000)
  for (const said of ['network', 'Forbidden: bot was blocked by the user']) {
    assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35 }, telegram({ deleteMessage: said }).fetchImpl), { deleted: 0, folded: 0, left: 1 }, said)
  }
  assert.equal((await removeCard(env, { chat: '99', messageId: 1 }, telegram().fetchImpl)).how, null)
  const back = telegram()
  assert.deepEqual(await leaveOneCard(sql, env, { file: 'carfile1', chat: '42', keep: 35 }, back.fetchImpl), { deleted: 1, folded: 0, left: 0 })
  assert.equal(back.calls[0].message_id, 21)
})

test('end to end: two answers about one matter — two cards sent, the first one deleted after the second; another matter keeps its own', async () => {
  const { dir, env } = data()
  const log = join(dir, 'calls.jsonl'), stub = join(dir, 'stub.mjs')
  writeFileSync(log, '')
  writeFileSync(stub, `import { appendFileSync, readFileSync } from 'node:fs'
const LOG = ${JSON.stringify(log)}
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.telegram.org/')) return new Response('{}', { status: 404 })
  const method = String(url).split('/').at(-1)
  const n = readFileSync(LOG, 'utf8').split('\\n').filter((l) => l.includes('"sendPhoto"')).length
  const b = init.body instanceof FormData ? Object.fromEntries([...init.body].filter(([, v]) => typeof v === 'string')) : JSON.parse(init.body)
  appendFileSync(LOG, JSON.stringify({ method, chat: String(b.chat_id), msg: b.message_id ?? 100 + n, buttons: b.reply_markup ? JSON.parse(b.reply_markup).inline_keyboard[0].length : 0 }) + '\\n')
  return new Response(JSON.stringify({ ok: true, result: method === 'sendPhoto' ? { message_id: 100 + n } : true }))
}\n`)
  const full = { ...process.env, ...env, APP_DB_PATH: join(dir, 'app.db'), ELEMENT_DIR: join(dir, 'el'), REMOTE_DATA_URL: '', ELEMENT_KEY: '', SETTINGS_SECRET: '', NODE_DOMAIN_FILE: '', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }
  const sql = await fresh(full.APP_DB_PATH)
  const car = await addThread(sql, { project: 'car/service', title: 'Течёт красная жидкость', text: 'руль' })
  const booklets = await addThread(sql, { project: 'marketing/print', title: 'Буклеты', text: 'на пластике' })
  const reply = (id, text) => {
    const r = spawnSync(process.execPath, ['--import', pathToFileURL(stub).href, join(ROOT, 'scripts', 'projects.mjs'), 'reply', text, '--gist', text, '--chat', '42', '--open', id], { env: full, encoding: 'utf8', timeout: limit(90_000) })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    return r.stdout
  }
  assert.ok(!/earlier card/.test(reply(car.id, 'Похоже на ГУР')))
  reply(booklets.id, 'Восемь вопросов типографии')
  const second = reply(car.id, 'Решение верное: на эвакуаторе')
  assert.match(second, /the matter's card · card 102 .* · 1 earlier card\(s\) of it gone/)
  assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n').map((l) => { const c = JSON.parse(l); return `${c.method} ${c.chat}/${c.msg}` }),
    ['sendPhoto 42/100', 'sendPhoto 42/101', 'sendPhoto 42/102', 'deleteMessage 42/100'], 'the new card first, then the old one; the booklets\' 101 stays')
})
