// Samples of the engine (core step 1011-2; npm run test:engine): a real SQLite, a real calendar file, the product's own moves. A matter goes its day — an event with its
// hour, two more beside it, the minutes, an hour moved, «Выполнено», the end — and the power goes off at EVERY write of the base and of the calendar, once and twice: the
// next one who takes the hand must come to the same end. Then what an older hand wrote is taken in, and two processes write at once. The negative stands beside each.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs, { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { dayDone } from '../day/done.mjs'
import { moveAll } from '../day/move.mjs'
import { fired, gate, keepChecks, minuteId, planNext, togetherAtMinute } from '../projects/clock.mjs'
import { closeFile, moveNext, quietFile } from '../projects/next.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setStep } from '../projects/threads.mjs'
import { leadOf, nearestOf, takeInAll } from './events.mjs'
import { finishOwed, tell } from './hand.mjs'
import { withHand } from './lock.mjs'
import { addPlanned, leadAt, leadEnds, leadWaits, markEvent, matterState, renamed, swapped } from './moves.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const HERE = dirname(fileURLToPath(import.meta.url))
const EVENTS = ['node-notice', 'telegram-message', 'agent-task'], dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
const day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), unix = (d) => Math.floor(d.getTime() / 1000)
class PowerOff extends Error {}

/** An element's folder and its base; `w.off` — the writes at which the power goes. */
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'engine-test-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const plain = sqlOnFile(new Database(':memory:')), w = { dir, plain, writes: 0, off: [] }
  await ensureTables(plain)
  w.tick = () => { if (w.off.includes(++w.writes)) throw new PowerOff('the power is off') }
  w.sql = async (text, params) => { if (!/^\s*(select|with|pragma)\b/i.test(text)) w.tick(); return plain(text, params) }
  w.events = async (id) => (await plain('SELECT * FROM tg_events WHERE matter = ? ORDER BY rowid', [id])).map((e) => ({ ...e, lead: Boolean(e.lead) }))
  const { id } = await addThread(plain, { project: 'home/repairs', title: 'Ремонт ящика', text: 'Сломался ящик', at: unix(day(1, 8)) })
  return Object.assign(w, { id })
}
// the calendar's own write is a write too: the file is put in its place by one rename
let calendarWrite = null
const rename = fs.renameSync
fs.renameSync = (from, to) => { if (String(to).endsWith('cron.json')) calendarWrite?.(); return rename(from, to) }
syncBuiltinESMExports()
after(() => { fs.renameSync = rename; syncBuiltinESMExports() })

