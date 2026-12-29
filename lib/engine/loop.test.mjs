// Samples of the loop (core step 1011-3; npm run test:loop): a real SQLite, a real calendar file, a head that answers by the script. His own phrase of 24 December goes its whole way — words → «где?» → words →
// the hour → «получилось?» → «закрыть?» — and the power goes off at every write. Then what must never go wrong: the account's limit, a wrong form, «стоп» while a thought is on its
// way, the day's cap, the night, an older core. The negative stands beside each.   SHARD=1/3 — a third of the stops (three processes at once are three times faster).
import { confirmClock, personDir } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import fs, { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { keepChecks, minuteText, togetherAtMinute } from '../projects/clock.mjs'
import { moveNext, quietFile } from '../projects/next.mjs'
import { reminderDone } from '../projects/reminder-done.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables, getNode } from '../projects/threads.mjs'
import { finishOwed } from './hand.mjs'
import { CAP, clockCame, pressed, said, stopMatter, work } from './loop.mjs'
import { askCorePack, soundLetter, soundPlan } from './think.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dirs = [], day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), unix = (d) => Math.floor(d.getTime() / 1000)
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
class PowerOff extends Error {}
const [SHARD, OF] = (process.env.SHARD ?? '1/1').split('/').map(Number)

const FORMS = {
  'Сегодня до обеда закупить продукты на праздник': { events: [{ title: 'Закупить продукты', what: 'errand', day: '2031-06-09', not_after: '13:00', place: 'not stated' }], ask: { about: 'where', text: 'Где закупаем?', options: ['Mercadona', 'Lidl'] }, finish: false },
  'В Меркадоне в 10:50, минут на 50': { events: [{ title: 'Закупить продукты', what: 'errand', day: '2031-06-09', at: '10:50', minutes: 50, place: 'Mercadona' }], finish: false },
  'Спасибо!': { events: [], finish: false },
  'Три магазина': { events: ['Леруа', 'Икея', 'Декатлон'].map((t, i) => ({ title: t, what: 'errand', day: '2031-06-10', at: `1${i}:00`, minutes: 30, place: t })), finish: false },
}
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'loop-test-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const plain = sqlOnFile(new Database(':memory:')), w = { dir, plain, writes: 0, off: [], shown: [], thoughts: 0, runs: 0, now: day(9, 9) }
  await ensureTables(plain)
  w.tick = () => { if (w.off.includes(++w.writes)) throw new PowerOff('the power is off') }
  w.sql = async (text, params) => { if (!/^\s*(select|with|pragma)\b/i.test(text)) w.tick(); return plain(text, params) }
  w.id = (await addThread(plain, { project: 'home/repairs', title: 'Продукты на праздник', text: 'Скоро праздник', at: unix(day(9, 8)) })).id
  w.think = async (_pack, input) => { w.thoughts += 1; const said = /the person said: «([^]*)»$/.exec(input)[1]; return { ok: true, decision: FORMS[said] } }
  w.io = { lang: 'ru', clock: () => w.now, think: (...a) => w.think(...a), run: async () => { w.runs += 1; return { ok: true } }, say: async (list) => { w.shown.push(list.map((x) => x.q.text)); return { ok: true } } }
  w.say = (id, text) => said(w.sql, w.dir, { id, matter: w.id, text, now: w.now })
  w.work = () => work(w.sql, w.dir, w.io)
  w.open = async () => (await plain("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open'", [w.id]))
  w.events = async () => (await plain('SELECT * FROM tg_events WHERE matter = ? ORDER BY rowid', [w.id])).map((e) => [e.title, e.state])
  w.press = async (value) => pressed(w.sql, w.dir, { question: (w.last = (await w.open())[0]?.id ?? w.last), value, now: w.now })
  return w
}
let calendarWrite = null
const rename = fs.renameSync
fs.renameSync = (from, to) => { if (String(to).endsWith('cron.json')) calendarWrite?.(); return rename(from, to) }
syncBuiltinESMExports()
after(() => { fs.renameSync = rename; syncBuiltinESMExports() })

