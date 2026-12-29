// Run: node --test lib/chat/small-card.test.mjs  (npm run test:chat). What is dealt with stands small (core step 1016; Roma, 26 December 2026, Telegram 4778, 4779): the words of the small card, and the deed — whichever road
// it came by — taking the keys from the question and marking the bot's card. A real SQLite, a real calendar, the product's own moves; the negative stands beside each.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { finishOwed } from '../engine/hand.mjs'
import { pressed, said, stopMatter, work } from '../engine/loop.mjs'
import { addPlanned, leadAt, leadWaits, matterState } from '../engine/moves.mjs'
import { armCheck } from '../projects/birth.mjs'
import { keepChecks } from '../projects/clock.mjs'
import { closeFile, moveNext, placeNext, quietFile } from '../projects/next.mjs'
import { reminderDone } from '../projects/reminder-done.mjs'
import { keepQuestion } from '../projects/review.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables, getNode } from '../projects/threads.mjs'
import { smallCard, settledOf, stampOf } from './small-card.mjs'
import { ensureChatTables, loadChat, owedSmall, saveMessage } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dirs = [], day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), unix = (d) => Math.floor(d.getTime() / 1000)
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

test('the words are his: «Вы отметили это 25 дек, 11:45:22» on the clock of whoever reads; another year is said; a place it was moved to is never cut', () => {
  const at = Date.UTC(2026, 11, 25, 11, 45, 22), now = at + 1000, how = { lang: 'ru', zone: 'Atlantic/Canary', now }
  assert.deepEqual(smallCard({ title: ' Продукты\n на праздник ', at, picture: '/ru/x' }, how), { title: 'Продукты на праздник', line: 'Вы отметили это 25 дек, 11:45:22', aside: null, picture: '/ru/x', sign: null, href: null })
  assert.equal(smallCard({ title: 'x', at }, { ...how, zone: 'Asia/Tokyo' }).line, 'Вы отметили это 25 дек, 20:45:22')
  assert.equal(smallCard({ title: 'x', at }, { lang: 'en-US', zone: 'UTC', now }).line, 'You marked this 25 Dec, 11:45:22')
  assert.equal(stampOf(Date.UTC(2025, 4, 3, 8, 5, 9), how), '3 мая 2025, 09:05:09')
  assert.equal(smallCard({ title: 'x', at, to: Date.UTC(2026, 11, 28, 10) }, how).aside, '→ 28 дек, 10:00')
  assert.deepEqual([smallCard({ title: 'x', line: 'Время прошло', waits: true }).waits, 'waits' in smallCard({ title: 'x', at }, how)], [true, false], 'only what still waits says so')
  assert.deepEqual([settledOf({ at, did: 'closed' }), settledOf({ at, did: 'moved', to: now }), settledOf({ at: 0, did: 'closed' }), settledOf({ at, did: 'eaten' }), settledOf(null)], [{ at, did: 'closed', to: null }, { at, did: 'moved', to: now }, null, null, null])
})