/** The matter's days: each step is something that happened — told again after the power came back, by the same words. */
const WAY = [
  (w) => leadAt(w.sql, w.dir, w.id, { step: 'Мебельщик придёт', at: { start: '2031-06-10', time: '10:00' }, minutes: 60, what: 'wait' }, { now: day(9, 9) }),
  (w) => addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Купить уголки' }, { hour: { at: { start: '2031-06-09', time: '18:00' }, minutes: 20 }, now: day(9, 9, 5) }),
  (w) => addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Освободить комод' }, { now: day(9, 9, 6) }),
  async (w) => { const s = readSchedule(w.dir).schedules.find((x) => x.name === 'Купить уголки'); return togetherAtMinute(w.sql, w.dir, [s], async () => ({ ok: true, detail: 'sent' }), day(9, 18)) },
  async (w) => { const s = readSchedule(w.dir).schedules.find((x) => x.name === 'Купить уголки'); return dayDone(w.sql, w.dir, { entry: s.id, from: unix(day(9, 0)), lang: 'ru', now: day(9, 19) }) },
  (w) => moveNext(w.sql, w.dir, w.id, unix(day(11, 12)), 'Другое время: 12:00', day(9, 20)),
  async (w) => { const s = readSchedule(w.dir).schedules.find((x) => x.name === 'Мебельщик придёт'); return togetherAtMinute(w.sql, w.dir, [s], async () => ({ ok: true, detail: 'sent' }), day(11, 12)) },
  (w) => keepChecks(w.sql, w.dir, day(11, 12, 1)),
  (w) => closeFile(w.sql, w.dir, w.id, 'Починили', day(11, 14)),
]
/** The end of a way without its ids and its real clock: what a person and a reader of the version before see. */
async function shape(w) {
  const names = new Map(), name = (id) => (id ? names.get(id) ?? names.set(id, `#${names.size}`).get(id) : null), file = await getNode(w.plain, w.id)
  const calendar = readSchedule(w.dir).schedules.map((s) => ({ ...s, id: s.id, step: name(s.step), thread: undefined }))
  const events = (await w.events(w.id)).map((e) => ({ ...e, id: name(e.id), matter: undefined, next: name(e.next) }))
  const records = (await w.plain('SELECT * FROM tg_thread_events WHERE thread = ? ORDER BY rowid', [w.id])).map((r) => ({ id: name(r.id), kind: r.kind, status: r.status, text: r.text, entry: r.entry }))
  return JSON.stringify({ calendar, events, records, state: file.state, step: file.next_step, entry: file.next_entry }, null, 1)
}
/** The way with the power going off at these writes: the thing in hand is told again if its fact was not kept, and never when it was. */
async function walk(off, broken = false) {
  const w = await world()
  w.off = off
  calendarWrite = () => w.tick()
  let stops = 0
  try {
    for (const go of WAY) {
      const facts = async () => Number((await w.plain("SELECT COUNT(*) AS n FROM tg_facts", []))[0].n)
      const before = await facts()
      for (;;) {
        const at = w.writes
        const died = await go(w).then(() => w.off.some((n) => n > at && n <= w.writes), (e) => { if (!(e instanceof PowerOff)) throw e; return true })
        if (!died) break
        stops += 1
        if (broken) await w.plain("DELETE FROM tg_facts WHERE state = 'new'", []) // the pen of before: what was begun is written nowhere
        else for (;;) { try { await finishOwed(w.sql, w.dir); break } catch (e) { if (!(e instanceof PowerOff)) throw e; stops += 1 } }
        if (await facts() > before) break // it had happened: the person's next look finds it done
      }
    }
    return { end: await shape(w), writes: w.writes, stops, owed: (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length }
  } finally { calendarWrite = null }
}

test('the power goes off at every write, and at two of them: the same end; the negative — what was begun is written nowhere', async (t) => {
  t.mock.method(console, 'error', () => {})
  const whole = await walk([])
  assert.equal(whole.owed, 0)
  assert.ok(whole.writes > 40, `the way has its writes (${whole.writes})`)
  let same = 0, stopped = 0
  for (let k = 1; k <= whole.writes; k++) { const r = await walk([k]); stopped += r.stops > 0 ? 1 : 0; assert.equal(r.end, whole.end, `the power off at write ${k}`); same += 1 }
  assert.equal(stopped, whole.writes, 'each of them really stopped it')
  let two = 0
  for (let i = 0; i < 120; i++) { const a = 1 + (i * 7919) % whole.writes, b = a + 1 + (i * 104729) % 12, r = await walk([a, b]); assert.equal(r.end, whole.end, `the power off at writes ${a} and ${b}`); two += 1 }
  let holes = 0
  for (let k = 1; k <= whole.writes; k += 3) { const r = await walk([k], true).catch(() => null); if (!r || r.end !== whole.end || r.owed) holes += 1 }
  assert.ok(holes > 5, `without the kept fact the end is another one (${holes})`)
  t.diagnostic(`${same} of ${whole.writes} stops, ${two} of 120 double ones come to the same end; without the kept fact ${holes} of ${Math.ceil(whole.writes / 3)} do not`)
})

test('the way itself: what an event is stands on its row, its hour on the calendar alone, the copy of the version before beside it', async () => {
  const w = await world()
  for (const go of WAY.slice(0, 3)) await go(w)
  let file = await getNode(w.plain, w.id), list = await w.events(w.id), plan = readSchedule(w.dir)
  assert.deepEqual(list.map((e) => [e.title, e.lead, e.state, e.minutes, Boolean(e.entry)]), [['Мебельщик придёт', true, 'open', 60, true], ['Купить уголки', false, 'open', 20, true], ['Освободить комод', false, 'open', null, false]])
  assert.equal(file.next_step, 'Мебельщик придёт')
  assert.equal(file.next_entry, leadOf(list).entry)
  assert.equal(nearestOf(list, plan, day(9, 10)).title, 'Купить уголки', 'the nearest event is counted over all of them, not the one that leads')
  assert.equal(nearestOf(list, plan, day(9, 18, 30)).title, 'Мебельщик придёт')
  assert.deepEqual((await listEvents(w.plain, w.id)).filter((e) => e.status === 'planned').map((e) => e.text).sort(), ['Купить уголки', 'Освободить комод'])
  for (const go of WAY.slice(3, 8)) await go(w)
  list = await w.events(w.id)
  assert.deepEqual(list.map((e) => [e.title, e.state]), [['Мебельщик придёт', 'now'], ['Купить уголки', 'done'], ['Освободить комод', 'open']], 'its minute came and nobody said what became of it')
  plan = readSchedule(w.dir); file = await getNode(w.plain, w.id)
  assert.equal(plan.schedules.find((s) => s.id === file.next_entry).check, 1, 'the check holds the matter, the event waits for a word')
  await WAY[8](w)
  assert.deepEqual((await w.events(w.id)).map((e) => e.state), ['done', 'done', 'cancelled'], 'the matter is over: what had its minute is done, what was ahead did not happen')
})

test('a fact that names itself happens once: a minute gone through twice rings once and leaves one record', async () => {
  const w = await world()
  await WAY[0](w)
  const [s] = readSchedule(w.dir).schedules
  let sent = 0
  const send = async () => { sent += 1; return { ok: true, detail: 'sent' } }
  assert.equal((await togetherAtMinute(w.sql, w.dir, [s], send, day(10, 10))).get(s.id).ok, true)
  assert.match((await togetherAtMinute(w.sql, w.dir, [s], send, day(10, 10))).get(s.id).detail, /rang already/)
  const g = await gate(w.sql, s)
  assert.equal((await fired(w.sql, w.dir, s, g, day(10, 10))).again, true)
  assert.equal(sent, 1)
  assert.equal((await listEvents(w.plain, w.id)).filter((e) => e.kind === 'reminder').length, 1)
  assert.equal((await w.plain('SELECT COUNT(*) AS n FROM tg_facts WHERE id = ?', [minuteId(s, day(10, 10))]))[0].n, 1)
})

test('a refusal keeps nothing; a base that is silent keeps nothing; one that falls silent after the fact is owed it, and pays before anything new', async (t) => {
  t.mock.method(console, 'error', () => {})
  const w = await world()
  await WAY[0](w)
  const before = await shape(w), facts = async () => (await w.plain('SELECT COUNT(*) AS n FROM tg_facts', []))[0].n, was = await facts()
  await assert.rejects(moveNext(w.sql, w.dir, w.id, unix(day(8, 9)), 'x', day(9, 9)), /must be ahead/)
  await assert.rejects(moveAll(w.sql, w.dir, [{ entry: 'nobody', at: unix(day(12, 9)) }], day(9, 9)), /no matter/)
  const dead = async (text, p) => { if (/INSERT INTO tg_facts/.test(text)) throw new Error('data 503'); return w.plain(text, p) }
  await assert.rejects(moveNext(dead, w.dir, w.id, unix(day(12, 9)), 'x', day(9, 9)), /data 503/)
  assert.equal(await shape(w), before)
  assert.equal(await facts(), was)
  const falls = async (text, p) => { if (/UPDATE tg_nodes/.test(text)) throw new Error('data 503'); return w.plain(text, p) }
  await quietFile(falls, w.dir, w.id, 'не напоминай', day(9, 9))
  assert.equal((await getNode(w.plain, w.id)).state, 'open', 'control: the end is not here yet')
  await tell(w.sql, w.dir, { kind: 'any', now: day(9, 10) }, () => null)
  assert.deepEqual([(await getNode(w.plain, w.id)).state, (await getNode(w.plain, w.id)).next_entry], ['waiting', null])
})

test('one that can never be done is set aside aloud after five tries and holds nobody', async (t) => {
  const said = t.mock.method(console, 'error', () => {})
  const w = await world()
  await w.plain("INSERT INTO tg_facts (id, kind, at, deeds) VALUES ('broken00000001', 'old', 1, ?)", [JSON.stringify({ rows: [{ table: 'events', row: { no_such_column: 1 } }], sets: [] })])
  for (let i = 0; i < 4; i++) await assert.rejects(finishOwed(w.sql, w.dir), /no_such_column|no column/)
  await finishOwed(w.sql, w.dir)
  assert.equal((await w.plain("SELECT state FROM tg_facts WHERE id = 'broken00000001'", []))[0].state, 'stuck')
  assert.match(String(said.mock.calls.at(-1).arguments[0]), /set aside after 5 tries/)
  await WAY[0](w)
  assert.equal((await w.events(w.id)).length, 1)
})

test('the command\'s verbs: an event waits and then gets its hour, one takes the place of another, the end is the check\'s, a closed matter opened again', async () => {
  const w = await world(), now = day(9, 9)
  await leadWaits(w.sql, w.dir, w.id, { step: 'Позвонить Пете' }, now)
  assert.deepEqual((await w.events(w.id)).map((e) => [e.title, e.state, e.entry]), [['Позвонить Пете', 'open', null]])
  await leadAt(w.sql, w.dir, w.id, { step: 'Позвонить Пете', at: { start: '2031-06-10', time: '11:00' }, mode: 'work' }, { now })
  let [ev] = await w.events(w.id)
  assert.deepEqual([(await w.events(w.id)).length, ev.mode, Boolean(ev.entry)], [1, 'work', true], 'the same event with its hour now, never a second one')
  await leadAt(w.sql, w.dir, w.id, { step: 'Позвонить Васе', at: { start: '2031-06-10', time: '12:00' } }, { now })
  const two = await w.events(w.id)
  assert.deepEqual(two.map((e) => [e.title, e.state]), [['Позвонить Пете', 'replaced'], ['Позвонить Васе', 'open']])
  assert.equal(two[0].next, two[1].id)
  assert.equal(readSchedule(w.dir).schedules.length, 1, 'the unfired hour of the one before is gone')
  const r = await leadEnds(w.sql, w.dir, w.id, now)
  assert.equal(r.check.check, 0)
  assert.deepEqual([(await w.events(w.id)).at(-1).state, (await getNode(w.plain, w.id)).next_step], ['cancelled', null])
  const p = await addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Купить клей' }, { now })
  await markEvent(w.sql, w.dir, p.id, 'active', {}, now)
  assert.equal((await w.events(w.id)).at(-1).state, 'now')
  await markEvent(w.sql, w.dir, p.id, 'done', { result: 'купил' }, now)
  assert.deepEqual([(await w.events(w.id)).at(-1).state, (await listEvents(w.plain, w.id)).find((e) => e.id === p.id).result], ['done', 'купил'])
  assert.equal((await matterState(w.sql, w.dir, w.id, 'done', 'готово', now)).check, null)
  assert.equal((await matterState(w.sql, w.dir, w.id, 'open', 'ещё не всё', now)).check.start, '2031-06-10')
  await assert.rejects(markEvent(w.sql, w.dir, 'nosuchevent00', 'done'), /no event/)
  await assert.rejects(matterState(w.sql, w.dir, w.id, 'later', '', now), /the state is one of/)
})

test('a name heard wrong is set right everywhere it is still read, and nowhere it was said (kub97, 24 December: «трактор» for Fractera)', async () => {
  assert.deepEqual(['Купить трактор', 'Трактора нет', 'о тракторе.', 'тракторист', 'электротрактор', 'трактор, трактор'].map((t) => swapped(t, 'трактор', 'Fractera')), ['Купить Fractera', 'Fractera нет', 'о Fractera.', 'Fractera', 'электротрактор', 'Fractera, Fractera'], 'its forms; a longer word that only holds it stays')
  assert.equal(swapped('a+b (c)', 'a+b', '$&'), '$& (c)', 'signs are letters here, never a rule')
  const w = await world(), now = day(9, 9)
  await w.plain("UPDATE tg_nodes SET title = 'Статья про трактор' WHERE id = ?", [w.id])
  await leadAt(w.sql, w.dir, w.id, { step: 'Опубликовать статью о тракторе', at: { start: '2031-06-10', time: '11:00' } }, { now })
  const p = await addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Снять трактор' }, { hour: { at: { start: '2031-06-11', time: '12:00' }, minutes: 20 }, now }), gone = await addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Спросить про трактор' }, { now })
  await markEvent(w.sql, w.dir, gone.id, 'done', {}, now)
  const said = await listEvents(w.plain, w.id), r = await renamed(w.sql, w.dir, w.id, { from: 'трактор', to: 'Fractera' }, { now })
  assert.deepEqual([r.before, r.title, r.events], ['Статья про трактор', 'Статья про Fractera', 2])
  assert.deepEqual((await w.events(w.id)).map((e) => e.title), ['Опубликовать статью о Fractera', 'Снять Fractera', 'Спросить про трактор'], 'what is over keeps its words')
  assert.deepEqual(readSchedule(w.dir).schedules.map((s) => s.name).sort(), ['Опубликовать статью о Fractera', 'Снять Fractera'])
  assert.equal((await getNode(w.plain, w.id)).next_step, 'Опубликовать статью о Fractera')
  const after_ = await listEvents(w.plain, w.id)
  assert.equal(after_.find((e) => e.id === p.id).text, 'Снять Fractera'); assert.equal(after_.length, said.length + 1); assert.ok(after_.some((e) => e.text === '«Статья про трактор» → «Статья про Fractera»'))
  await takeInAll(w.sql, w.dir, now); assert.equal((await w.events(w.id)).length, 3, 'the taking-in sees the same events, no second one is born')
  assert.equal(await renamed(w.sql, w.dir, w.id, { from: 'трактор', to: 'Fractera' }, { now }), null, 'nothing is called so any more')
  assert.equal((await renamed(w.sql, w.dir, w.id, { title: 'Статья о Fractera' }, { now })).title, 'Статья о Fractera')
  await assert.rejects(renamed(w.sql, w.dir, w.id, { from: 'трактор' }, { now }), /a new name, or/)
  await assert.rejects(renamed(w.sql, w.dir, 'nosuchmatter0', { title: 'x' }, { now }), /no matter/)
})

