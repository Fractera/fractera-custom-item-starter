// Samples of a day (core step 1006-2; npm run test:projects, in several zones by scripts/test-zones.mjs): a real SQLite in memory and a real
// plan. Negative controls: a cancelled matter, a check, another day's step and a closed one of a day ahead are not in it. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { newEntry } from '../cron/pen.mjs'
import { planCheck, planNext, planStep, switchOff } from '../projects/clock.mjs'
import { addMyPlace } from '../projects/my-places.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addEvent, addThread, ensureTables, getNode, setNext, setState, setStep } from '../projects/threads.mjs'
import { dayOf, facesOf, momentsOf, plannedIn } from './day.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'agent-task']
const unix = (...a) => Math.floor(new Date(...a).getTime() / 1000)
const BORN = new Date(2026, 11, 20, 9, 0)
const ctx = { events: EVENTS, now: BORN }
const THU = { from: unix(2026, 11, 24), to: unix(2026, 11, 25) }
const hm = (u) => new Date(u * 1000).toTimeString().slice(0, 5)

async function world() {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  const plan = { repeatsPaused: false, schedules: [] }
  const born = async (title, project = 'home/repairs') => (await addThread(sql, { project, title, text: title, at: Math.floor(BORN.getTime() / 1000) })).id
  const next = async (id, step, start, time, more = {}) => {
    const r = await planNext(plan, await getNode(sql, id), { step, at: { start, time, timeless: more.timeless }, ...more }, ctx)
    await setNext(sql, id, { step, entry: r.entry.id })
    return r.entry
  }
  return { sql, plan, born, next, day: (q = {}) => dayOf(sql, plan, { ...THU, now: unix(2026, 11, 24, 9, 40), ...q }) }
}

test('the day in its order: a step with a place and minutes, one with neither, the agent\'s own work, the calendar\'s own entry', async () => {
  const w = await world()
  const p = await addMyPlace(w.sql, { name: 'Hospiten Sur', lat: 28.0607, lon: -16.7306 })
  const a = await w.born('Анализы', 'health/analizy')
  await w.next(a, 'Забрать анализы', '2026-12-24', '09:30', { minutes: 40, place: { id: p.id, name: 'Hospiten' }, say: 'С собой паспорт' })
  const b = await w.born('Полка')
  await w.next(b, 'Купить полку', '2026-12-24', '12:00')
  const c = await w.born('Лендинг')
  await w.next(c, 'Собрать лендинг', '2026-12-24', '08:30', { mode: 'work' })
  w.plan.schedules.push(newEntry(w.plan, { event: 'agent-task', name: 'Утренний разбор', time: '08:00', start: '2026-12-01', repeat: 'daily' }, { events: EVENTS, now: new Date(2026, 10, 30) }))
  const { matters, timeless } = await w.day()
  assert.deepEqual(matters.map((m) => [hm(m.from), hm(m.to), m.title, m.itself, m.assumed]), [
    ['08:00', '08:10', 'Утренний разбор', true, true], ['08:30', '08:40', 'Собрать лендинг', true, true], ['09:30', '10:10', 'Забрать анализы', false, false], ['12:00', '12:30', 'Купить полку', false, true]])
  assert.deepEqual([matters[2].matter, matters[2].project, matters[2].text, matters[2].place.name, matters[2].place.lat], ['Анализы', 'health/analizy', 'С собой паспорт', 'Hospiten Sur', 28.0607])
  assert.deepEqual([matters[0].file, matters[3].place, matters[3].text, timeless.length], [null, null, null, 0])
  assert.deepEqual(await plannedIn(w.sql, w.plan, { from: unix(2026, 11, 24), to: unix(2026, 11, 26) }), [unix(2026, 11, 24, 9, 30), unix(2026, 11, 24, 12)], 'a dot is the person\'s: an agent\'s work and the morning review put none')
  // the faces: the freshest artifact of a matter, how many; a matter with none and a row of no matter
  for (const [i, at] of [['a1', 5], ['a2', 9]]) await w.sql("INSERT INTO tg_artifacts (id, thread, tool, version, title, body, created_at, updated_at) VALUES (?, ?, 'artifact-markdown', '1', 'T', '', ?, ?)", [i, matters[2].file, at, at])
  await w.sql("INSERT INTO tg_node_covers (node, media, model, asked_at, drawn_at) VALUES (?, 'pic1', 'm', 1, 1)", [matters[3].file])
  const faces = await facesOf(w.sql, matters.map((m) => m.file))
  assert.deepEqual([faces.get(matters[2].file), faces.get(matters[3].file), faces.has(null)], [{ art: 'a2', arts: 2, cover: null }, { art: null, arts: 0, cover: 'pic1' }, false])
})