/** An element with two matters; each has the morning question of 9:00 with its keys and a card of 8:30 in the bot's chat. */
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'small-card-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:')), w = { dir, sql, off: 0 }
  await ensureTables(sql); await ensureChatTables(sql)
  for (const [k, title, msg] of [['id', 'Продукты на праздник', 11], ['other', 'Кран на кухне', 12]]) {
    w[k] = (await addThread(sql, { project: 'home/repairs', title, text: title, at: unix(day(8, 8)) })).id
    await leadAt(sql, dir, w[k], { step: title, at: { start: '2031-06-12', time: '10:00' } }, { now: day(8, 9) })
    await saveMessage(sql, w[k], { role: 'assistant', parts: [{ type: 'text', text: 'Ответ' }], metadata: { via: 'telegram', author: 'agent', at: day(9, 8, 30).getTime(), tg: { chat: 7, msg }, card: true } })
    await keepQuestion(sql, { notice: 'a1b2c3d4', file: w[k], href: `/ru/tg/projects/home/repairs/${w[k]}`, lang: 'ru', at: day(9, 9).getTime() })
  }
  w.of = async (id) => { const { messages } = await loadChat(sql, id, { limit: 50 }), q = messages.find((m) => m.metadata.review), card = messages.find((m) => m.metadata.card); return { q: q.metadata.settled ?? null, keys: q.parts.some((p) => p.type === 'data-buttons'), text: q.parts[0].text, card: card.metadata.cardSettled ?? null } }
  return w
}
const NOW = day(9, 13, 25), at = NOW.getTime()
const io = { lang: 'ru', clock: () => NOW, think: async () => ({ ok: true, decision: { events: [], finish: true } }), run: async () => ({ ok: true }), say: async () => ({ ok: true }) }
const ROADS = {
  'his key «Закрыть»': [(w) => closeFile(w.sql, w.dir, w.id, 'Закрыто', NOW), 'closed'],
  'the agent\'s command after his words «это дело закончилось»': [(w) => matterState(w.sql, w.dir, w.id, 'done', 'готово', NOW), 'closed'],
  'the agent cancelled it': [(w) => matterState(w.sql, w.dir, w.id, 'cancelled', 'отменён', NOW), 'cancelled'],
  '«стоп»': [(w) => stopMatter(w.sql, w.dir, w.id, { id: 'said:s', text: 'стоп', now: NOW }), 'cancelled'],
  '«не напоминай»': [(w) => quietFile(w.sql, w.dir, w.id, '', NOW, 'ru'), 'quiet'],
  'his key «Отложить»': [(w) => moveNext(w.sql, w.dir, w.id, unix(day(12, 18)), 'Отложено', NOW), 'moved', day(12, 18).getTime()],
  'another hour by words': [(w) => leadAt(w.sql, w.dir, w.id, { step: 'Забрать торт', at: { start: '2031-06-11', time: '16:00' } }, { now: NOW }), 'moved', day(11, 16).getTime()],
  '«когда буду рядом»': [(w) => placeNext(w.sql, w.dir, w.id, { name: 'Mercadona', lat: 28.1, lon: -16.7, words: 'Купить торт', lang: 'ru' }, NOW), 'moved'],
}
for (const [road, [go, did, to]] of Object.entries(ROADS)) {
  test(`4778: ${road} — the question loses its keys, keeps its words, the bot's card is marked; the other matter waits as it did`, async () => {
    const w = await world(), before = await w.of(w.id), deed = { at, did, ...(to ? { to } : {}) }
    assert.deepEqual([before.q, before.keys, before.card], [null, true, null])
    await go(w)
    assert.deepEqual(await w.of(w.id), { q: deed, keys: false, text: before.text, card: deed })
    assert.deepEqual(await w.of(w.other), { q: null, keys: true, text: before.text, card: null }, 'negative: nobody spoke of it')
    assert.deepEqual((await owedSmall(w.sql)).map((m) => [m.chatId, m.metadata.tg.msg]), [[w.id, 11]], 'the bot owes one small card')
  })
}
test('«Выполнено» under the clock\'s own check closes the matter and settles its question', async () => {
  const w = await world()
  await quietFile(w.sql, w.dir, w.other, '', day(8, 10), 'ru')
  const s = await armCheck(w.sql, w.dir, await getNode(w.sql, w.id), day(9, 9, 30), null, { start: '2031-06-09', time: '12:00' })
  assert.equal((await w.of(w.id)).q, null, 'negative: a check of the code is nobody\'s deed')
  assert.equal((await reminderDone(w.sql, w.dir, { entry: s.id, since: unix(day(9, 12)), now: NOW })).did, 'file')
  assert.deepEqual((await w.of(w.id)).q, { at, did: 'closed' })
})
test('the planner\'s own question «закрываем?» answered «да» settles the secretary\'s too; its first question, with an hour of its own, settled nothing', async () => {
  const w = await world()
  await said(w.sql, w.dir, { id: 'm1', matter: w.id, text: 'Всё купил', now: day(9, 13) })
  await work(w.sql, w.dir, { ...io, clock: () => day(9, 13) })
  const [q] = await w.sql("SELECT id, kind, entry FROM tg_questions WHERE matter = ? AND state = 'open'", [w.id])
  assert.equal(q.kind, 'close'); assert.ok(readSchedule(w.dir).schedules.some((s) => s.id === q.entry && s.ask === q.id), 'it stands on the calendar')
  assert.deepEqual([(await w.of(w.id)).q, (await w.of(w.id)).keys], [null, true], 'negative: the hour of a question is nobody\'s deed')
  await pressed(w.sql, w.dir, { question: q.id, value: 'yes', now: NOW })
  assert.deepEqual((await w.of(w.id)).q, { at, did: 'closed' })
})
test('what is no deed changes nothing: an event beside, a word of the history, the safety line of the minute, a matter opened', async () => {
  const w = await world()
  await leadWaits(w.sql, w.dir, w.other, { step: 'Кран на кухне' }, { now: day(9, 10) }).catch(() => null)
  await matterState(w.sql, w.dir, w.id, 'open', 'снова в работе', day(9, 10))
  await keepChecks(w.sql, w.dir, day(9, 10, 1))
  assert.deepEqual([(await w.of(w.id)).q, (await w.of(w.id)).keys], [null, true])
  await addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Купить свечи' }, { now: day(9, 10, 2) })
  assert.deepEqual([(await w.of(w.id)).q, (await w.of(w.id)).keys], [null, true], 'an event with no hour names no hour')
})
test('the power goes off after the deed is kept and before the talk hears of it: the next minute finishes it, once', async () => {
  const w = await world(), real = w.sql
  let off = false
  w.sql = async (text, params) => { if (off && /^UPDATE chat_/.test(text)) throw new Error('the power is off'); return real(text, params) }
  const log = console.error; console.error = () => {}
  off = true; try { await closeFile(w.sql, w.dir, w.id, 'Закрыто', NOW) } finally { console.error = log }
  off = false
  const half = await (async () => { const s = w.sql; w.sql = real; const r = await w.of(w.id); w.sql = s; return r })()
  assert.deepEqual([(await getNode(real, w.id)).state, half.keys], ['done', true])
  assert.equal(await finishOwed(real, w.dir), 1)
  assert.deepEqual([(await w.of(w.id)).q, (await w.of(w.id)).keys, await finishOwed(real, w.dir)], [{ at, did: 'closed' }, false, 0])
})