test('what an older hand wrote is taken in — a matter born before the events, and what the version before did after «Вернуть»; taken in twice, nothing is written', async () => {
  const w = await world(), now = day(9, 9), plan = readSchedule(w.dir), ctx = { events: EVENTS, now }
  // the hand of v0.3.331: the calendar and the matter's two columns, no event
  const old = planNext(plan, await getNode(w.plain, w.id), { step: 'Мебельщик придёт', at: { start: '2031-06-10', time: '10:00' }, minutes: 60, place: { name: 'дом' } }, ctx).entry
  saveSchedule(w.dir, plan)
  await setNext(w.plain, w.id, { step: 'Мебельщик придёт', entry: old.id })
  assert.equal(await takeInAll(w.sql, w.dir, now), 1)
  const [ev] = await w.events(w.id)
  assert.deepEqual([ev.title, ev.lead, ev.state, ev.entry, ev.minutes, JSON.parse(ev.place)], ['Мебельщик придёт', true, 'open', old.id, 60, { name: 'дом' }])
  const p = await addPlanned(w.sql, w.dir, w.id, { kind: 'decided', text: 'Купить уголки' }, { now })
  // «Вернуть»: the older hand gives the matter another hour and closes the planned row
  const next = readSchedule(w.dir), other = planNext(next, await getNode(w.plain, w.id), { step: 'Мастер придёт вечером', at: { start: '2031-06-10', time: '19:00' } }, ctx).entry
  saveSchedule(w.dir, next)
  await setNext(w.plain, w.id, { step: 'Мастер придёт вечером', entry: other.id })
  await setStep(w.plain, p.id, 'done')
  assert.equal(await takeInAll(w.sql, w.dir, now), 1)
  assert.deepEqual((await w.events(w.id)).map((e) => [e.title, e.state]), [['Мебельщик придёт', 'replaced'], ['Купить уголки', 'done'], ['Мастер придёт вечером', 'open']])
  const facts = (await w.plain('SELECT COUNT(*) AS n FROM tg_facts', []))[0].n
  assert.equal(await takeInAll(w.sql, w.dir, now), 0)
  assert.equal((await w.plain('SELECT COUNT(*) AS n FROM tg_facts', []))[0].n, facts, 'nothing differs — nothing is written')
})