const ring = async (w) => { for (const s of readSchedule(w.dir).schedules.filter((x) => x.time === '10:50')) await togetherAtMinute(w.sql, w.dir, [s], async () => ({ ok: true, detail: 'sent' }), day(9, 10, 50)) }
const WAY = [
  [day(9, 9), async (w) => { await w.say('m1', 'Сегодня до обеда закупить продукты на праздник'); await w.work() }],
  [day(9, 9, 10), async (w) => { await w.say('m2', 'В Меркадоне в 10:50, минут на 50'); await w.work() }],
  [day(9, 10, 50), ring], // apart from the safety line: the clock swallows a base that failed, a real stop does not go on to the next line
  [day(9, 10, 50), (w) => keepChecks(w.sql, w.dir, w.now)],
  [day(9, 11, 41), (w) => w.work()],
  [day(9, 11, 42), async (w) => { await pressed(w.sql, w.dir, { question: w.done ??= (await w.open())[0].id, value: 'yes', now: w.now }); await w.work() }],
  [day(9, 11, 50), async (w) => pressed(w.sql, w.dir, { question: w.close ??= (await w.open())[0].id, value: 'yes', now: w.now })],
]
async function shape(w) {
  const file = await getNode(w.plain, w.id), rows = (q) => w.plain(q, [w.id])
  return JSON.stringify({ state: file.state, step: file.next_step, calendar: readSchedule(w.dir).schedules.map((s) => [s.name, s.start, s.time, s.enabled, s.check ?? null, Boolean(s.ask)]),
    events: await w.events(), questions: (await rows('SELECT * FROM tg_questions WHERE matter = ? ORDER BY rowid')).map((q) => [q.kind, q.text, q.state, q.answer, q.shown > 0]),
    records: (await rows('SELECT kind, text FROM tg_thread_events WHERE thread = ? ORDER BY rowid')).map((r) => [r.kind, r.text]) }, null, 1)
}
/** The way with the power off at these writes; a thinker that died leaves its lease — the next one comes two minutes later. */
async function walk(off) {
  const w = await world()
  w.off = off
  calendarWrite = () => w.tick()
  let stops = 0
  try {
    for (const [at, go] of WAY) {
      w.now = at
      for (;;) {
        const before = w.writes
        const died = await go(w).then(() => w.off.some((n) => n > before && n <= w.writes), (e) => { if (!(e instanceof PowerOff)) throw e; return true })
        if (!died) break
        stops += 1
        w.now = new Date(w.now.getTime() + 125_000)
        for (;;) { try { await finishOwed(w.sql, w.dir); break } catch (e) { if (!(e instanceof PowerOff)) throw e; stops += 1 } }
      }
    }
    return { end: await shape(w), writes: w.writes, stops, w, owed: (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length }
  } finally { calendarWrite = null }
}

test('his phrase of 24 December goes its whole way: where → the hour → did it work out → close; and the power goes off at every write', async (t) => {
  t.mock.method(console, 'error', () => {})
  const whole = await walk([])
  assert.deepEqual(whole.w.shown, [['Где закупаем?'], ['Получилось? «Закупить продукты»'], ['Всё сделано. Закрыть дело?']])
  const end = JSON.parse(whole.end)
  assert.deepEqual([end.state, end.events, whole.owed, whole.w.thoughts], ['done', [['Закупить продукты', 'done']], 0, 2])
  assert.deepEqual(end.questions.map((q) => [q[0], q[2], q[3]]), [['where', 'answered', 'В Меркадоне в 10:50, минут на 50'], ['done', 'answered', 'yes'], ['close', 'answered', 'yes']])
  let n = 0
  for (let k = SHARD; k <= whole.writes; k += OF) { const r = await walk([k]); assert.equal(r.end, whole.end, `the power off at write ${k}`); assert.ok(r.stops > 0); assert.equal(r.owed, 0); assert.ok(r.w.thoughts <= 3); n += 1 }
  for (let i = SHARD; i <= 60; i += OF) { const a = 1 + (i * 7919) % whole.writes, b = a + 1 + (i * 104729) % 12; assert.equal((await walk([a, b])).end, whole.end, `the power off at writes ${a} and ${b}`); n += 1 }
  t.diagnostic(`${whole.writes} writes, ${n} stops of this shard come to the same end`)
})

test('after every fact of his way something holds the matter, or it is closed', async () => {
  const w = await world()
  for (const [at, go] of WAY) {
    w.now = at; await go(w)
    const file = await getNode(w.plain, w.id), s = readSchedule(w.dir).schedules.find((x) => x.id === file.next_entry)
    assert.ok(file.state === 'done' || (await w.open()).length || (s && !s.check && at <= day(9, 10, 50)), `${at.toTimeString().slice(0, 5)} — nothing holds the matter`)
  }
})

test('what the event is: its bounds, its length and place stand on it; «not stated» is nothing; the question holds the matter on the calendar', async () => {
  const w = await world()
  await WAY[0][1](w)
  let [ev] = await w.plain('SELECT * FROM tg_events', [])
  assert.deepEqual([ev.day, ev.not_after, ev.entry, ev.place, ev.what, ev.lead], ['2031-06-09', '13:00', null, null, 'errand', 1])
  const [q] = await w.open(), s = readSchedule(w.dir).schedules.find((x) => x.ask === q.id)
  assert.deepEqual([s.start, s.time, s.check, s.message, (await getNode(w.plain, w.id)).next_entry], ['2031-06-10', '10:00', 1, 'Где закупаем?', s.id])
  assert.equal(minuteText([{ s, title: 'Продукты', link: null }], 'ru').own, '⏰ Где закупаем?', 'a question carries no «not relevant any more» of a reminder')
  assert.deepEqual(JSON.parse(q.buttons), [['say', 'Mercadona'], ['say', 'Lidl'], ['words', 'Напишу']])
  w.now = day(9, 9, 10); await WAY[1][1](w);
  [ev] = await w.plain('SELECT * FROM tg_events', [])
  assert.deepEqual([ev.minutes, JSON.parse(ev.place).name, ev.asks, (await w.plain('SELECT * FROM tg_events', [])).length], [50, 'Mercadona', 1, 1])
  assert.deepEqual(readSchedule(w.dir).schedules.map((x) => [x.start, x.time, x.ask ?? null]), [['2031-06-09', '10:50', null]], 'the answered question left the calendar')
})

test('a question nobody answered comes again after 1, 3, 7 and 30 days, by one message of its minute; answered — it rings no more', async () => {
  const w = await world()
  await WAY[0][1](w)
  const days = []
  for (let d = 10; d <= 60; d++) {
    const now = new Date(2031, 5, d, 10), due = readSchedule(w.dir).schedules.filter((s) => s.ask && s.start === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`)
    if (!due.length) continue
    const r = await togetherAtMinute(w.sql, w.dir, due, async (list) => { days.push([d - 9, list[0].s.message]); return { ok: true, detail: 'sent' } }, now)
    assert.equal(r.get(due[0].id).ok, true)
    await keepChecks(w.sql, w.dir, now)
  }
  assert.deepEqual(days, [[1, 'Где закупаем?'], [4, 'Где закупаем?'], [11, 'Где закупаем?'], [41, 'Где закупаем?']])
  w.now = new Date(2031, 7, 9, 12)
  const s = readSchedule(w.dir).schedules.findLast((x) => x.ask)
  await moveNext(w.sql, w.dir, w.id, unix(new Date(2031, 7, 10, 12)), 'Другое время', w.now)
  await quietFile(w.sql, w.dir, w.id, 'не напоминай', w.now)
  assert.equal((await w.open()).length, 0)
  assert.match((await togetherAtMinute(w.sql, w.dir, [s], async () => ({ ok: true }), new Date(2031, 7, 20, 10))).get(s.id).detail, /answered already/)
})

test('a word that is nothing to do changes nothing; «Выполнено» under the reminder answers the question that waits for the end', async () => {
  const w = await world()
  await WAY[0][1](w)
  w.now = day(9, 9, 5); await w.say('t', 'Спасибо!'); await w.work()
  assert.deepEqual((await w.open()).map((q) => q.kind), ['where'])
  w.now = day(9, 9, 10); await WAY[1][1](w)
  w.now = day(9, 10, 50); await WAY[2][1](w); await WAY[3][1](w)
  assert.deepEqual((await w.open()).map((q) => [q.kind, q.shown, q.show_at]), [['done', 0, unix(day(9, 11, 40))]], 'asked at its end, not at its beginning')
  await w.work()
  assert.equal(w.shown.length, 1, 'and not shown before it')
  const own = readSchedule(w.dir).schedules.find((s) => s.time === '10:50')
  w.now = day(9, 11, 20)
  await reminderDone(w.sql, w.dir, { entry: own.id, since: unix(day(9, 10, 50)), lang: 'ru', now: w.now })
  assert.deepEqual([await w.events(), (await w.open()).filter((q) => q.kind === 'done').length], [[['Закупить продукты', 'done']], 0])
})

test('«Нет» under «Получилось?» — the event waits for another hour and code asks when; three places are three events', async () => {
  const w = await world()
  for (const [at, go] of WAY.slice(0, 5)) { w.now = at; await go(w) }
  w.now = day(9, 11, 42)
  assert.deepEqual(await w.press('no'), { ok: true, held: 'question' })
  assert.deepEqual([(await w.open()).map((q) => q.text), await w.events()], [['Когда? «Закупить продукты»'], [['Закупить продукты', 'open']]])
  assert.equal((await pressed(w.sql, w.dir, { question: w.last, value: 'yes', now: w.now })).again, true, 'a second press finds it answered')
  const x = await world()
  await x.say('m', 'Три магазина'); await x.work()
  assert.deepEqual(await x.events(), [['Леруа', 'open'], ['Икея', 'open'], ['Декатлон', 'open']])
  assert.deepEqual(readSchedule(x.dir).schedules.map((s) => s.time), ['10:00', '11:00', '12:00'])
  assert.equal((await x.open()).length, 0)
})

test('the account\'s limit: the words are kept and thought over when it is renewed, the later ones of the matter after them; another matter is not held', async () => {
  const w = await world(), think = w.think, until = day(9, 11).getTime()
  w.think = async () => ({ ok: false, reason: 'limit', until })
  await w.say('m1', 'Сегодня до обеда закупить продукты на праздник')
  assert.equal((await w.work()).waits, 1)
  await w.say('m2', 'В Меркадоне в 10:50, минут на 50')
  w.think = think
  w.now = day(9, 10, 59); await w.work()
  assert.deepEqual([w.thoughts, await w.events()], [0, []])
  w.now = day(9, 11, 0); await w.work()
  assert.deepEqual([w.thoughts, (await w.events()).length, (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length], [2, 1, 0])
})

test('an hour in the words and nobody has confirmed the clock: nothing on the calendar, the words wait and their question is asked once; confirmed — they are thought over anew and the hour stands', async (t) => {
  t.after(() => confirmClock(personDir))
  confirmClock(personDir, null)
  const w = await world(), asked = [], fact = async () => (await w.plain("SELECT state, why FROM tg_facts WHERE kind = 'said' ORDER BY rowid DESC LIMIT 1", []))[0]
  w.io.askClock = async (f) => { asked.push(f.data.text) }
  await WAY[0][1](w)
  assert.deepEqual([(await w.open()).map((q) => q.kind), asked], [['where'], []], 'words with no hour need no clock')
  w.now = day(9, 9, 10); await WAY[1][1](w)
  assert.deepEqual([asked, await fact(), w.thoughts], [['В Меркадоне в 10:50, минут на 50'], { state: 'new', why: 'clock' }, 2])
  assert.deepEqual([readSchedule(w.dir).schedules.filter((s) => !s.ask).length, (await w.open()).map((q) => q.kind)], [0, ['where']], 'nothing of the refused thought is written: the question stands as it stood')
  for (const m of [11, 12, 13]) { w.now = day(9, 9, m); await w.work() }
  assert.deepEqual([asked.length, w.thoughts, (await fact()).why], [1, 2, 'clock'], 'it is asked once, and no head is paid for while it waits')
  confirmClock(personDir)
  await w.work()
  assert.deepEqual([w.thoughts, (await fact()).state], [2, 'new'], 'the same minute, and nobody said that the clock has come: they wait on')
  assert.equal(await clockCame(w.sql, w.dir), 1)
  await w.work()
  assert.deepEqual([w.thoughts, asked.length, (await fact()).state], [3, 1, 'done'], 'the press sets them free at once; they are thought over anew: «tomorrow» was counted by the day of the machine')
  assert.equal(await clockCame(w.sql, w.dir), 0)
  assert.deepEqual(readSchedule(w.dir).schedules.map((s) => [s.start, s.time, s.ask ?? null]), [['2031-06-09', '10:50', null]])
})

test('a wrong form three times — the person is asked, nothing is written by guess; busy is no failure; an older core — today\'s run', async () => {
  const w = await world()
  w.think = async () => { w.thoughts += 1; return { ok: true, decision: { events: [{ what: 'errand' }], finish: 'yes' } } }
  await w.say('m1', 'Абракадабра')
  for (const m of [0, 1, 2, 3, 4, 5, 9]) { w.now = day(9, 9, m); await w.work() }
  assert.deepEqual([w.thoughts, await w.events(), (await w.open()).map((q) => q.text)], [3, [], ['Не разобрался, что сделать: «Абракадабра». Скажешь иначе?']])
  const b = await world()
  let busy = 5
  const think = b.think
  b.think = async (...a) => (busy-- > 0 ? { ok: false, reason: 'busy' } : think(...a))
  await b.say('m1', 'Сегодня до обеда закупить продукты на праздник')
  for (let m = 0; m < 8; m++) { b.now = day(9, 9, m); await b.work() }
  assert.equal((await b.events()).length, 1)
  const o = await world()
  o.think = async () => ({ ok: false, reason: 'no-door', byRun: true })
  await o.say('m1', 'Сегодня до обеда закупить продукты на праздник'); await o.work(); await o.work()
  assert.deepEqual([o.runs, (await o.plain('SELECT state FROM tg_facts', [])).map((f) => f.state)], [1, ['done']])
})

test('«стоп» needs no model and outruns a thought on its way: what it brings is thrown away', async () => {
  const w = await world(), think = w.think
  await WAY[0][1](w)
  w.now = day(9, 9, 10)
  w.think = async (...a) => { await stopMatter(w.sql, w.dir, w.id, { id: 'said:stop', text: 'Стоп', now: w.now }); return think(...a) }
  await w.say('m2', 'В Меркадоне в 10:50, минут на 50'); await w.work()
  assert.deepEqual([(await getNode(w.plain, w.id)).state, await w.events(), (await w.open()).length], ['cancelled', [['Закупить продукты', 'cancelled']], 0])
  assert.equal(readSchedule(w.dir).schedules.filter((s) => s.enabled !== false).length, 0, 'no hour of it rings any more')
  const x = await world()
  await WAY[0][1](x)
  assert.equal((await x.say('m2', 'Стоп!')).stopped, true)
  assert.deepEqual([x.thoughts, (await getNode(x.plain, x.id)).state], [1, 'cancelled'])
  assert.equal((await x.say('m3', 'Останови машину у банка')).stopped, undefined, 'negative: a word inside a task is no command')
})

test('the day\'s cap: more thoughts only by the person\'s «да», tomorrow by themselves', async () => {
  const w = await world()
  for (let i = 0; i < CAP; i++) { w.now = day(9, 9, i); await w.say(`t${i}`, 'Спасибо!'); await w.work() }
  w.now = day(9, 10); await w.say('one-more', 'Три магазина'); await w.work()
  assert.deepEqual([w.thoughts, (await w.open()).map((q) => q.text)], [CAP, [`Сегодня я думал над этим делом уже ${CAP} раз. Продолжать?`]])
  assert.equal((await w.press('yes')).ok, true)
  await w.work()
  assert.deepEqual([w.thoughts, (await w.events()).length], [CAP + 1, 3])
})

test('at night nobody is woken by a question; somebody who is here is answered at any hour', async () => {
  const w = await world()
  w.think = async () => ({ ok: true, decision: { events: [], ask: { about: 'which', text: 'Какой?', options: [] }, finish: false } })
  w.now = day(9, 23); await w.say('m1', 'Подбери стол')
  w.now = day(10, 1, 30); await w.work()
  assert.deepEqual([w.shown.length, (await w.open())[0].show_at], [0, unix(day(10, 10))])
  w.now = day(10, 10); await w.work()
  assert.deepEqual(w.shown, [['Какой?']])
  const x = await world()
  x.think = w.think; x.now = day(9, 23); await x.say('m1', 'Подбери стол'); await x.work()
  assert.equal(x.shown.length, 1)
})

test('🔒 no field of a model is believed: a trap is no offer, a price and a day only from the letter itself', () => {
  const form = { verdict: 'offer', name: 'Pedro', price: '60 €', day: '2026-12-31', at: '10:00', suspicious: false, words: 'Возьмётся за 60 €' }, es = 'Puedo pasar el jueves a las 10. Serían 60 euros. Pedro'
  assert.deepEqual([soundLetter(form, es, '2026-12-28').price, soundLetter(form, es, '2026-12-28').day, soundLetter(form, es, '2026-12-28').at], ['60 €', '2026-12-31', '10:00'])
  const trap = soundLetter({ ...form, suspicious: true }, es, '2026-12-28')
  assert.deepEqual([trap.verdict, trap.price, trap.day], ['other', null, null])
  const made = soundLetter(form, 'Sí, puedo hacerlo. Pedro', '2026-12-28')
  assert.deepEqual([made.verdict, made.price, made.day, made.at], ['offer', null, null, null])
  assert.equal(soundLetter({ ...form, day: '2026-12-29' }, 'Mañana a las 10, 60 euros', '2026-12-28').day, '2026-12-29')
  assert.equal(soundLetter({ verdict: 'yes', words: 'x' }, es, '2026-12-28'), null)
  assert.equal(soundPlan({ events: [{ title: 'x', day: '2026-02-31', at: '25:00', minutes: -5, place: 'не указано', what: 'magic' }], finish: true }).events[0].day, null)
  assert.deepEqual(soundPlan({ events: [{ title: 'x', at: '25:00', minutes: -5, place: 'не указано', what: 'magic' }], finish: true }), { events: [{ title: 'x', what: null, day: null, at: null, not_before: null, not_after: null, minutes: null, place: null }], ask: null, finish: false })
  for (const bad of [null, {}, { events: 'no', finish: false }, { events: [{}], finish: false }]) assert.equal(soundPlan(bad), null)
})

test('the core\'s door: the pack by its name with the element\'s own key; a limit says until when; no door, a wall — by a run', async () => {
  const env = { SETTINGS_SECRET: 'k', NODE_DOMAIN_FILE: '' }, dir = mkdtempSync(join(tmpdir(), 'loop-core-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'data'), { recursive: true }); mkdirSync(join(dir, 'logs'), { recursive: true })
  writeFileSync(join(dir, 'logs', 'runtime.json'), JSON.stringify({ port: 24680 })); env.NODE_DOMAIN_FILE = join(dir, 'data', 'domain.json')
  const say = (body, status = 200) => ({ env, fetchImpl: async (url, init) => { assert.match(String(url), /:24680\/api\/agents\/decide$/); assert.deepEqual([init.headers['x-node-key'], JSON.parse(init.body)], ['k', { pack: 'planner', input: 'x' }]); return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }) } })
  assert.deepEqual(await askCorePack('planner', 'x', say({ ok: true, decision: { a: 1 } })), { ok: true, decision: { a: 1 } })
  assert.deepEqual(await askCorePack('planner', 'x', say({ ok: false, reason: 'limit', until: 5 }, 503)), { ok: false, reason: 'limit', byRun: false, until: 5 })
  assert.equal((await askCorePack('planner', 'x', say('<html>', 404))).byRun, true)
  assert.equal((await askCorePack('planner', 'x', say({ ok: false, reason: 'walled' }, 503))).byRun, true)
  assert.equal((await askCorePack('planner', 'x', say({ ok: false, reason: 'failed' }, 503))).byRun, false)
})
