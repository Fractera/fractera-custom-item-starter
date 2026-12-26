// Core step 1016 (Roma, 26 December 2026, Telegram 4778, 4779): what is dealt with stands small in the bot's chat too. A real SQLite, the product's own closing, a fake Telegram that keeps every call. The thin card is drawn for real:
// its size is the iPhone's lowest photo, its words never touch the edge, its corner is free for Telegram's hour. Negatives: another matter, an open one, another person's chat, a build at work.   node lib/projects/small-in-bot.test.mjs
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { getMessage, owedSmall } from '../chat/store.mjs'
import { saveSchedule } from '../cron/pen.mjs'
import { leadAt } from '../engine/moves.mjs'
import { renderStrip, STRIP_HEIGHT, STRIP_WIDTH } from '../snippet/strip.mjs'
import { closeFile, moveNext } from './next.mjs'
import { leaveOneCard } from './one-card.mjs'
import { A_TURN, settleOver, smallInBot } from './small-in-bot.mjs'
import { sqlOnFile } from './store.mjs'
import { keepReply } from './telegram.mjs'
import { addThread, ensureTables } from './threads.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), Database = createRequire(import.meta.url)('better-sqlite3'), dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), unix = (d) => Math.floor(d.getTime() / 1000)

async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'small-in-bot-')), data = join(dir, 'data')
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true }); mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  writeFileSync(join(data, 'channel', 'telegram', 'zone.json'), JSON.stringify({ tz: 'UTC' }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:')), calls = [], w = { dir, sql, calls, answer: null }
  await ensureTables(sql)
  w.at = { env: { SERVICE_DATA_DIR: data }, root: ROOT, lang: 'ru' }
  w.fetchImpl = async (url, init) => {
    const form = init.body instanceof FormData, body = form ? Object.fromEntries(init.body.entries()) : JSON.parse(init.body), method = String(url).split('/').at(-1), a = typeof w.answer === 'function' ? w.answer(method) : w.answer
    calls.push({ method, form, ...body })
    if (a === 'network') throw new Error('ECONNRESET')
    return new Response(JSON.stringify(a ? { ok: false, description: a } : { ok: true, result: true }))
  }
  w.turn = () => smallInBot(sql, w.at, w.fetchImpl)
  w.matter = async (title) => { const { id } = await addThread(sql, { project: 'home/repairs', title, text: title, at: unix(day(8, 8)) }); await leadAt(sql, dir, id, { step: title, at: { start: '2031-06-12', time: '10:00' } }, { now: day(8, 9) }); return id }
  w.card = (id, msg, more = {}) => keepReply(sql, { files: [id], chat: '42', messageId: msg, text: `ответ ${msg}`, at: day(9, 9).getTime(), gist: 'суть', card: true, ...more })
  return w
}

test('4778: the photo of the finished matter gives way to its thin one, in its place: no words, no keys; once; the matter that goes on keeps its big card', async () => {
  const w = await world(), done = await w.matter('Продукты на праздник'), open = await w.matter('Кран на кухне')
  await w.card(done, 31); await w.card(open, 32)
  assert.deepEqual([await w.turn(), w.calls.length], [{ small: 0, left: 0 }, 0], 'negative: nobody dealt with anything')
  await closeFile(w.sql, w.dir, done, 'Закрыто', day(9, 13, 25))
  assert.deepEqual(await w.turn(), { small: 1, left: 0 })
  const [c] = w.calls, photo = Buffer.from(await c.card.arrayBuffer()), { width, height, format } = await sharp(photo).metadata()
  assert.deepEqual([w.calls.length, c.method, c.chat_id, c.message_id, JSON.parse(c.media), JSON.parse(c.reply_markup), width, height, format], [1, 'editMessageMedia', '42', '31', { type: 'photo', media: 'attach://card' }, { inline_keyboard: [] }, 1200, 296, 'png'])
  assert.deepEqual([await w.turn(), w.calls.length], [{ small: 0, left: 0 }, 1], 'never a second time')
})
test('a question of plain words becomes two lines with no keys; another person\'s chat is never touched', async () => {
  const w = await world(), id = await w.matter('Кран & <кухня>'), ask = (msg, chat) => keepReply(w.sql, { files: [id], chat, messageId: msg, text: 'Запомнить это место?', at: day(9, 9).getTime(), rows: [[{ label: '📍 Да', href: '/ru/tg/place/x' }]], ask: `placeask${msg}` })
  await ask(40, '42'); await ask(41, '43')
  const at = day(9, 13, 25); await closeFile(w.sql, w.dir, id, 'Закрыто', at)
  assert.deepEqual(await w.turn(), { small: 1, left: 0 })
  assert.deepEqual(w.calls.map((c) => [c.method, c.chat_id, c.message_id, c.parse_mode, c.reply_markup]), [['editMessageText', '42', 40, 'HTML', { inline_keyboard: [] }]])
  assert.match(w.calls[0].text, /^<b>Кран &amp; &lt;кухня&gt;<\/b>\nВы отметили это \d+ июн( \d{4})?, \d\d:25:00$/)
  assert.deepEqual(await owedSmall(w.sql), [], 'the chat this bot never admitted is not asked about again')
})
test('nobody answered — it is asked again; Telegram says it is gone or may not be changed — never again', async () => {
  for (const [answer, turn, again] of [['network', { small: 0, left: 1 }, 1], ['Too Many Requests: retry after 5', { small: 0, left: 1 }, 1], ['Bad Request: message to edit not found', { small: 0, left: 0 }, 0], ['Bad Request: message can\'t be edited', { small: 0, left: 0 }, 0], ['Bad Request: message is not modified', { small: 1, left: 0 }, 0]]) {
    const w = await world(), id = await w.matter('Кран'); await w.card(id, 31); await closeFile(w.sql, w.dir, id, 'x', day(9, 13))
    w.answer = answer
    assert.deepEqual([await w.turn(), (await owedSmall(w.sql)).length], [turn, again], answer)
  }
})
test('an old chat is made thin a few cards a turn, the newest first; the matters closed before the deed was kept are found by their state, and their own hour is said', async () => {
  const w = await world()
  for (let i = 0; i < A_TURN + 2; i++) { const id = await w.matter(`Дело ${i}`); await w.card(id, 50 + i, { at: day(9, 9, i).getTime() }); await closeFile(w.sql, w.dir, id, 'x', day(9, 14)) }
  // as an older template left them: closed, and the talk knows nothing of it
  await w.sql("UPDATE chat_messages SET metadata = json_remove(metadata, '$.cardSettled')", [])
  assert.deepEqual(await w.turn(), { small: 0, left: 0 })
  assert.equal(await settleOver(w.sql), A_TURN + 2); assert.equal(await settleOver(w.sql), 0, 'once')
  assert.deepEqual([await w.turn(), w.calls.map((c) => Number(c.message_id))], [{ small: A_TURN, left: 0 }, [56, 55, 54, 53, 52]])
  assert.deepEqual(await w.turn(), { small: 2, left: 0 })
  const [m] = await w.sql('SELECT id FROM chat_messages WHERE tg_msg = 50', [])
  assert.deepEqual((await getMessage(w.sql, m.id)).metadata.cardSettled, { at: day(9, 14).getTime() + 999, did: 'closed' })
})
test('another hour never folds the card of a build: it moves, or waits for «Выложить»; the end of the matter folds it too', async () => {
  const w = await world(), id = await w.matter('Калькулятор'); await w.card(id, 31)
  await w.sql("UPDATE chat_messages SET metadata = json_set(metadata, '$.build', json('{\"state\":\"done\"}'))", [])
  await moveNext(w.sql, w.dir, id, unix(day(12, 18)), 'Позже', day(9, 10))
  assert.deepEqual(await owedSmall(w.sql), [])
  await closeFile(w.sql, w.dir, id, 'x', day(9, 14))
  assert.equal((await owedSmall(w.sql)).length, 1)
})
test('972-7 and 4778: a card too old to be deleted becomes the thin one that says where the new card is; with no picture to be drawn — its words, as before', async () => {
  const w = await world(), id = await w.matter('Кран'); await w.card(id, 31); await w.card(id, 35, { at: day(9, 10).getTime() })
  w.answer = (method) => (method === 'deleteMessage' ? 'Bad Request: message can\'t be deleted for everyone' : null)
  assert.deepEqual(await leaveOneCard(w.sql, w.at.env, { file: id, chat: '42', keep: 35, lang: 'ru', root: ROOT }, w.fetchImpl), { deleted: 0, folded: 1, left: 0 })
  assert.deepEqual(w.calls.map((c) => c.method), ['deleteMessage', 'editMessageMedia'])
  const v = await world(), other = await v.matter('Кран'); await v.card(other, 31); await v.card(other, 35, { at: day(9, 10).getTime() }); v.answer = w.answer
  assert.deepEqual(await leaveOneCard(v.sql, v.at.env, { file: other, chat: '42', keep: 35, lang: 'ru', root: join(v.dir, 'nowhere') }, v.fetchImpl), { deleted: 0, folded: 1, left: 0 })
  assert.deepEqual(v.calls.map((c) => c.method), ['deleteMessage', 'editMessageCaption'])
})
test('the thin card: exactly what an iPhone draws lowest (300×74 points); a long name is cut before the edge; the corner of Telegram\'s hour is free', async () => {
  assert.equal(STRIP_WIDTH / STRIP_HEIGHT, 1200 / 296); assert.ok(300 * STRIP_HEIGHT / STRIP_WIDTH >= 74 && STRIP_WIDTH / STRIP_HEIGHT <= 20)
  const red = await sharp({ create: { width: 480, height: 630, channels: 3, background: '#ff0000' } }).png().toBuffer()
  const png = await renderStrip({ title: 'Найти мастера, который починит скрипящий ящик комода', line: 'Вы отметили это 25 дек, 11:45:22', aside: '→ понедельник, 28 декабря 2026 года, 10:00', picture: red, root: ROOT })
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true }), px = (x, y) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)], back = px(STRIP_WIDTH - 1, 0).join()
  const inked = (x0, y0, x1, y1) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (px(x, y).join() !== back) n++; return n }
  assert.ok(px(10, 10)[0] > 240, 'the cover stands on the left'); assert.ok(px(STRIP_HEIGHT + 4, 10).join() === back)
  assert.ok(inked(STRIP_HEIGHT + 30, 30, STRIP_WIDTH - 41, 190) > 5000, 'the words are there')
  assert.equal(inked(STRIP_WIDTH - 36, 0, STRIP_WIDTH, STRIP_HEIGHT), 0, 'nothing touches the edge')
  assert.equal(inked(STRIP_WIDTH - 210, 200, STRIP_WIDTH, STRIP_HEIGHT), 0, 'nothing under the hour of the message')
})