test('done in words: the agent wrote «Выполнено» after its minute — the event is done, no new one of the same name; a matter opened again goes on with it', async () => {
  const w = await world(), now = day(10, 12)
  await leadAt(w.sql, w.dir, w.id, { step: 'Позвонить Пете', at: { start: '2031-06-10', time: '11:00' } }, { now: day(9, 9) })
  await addEvent(w.plain, { thread: w.id, kind: 'done', text: 'Выполнено: позвонил', at: unix(day(10, 11, 30)) })
  await keepChecks(w.sql, w.dir, now)
  assert.deepEqual((await w.events(w.id)).map((e) => [e.title, e.state]), [['Позвонить Пете', 'done']])
  assert.equal(await takeInAll(w.sql, w.dir, now), 0)
  await matterState(w.sql, w.dir, w.id, 'done', 'готово', now)
  await matterState(w.sql, w.dir, w.id, 'open', 'не дозвонился', now)
  assert.deepEqual((await w.events(w.id)).map((e) => [e.title, e.state]), [['Позвонить Пете', 'open']])
})

test('a repeating event done today goes on tomorrow; an hour moved by a press of the version before is no end of its event', async () => {
  const w = await world(), now = day(10, 12)
  await leadAt(w.sql, w.dir, w.id, { step: 'Зарядка', at: { start: '2031-06-10', time: '08:00' }, repeat: 'daily' }, { now: day(9, 9) })
  const [s] = readSchedule(w.dir).schedules
  assert.equal((await dayDone(w.sql, w.dir, { entry: s.id, from: unix(day(10, 0)), lang: 'ru', now })).did, 'today')
  await takeInAll(w.sql, w.dir, now)
  assert.deepEqual((await w.events(w.id)).map((e) => [e.title, e.state]), [['Зарядка', 'open']])
  await leadAt(w.sql, w.dir, w.id, { step: 'Катер', at: { start: '2031-06-11', time: '08:00' } }, { now })
  const boat = readSchedule(w.dir).schedules.find((x) => x.name === 'Катер')
  await addEvent(w.plain, { thread: w.id, kind: 'decided', text: 'Перенесено: 07:00 → 08:00', entry: boat.id, source: { channel: 'day', entry: boat.id } })
  await takeInAll(w.sql, w.dir, now)
  assert.equal((await w.events(w.id)).at(-1).state, 'open')
})