test('an empty day is empty; a check and a day with no minute stand without a time', async () => {
  const w = await world()
  assert.deepEqual(await w.day(), { matters: [], timeless: [] })
  const a = await w.born('Фильтр для воды')
  const r = planCheck(w.plan, await getNode(w.sql, a), { at: { start: '2026-12-24', time: '10:00' }, check: 0 }, ctx)
  await setNext(w.sql, a, { step: null, entry: r.entry.id })
  const b = await w.born('Подарок маме')
  await w.next(b, 'Выбрать подарок', '2026-12-24', '10:00', { timeless: true })
  const d = await w.day()
  assert.deepEqual([d.matters.length, d.timeless.map((t) => [t.title, Boolean(t.check)])], [0, [['Фильтр для воды', true], ['Выбрать подарок', false]]])
  assert.deepEqual(await plannedIn(w.sql, w.plan, { from: unix(2026, 11, 1), to: unix(2027, 0, 1) }), [unix(2026, 11, 24, 10)], 'the dot is the day they named, never the check')
})

test('done: by the button, in words after its minute, a step, a matter closed before its minute; what fired and waits stays, not done', async () => {
  const w = await world()
  const at = unix(2026, 11, 24, 9, 0)
  const button = await w.born('Кнопка'); const e = await w.next(button, 'Позвонить', '2026-12-24', '08:00')
  await addEvent(w.sql, { thread: button, kind: 'decided', text: 'Выполнено: Позвонить (кнопка напоминания)', entry: e.id, at })
  await setNext(w.sql, button, { step: null })
  const words = await w.born('Слова'); await w.next(words, 'Отправить письмо', '2026-12-24', '08:10')
  await addEvent(w.sql, { thread: words, kind: 'decided', text: 'Выполнено: Отправить письмо', at }); await setNext(w.sql, words, { step: null })
  const waits = await w.born('Ждёт'); await w.next(waits, 'Забрать посылку', '2026-12-24', '08:20')
  await addEvent(w.sql, { thread: waits, kind: 'reminder', text: 'Забрать посылку', at: unix(2026, 11, 24, 8, 20) }); await setNext(w.sql, waits, { step: null })
  const parent = await w.born('Шаг')
  const st = await planStep(w.plan, await getNode(w.sql, parent), { text: 'Сдать кровь', at: { start: '2026-12-24', time: '08:30' } }, ctx)
  await addEvent(w.sql, { thread: parent, kind: 'said', text: 'Сдать кровь', id: st.stepId, status: 'planned', entry: st.entry.id }); await setStep(w.sql, st.stepId, 'done')
  const early = await w.born('Рано'); await w.next(early, 'Обед с Анной', '2026-12-24', '13:00')
  switchOff(w.plan, { thread: early, now: new Date(2026, 11, 24, 9, 0) }); await setState(w.sql, early, 'done', 'готово')
  await w.sql('UPDATE tg_nodes SET last_event = ? WHERE id = ?', [at, early])
  const d = await w.day()
  assert.deepEqual(d.matters.map((m) => [m.title, m.done]), [['Позвонить', true], ['Отправить письмо', true], ['Забрать посылку', false], ['Сдать кровь', true], ['Обед с Анной', true]])
  const before = await w.day({ now: unix(2026, 11, 23, 9, 0) })
  assert.equal(before.matters.some((m) => m.title === 'Обед с Анной'), false, 'negative: closed the day before — the day ahead does not hold it')
})

test('negative: a cancelled matter, another day, a step that gave way to a newer one, a paused repeat are not in the day', async () => {
  const w = await world()
  const gone = await w.born('Отменено'); await w.next(gone, 'Не нужно', '2026-12-24', '11:00'); await setState(w.sql, gone, 'cancelled', 'нет')
  const other = await w.born('Другой день'); await w.next(other, 'Завтра', '2026-12-25', '11:00')
  const moved = await w.born('Две записи'); await w.next(moved, 'Старое', '2026-12-24', '15:00'); await setNext(w.sql, moved, { step: 'Новое', entry: 'another-entry' })
  const weekly = await w.born('Урок'); await w.next(weekly, 'Испанский', '2026-12-17', '18:00', { repeat: 'weekly' })
  assert.deepEqual((await w.day()).matters.map((m) => m.title), ['Испанский'], 'the weekly lesson falls on this Thursday')
  w.plan.repeatsPaused = true
  assert.deepEqual((await w.day()).matters, [])
})