/** Two processes at once, each adding its entries to one calendar. A module is named by its address (`file://`): on Windows a bare path begins with «D:» and is no address. */
const url = (...at) => JSON.stringify(pathToFileURL(join(HERE, ...at)).href)
const hands = (dir, how, n) => Promise.all(['a', 'b', 'c'].map((who) => new Promise((done) => {
  execFile(process.execPath, ['--input-type=module', '-e', `
    import { editCalendar } from ${url('hand.mjs')}
    import { readSchedule, saveSchedule } from ${url('..', 'cron', 'pen.mjs')}
    const [dir, how, who, n] = process.argv.slice(1)
    for (let i = 0; i < Number(n); i++) { const add = (p) => { p.schedules.push({ id: who + i, time: '10:00' }) }
      if (how === 'hand') await editCalendar(dir, add); else { try { const p = readSchedule(dir); add(p); saveSchedule(dir, p) } catch {} await new Promise((r) => setImmediate(r)) } }
  `, dir, how, who, String(n)], (e, out, err) => done(e ? err : null))
})))

test('three processes write one calendar at once: every entry stays; the negative — the pen of before loses them; a hand whose process died is let go', async (t) => {
  const w = await world()
  assert.deepEqual(await hands(w.dir, 'hand', 100), [null, null, null])
  assert.equal(readSchedule(w.dir).schedules.length, 300)
  const x = await world()
  await hands(x.dir, 'pen', 100)
  const kept = readSchedule(x.dir).schedules.length
  assert.ok(kept < 300, `without the hand ${kept} of 300 stay`)
  t.diagnostic(`300 of 300 by the hand, ${kept} of 300 without it`)
  const lock = join(w.dir, 'data', '.engine.lock')
  writeFileSync(lock, '999999') // a process that is no more
  assert.equal(await withHand(w.dir, () => 'taken'), 'taken')
  assert.throws(() => readFileSync(lock), /ENOENT/, 'and let go after')
  // the computer slept with the lock in a living hand: the file looks an hour old, and it is still taken
  writeFileSync(lock, `${process.pid}`); utimesSync(lock, new Date(), new Date(Date.now() - 3_600_000))
  let got = false
  const waits = withHand(w.dir, () => { got = true })
  await new Promise((r) => setTimeout(r, 400))
  assert.equal(got, false, 'a living hand is not robbed for the age of its file')
  unlinkSync(lock); await waits; assert.equal(got, true)
  await assert.rejects(withHand(w.dir, () => withHand(w.dir, () => 1)), /taken already/)
})