test('midnight: what began the evening before runs into the day, what begins at its last minute is in it, the next midnight is not', async () => {
  const w = await world()
  const a = await w.born('Поезд'); await w.next(a, 'Ночной поезд', '2026-12-23', '23:30', { minutes: 90 })
  const b = await w.born('Последняя'); await w.next(b, 'Выключить свет', '2026-12-24', '23:59')
  const c = await w.born('Полночь'); await w.next(c, 'Поздравить', '2026-12-25', '00:00')
  assert.deepEqual((await w.day()).matters.map((m) => m.title), ['Ночной поезд', 'Выключить свет'])
})

test('the change of the clocks: a daily minute comes once on the day of 23 or 25 hours', () => {
  const s = { repeat: 'daily', start: '2026-01-01', time: '09:00' }
  for (const [m, d] of [[2, 28], [2, 29], [2, 30], [9, 24], [9, 25], [9, 26], [2, 8], [10, 1]]) {
    const span = [unix(2026, m, d), unix(2026, m, d + 1)]
    assert.deepEqual(momentsOf(s, ...span), [unix(2026, m, d, 9)], `${m + 1}-${d}`)
  }
})

test('an agent\'s run at this minute: a matter of its own row, or the row it already has; another day does not show it', async () => {
  const w = await world()
  const a = await w.born('Лендинг'); const now = unix(2026, 11, 24, 9, 40)
  const run = { chat: a, since: now - 600 }
  const [m] = (await w.day({ runs: [run, { chat: 'unknown00000', since: now }] })).matters
  assert.deepEqual([m.title, m.itself, m.running, m.from, m.to], ['Лендинг', true, true, now - 600, now + 300])
  await w.next(a, 'Собрать', '2026-12-24', '09:20', { mode: 'work' })
  const rows = (await w.day({ runs: [run] })).matters
  assert.deepEqual(rows.map((r) => [r.title, r.running]), [['Собрать', true]])
  assert.deepEqual((await dayOf(w.sql, w.plan, { from: unix(2026, 11, 26), to: unix(2026, 11, 27), now, runs: [run] })).matters, [], 'negative')
})

test('not done and set for another minute after its own came — moved, with the new minute; the check of the code is no move', async () => {
  const w = await world()
  const a = await w.born('Аптека'); await w.next(a, 'Зайти в аптеку', '2026-12-24', '08:30')
  const later = await planNext(w.plan, await getNode(w.sql, a), { step: 'Зайти в аптеку', at: { start: '2026-12-25', time: '11:00' } }, { events: EVENTS, now: new Date(2026, 11, 24, 9, 0) })
  await setNext(w.sql, a, { step: 'Зайти в аптеку', entry: later.entry.id })
  const b = await w.born('Мойка'); await w.next(b, 'Помыть машину', '2026-12-24', '08:40')
  const c = planCheck(w.plan, await getNode(w.sql, b), { at: { start: '2026-12-25', time: '08:40' }, check: 1 }, { events: EVENTS, now: new Date(2026, 11, 24, 9, 0) })
  await setNext(w.sql, b, { step: null, entry: c.entry.id })
  assert.deepEqual((await w.day()).matters.map((m) => [m.title, m.movedTo]), [['Зайти в аптеку', unix(2026, 11, 25, 11)], ['Помыть машину', null]])
})

test('two hundred matters in one day: read in a moment', async () => {
  const w = await world()
  for (let i = 0; i < 200; i++) { const id = await w.born(`Дело ${i}`); await w.next(id, `Шаг ${i}`, '2026-12-24', `${String(7 + (i % 14)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`) }
  const t = performance.now()
  assert.equal((await w.day()).matters.length, 200)
  assert.ok(performance.now() - t < 400, `${Math.round(performance.now() - t)} ms`)
})

test('by whose clock an hour lives stands on its row (1036-5): asked of every entry with an hour, never of one with none; nobody asks — no such field', async () => {
  const w = await world(), a = await w.born('Мама')
  await w.next(a, 'Позвонить маме', '2026-12-24', '14:00')
  const asked = [], { matters } = await w.day({ mark: (s) => { asked.push(s.name); return `по чьим часам: ${s.time}` } })
  assert.deepEqual(matters.map((m) => [m.title, m.mark]), [['Позвонить маме', 'по чьим часам: 14:00']])
  assert.deepEqual(asked, ['Позвонить маме'])
  assert.equal('mark' in (await w.day()).matters[0], false)
})
