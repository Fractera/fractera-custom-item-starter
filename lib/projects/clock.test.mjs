// Samples of a file's time (node step 912-5, 914; npm run test:projects): a real SQLite in memory, the calendar a plain object, the clock a
// fixed Date — what binds an entry to a file or a step, what its minute may do and writes, what closing switches off, and the person's
// «overdue / yesterday / today / tomorrow». Exit code 1 on any miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setState, setStep } from './threads.mjs'
import { BACKOFF_DAYS, MINUTE_FILES_MAX, agenda, alarmBrief, armChecks, atMinute, bindExisting, coreDelivered, defaultAt, fileHref, gate, isCheck, isQuiet, keepTimes, minuteText, nextCheck, noticeText, ownFiles, planNext, planStep, reviewTask, switchOff, timeLost, togetherAtMinute } from './clock.mjs'
import { boundWhy, newEntry, parseAt } from '../cron/pen.mjs'
import { isOff, occursOn, hm } from '../cron/occurs.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
// the samples keep their calendar in memory; the folder is the engine's: its lock lives there
const DIR = mkdtempSync(join(tmpdir(), 'clock-test-'))
after(() => rmSync(DIR, { recursive: true, force: true }))
const EVENTS = ['node-notice', 'telegram-message', 'agent-task']
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const plan0 = () => ({ repeatsPaused: false, schedules: [] })
// Thursday 2026-12-03 09:00 on this computer's clock — «yesterday» is Wednesday, «tomorrow» Friday
const NOW = new Date(2026, 11, 3, 9, 0)
const EARLIER = new Date(2026, 11, 1, 8, 0)
const ctx = { events: EVENTS, now: EARLIER }
// the runner's own rule (lib/cron/due.ts → dueAt), over the same plain module
const dueAt = (plan, minute) => plan.schedules.filter((s) => s.time === hm(minute) && !isOff(plan, s) && occursOn(s, minute))

async function drawer(sql) {
  const f = await addThread(sql, { project: 'home/repairs', title: 'Сломался ящик комода', text: 'Юля: сломался ящик, где отремонтировать?' })
  return f.id
}

test('a file\'s next step on the clock: one entry that names the file, the file holds only its id; a new next step drops the unfired one', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const a = await planNext(plan, await getNode(sql, id), { step: 'Спросить, решили ли покупать новый', at: parseAt('2026-12-03 10:00') }, ctx)
  await setNext(sql, id, { step: 'Спросить, решили ли покупать новый', entry: a.entry.id })
  assert.equal(a.entry.event, 'node-notice')
  assert.equal(a.entry.thread, id)
  assert.equal(a.entry.project, 'home/repairs')
  assert.equal(a.entry.step, undefined)
  assert.equal((await getNode(sql, id)).next_entry, a.entry.id)
  const b = await planNext(plan, await getNode(sql, id), { step: 'Спросить про доставку', at: parseAt('2026-12-04 11:00'), mode: 'work' }, ctx)
  assert.equal(b.dropped?.id, a.entry.id, 'the unfired next entry is replaced, never left to fire')
  assert.deepEqual(plan.schedules.map((s) => s.id), [b.entry.id])
  assert.equal(b.entry.event, 'agent-task')
})

test('a planned step on the clock: its id is born first, the entry names the step and the file, the step holds the entry', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry, stepId } = await planStep(plan, await getNode(sql, id), { text: 'Написать компании А про доставку на Тенерифе', at: parseAt('2026-12-03 13:00'), say: 'Компания А ответила про доставку?' }, ctx)
  await addEvent(sql, { id: stepId, thread: id, kind: 'sent', text: 'Написать компании А про доставку на Тенерифе', status: 'planned', entry: entry.id })
  const [step] = (await listEvents(sql, id)).filter((e) => e.id === stepId)
  assert.equal(step.entry, entry.id)
  assert.equal(entry.step, stepId)
  assert.equal(entry.thread, id)
  assert.equal(entry.message, 'Компания А ответила про доставку?')
})

test('negative: the pen refuses a minute behind, a step without its file, a foreign id; the calendar command refuses a bound entry', async () => {
  const plan = plan0()
  assert.throws(() => newEntry(plan, { event: 'node-notice', name: 'x', time: '08:00', repeat: 'once', start: '2026-12-01' }, { events: EVENTS, now: NOW }), /already passed/)
  assert.throws(() => newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', step: 'aaaaaaaaaaaaaa' }, { events: EVENTS, now: NOW }), /names its matter/)
  assert.throws(() => newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', thread: '../core' }, { events: EVENTS, now: NOW }), /not an id/)
  assert.equal(parseAt('2026-12-05 25:00'), null)
  const s = newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', thread: 'mabc1234ffff0000' }, { events: EVENTS, now: NOW })
  assert.match(boundWhy(s), /belongs to the matter mabc1234ffff0000.*npm run projects/)
  assert.equal(boundWhy({ id: 'plain' }), null)
  const sql = await fresh()
  const id = await drawer(sql)
  await setState(sql, id, 'cancelled', 'Купили новый в другом месте')
  const file = await getNode(sql, id)
  assert.throws(() => planNext(plan0(), file, { step: 'x', at: parseAt('2026-12-05 10:00') }, ctx), /is cancelled — reopen it first/)
})

test('an entry written by `calendar add` joins a file; one that belongs to another file is refused', () => {
  const plan = plan0()
  const s = newEntry(plan, { event: 'node-notice', name: 'Звонок', time: '10:00', repeat: 'once', start: '2026-12-05' }, { events: EVENTS, now: NOW })
  plan.schedules.push(s)
  bindExisting(plan, s.id, { thread: 'mabc1234ffff0000', step: 'mabc1234ffff0001', project: 'home/repairs' })
  assert.equal(s.thread, 'mabc1234ffff0000')
  assert.equal(s.step, 'mabc1234ffff0001')
  assert.throws(() => bindExisting(plan, s.id, { thread: 'mzzz1234ffff0000' }), /belongs to the matter/)
  assert.throws(() => bindExisting(plan, 'nope', { thread: 'mabc1234ffff0000' }), /no calendar entry/)
})

async function plannedStep(sql, plan, id, text, at, input = {}) {
  const { entry, stepId } = await planStep(plan, await getNode(sql, id), { text, at: parseAt(at), ...input }, ctx)
  await addEvent(sql, { id: stepId, thread: id, kind: 'sent', text, status: 'planned', entry: entry.id, parent: input.parent })
  return { entry, stepId }
}

test('the minute: the gate lets it through, the handler reaches the person, ONE reminder beside its step, the step in progress', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const fork = await addEvent(sql, { thread: id, kind: 'decided', text: 'Лучше купить новый', status: 'done' })
  const { entry, stepId } = await plannedStep(sql, plan, id, 'Написать компании Б в Telegram', '2026-12-03 13:00', { parent: fork.id })
  const before = (await listEvents(sql, id)).length
  const calls = []
  const r = await atMinute(sql, DIR, entry, async (g) => { calls.push(g.file.id); return { ok: true, detail: 'main chat: sent' } })
  assert.equal(r.ok, true)
  assert.equal(calls.length, 1)
  const events = await listEvents(sql, id)
  assert.equal(events.length, before + 1, 'exactly one event appended')
  const reminder = events.find((e) => e.kind === 'reminder')
  assert.equal(reminder.parent, fork.id, 'a sibling of its step — the branch does not deepen')
  assert.equal(reminder.entry, entry.id)
  assert.equal(reminder.source.channel, 'cron')
  assert.equal(events.find((e) => e.id === stepId).status, 'active')
})

test('negative: a done or cancelled file, a done step, an old next step, a gone file — nothing is sent, nothing is written', async () => {
  for (const close of ['done', 'cancelled']) {
    const sql = await fresh()
    const id = await drawer(sql)
    const plan = plan0()
    const { entry } = await plannedStep(sql, plan, id, 'Спросить про цену', '2026-12-03 13:00')
    await setState(sql, id, close, 'закрыто')
    const before = (await listEvents(sql, id)).length
    let sent = 0
    const r = await atMinute(sql, DIR, entry, async () => { sent++; return { ok: true, detail: 'sent' } })
    assert.equal(r.ok, false)
    assert.match(r.detail, new RegExp(`is ${close}`))
    assert.equal(sent, 0, `a ${close} file's entry reaches nobody`)
    assert.equal((await listEvents(sql, id)).length, before, `a ${close} file gets no event`)
  }
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry, stepId } = await plannedStep(sql, plan, id, 'Спросить про цену', '2026-12-03 13:00')
  await setStep(sql, stepId, 'done', { result: 'Ответили: 40 €' })
  assert.equal((await gate(sql, entry)).fire, false)
  const old = await planNext(plan, await getNode(sql, id), { step: 'Первый шаг', at: parseAt('2026-12-03 14:00') }, ctx)
  await setNext(sql, id, { step: 'Первый шаг', entry: old.entry.id })
  const next = await planNext(plan, await getNode(sql, id), { step: 'Второй шаг', at: parseAt('2026-12-03 15:00') }, ctx)
  await setNext(sql, id, { step: 'Второй шаг', entry: next.entry.id })
  assert.match((await gate(sql, old.entry)).why, /another nearest event/)
  assert.equal((await gate(sql, next.entry)).fire, true)
  assert.match((await gate(sql, { ...entry, thread: 'mnone000000000000' })).why, /not in this element/)
})

test('negative: the handler reached nobody — no reminder on the timeline, the step stays planned (the run log names the error)', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry, stepId } = await plannedStep(sql, plan, id, 'Спросить про цену', '2026-12-03 13:00')
  const before = (await listEvents(sql, id)).length
  const r = await atMinute(sql, DIR, entry, async () => ({ ok: false, detail: 'the core did not answer' }))
  assert.equal(r.ok, false)
  assert.equal((await listEvents(sql, id)).length, before)
  assert.equal((await listEvents(sql, id)).find((e) => e.id === stepId).status, 'planned')
})

test('closing switches the entries that can still fire off; a minute already behind stays as history; the clock then skips them', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const past = await plannedStep(sql, plan, id, 'Уже было', '2026-12-02 10:00')
  const ahead = await plannedStep(sql, plan, id, 'Впереди', '2026-12-04 10:00')
  const weekly = newEntry(plan, { event: 'node-notice', name: 'Каждую пятницу', time: '10:00', repeat: 'weekly', start: '2026-12-04', thread: id, project: 'home/repairs' }, ctx)
  plan.schedules.push(weekly)
  const off = switchOff(plan, { thread: id, now: NOW })
  assert.deepEqual(off.sort(), [ahead.entry.id, weekly.id].sort())
  assert.equal(plan.schedules.find((s) => s.id === past.entry.id).enabled, true)
  assert.equal(dueAt(plan, new Date(2026, 11, 4, 10, 0)).length, 0, 'nothing of the closed file is due on Friday')
  const plan2 = plan0()
  const a = await plannedStep(sql, plan2, id, 'Шаг А', '2026-12-04 10:00')
  const b = await plannedStep(sql, plan2, id, 'Шаг Б', '2026-12-04 11:00')
  assert.deepEqual(switchOff(plan2, { thread: id, step: a.stepId, now: NOW }), [a.entry.id])
  assert.equal(plan2.schedules.find((s) => s.id === b.entry.id).enabled, true)
})

test('the main chat\'s words carry the file and its full link; the page address is the Mini App\'s file', async () => {
  const href = fileHref({ project: 'home/repairs', id: 'mabc1234ffff0000' }, 'ru')
  assert.equal(href, '/ru/tg/projects/home/repairs/mabc1234ffff0000')
  const text = noticeText({ name: 'x', message: 'Юля, решили покупать новый ящик?' }, { title: 'Сломался ящик комода', link: `https://shop.example.com${href}` })
  assert.equal(text, `Юля, решили покупать новый ящик?\n💬 «Сломался ящик комода» — https://shop.example.com${href}`)
  assert.doesNotMatch(noticeText({ name: 'Шаг' }, { title: 'Файл', link: null }), /http/)
})

test('agenda (Roma 3630): overdue — one-time minutes behind and not done; a day — what fires then; closed files and repeats never overdue', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const other = (await addThread(sql, { project: 'social/instagram', title: 'Пост о токенизации', text: 'пост' })).id
  const gone = (await addThread(sql, { project: 'home/repairs', title: 'Отменённое', text: 'x' })).id
  const plan = plan0()
  const late = await plannedStep(sql, plan, id, 'Спросить компанию А', '2026-12-02 10:00')
  const doneYesterday = await plannedStep(sql, plan, id, 'Спросить компанию Б', '2026-12-02 12:00')
  await setStep(sql, doneYesterday.stepId, 'done', { result: 'ответили' })
  const today = await plannedStep(sql, plan, other, 'Выложить пост', '2026-12-03 18:00')
  const tomorrow = await plannedStep(sql, plan, id, 'Забрать ящик', '2026-12-04 10:00')
  const closed = await plannedStep(sql, plan, gone, 'Не нужно', '2026-12-02 09:00')
  await setState(sql, gone, 'cancelled', 'не нужно')
  const daily = (await planNext(plan, await getNode(sql, id), { step: 'Каждый день: проверить почту', at: parseAt('2026-12-01 08:00'), repeat: 'daily' }, ctx)).entry
  await setNext(sql, id, { step: 'Каждый день: проверить почту', entry: daily.id })
  const ids = (list) => list.map((x) => x.entry)
  const overdue = await agenda(sql, plan, { which: 'overdue', now: NOW })
  assert.deepEqual(ids(overdue), [late.entry.id], 'only the one-time step behind and not done; the daily entry has no deadline')
  assert.equal(overdue[0].file.title, 'Сломался ящик комода')
  assert.equal(overdue[0].step.status, 'planned')
  const yesterday = await agenda(sql, plan, { which: 'yesterday', now: NOW })
  assert.deepEqual(yesterday.map((x) => [x.time, x.overdue, x.done]), [['08:00', false, false], ['10:00', true, false], ['12:00', false, true]])
  assert.deepEqual(ids(await agenda(sql, plan, { which: 'today', now: NOW })).length, 2, 'today: the daily one and the post')
  assert.deepEqual(ids(await agenda(sql, plan, { which: 'tomorrow', now: NOW })).filter((x) => x !== daily.id), [tomorrow.entry.id])
  assert.deepEqual(ids(await agenda(sql, plan, { which: 'today', now: NOW, project: 'social/instagram' })), [today.entry.id])
  assert.equal(ids(await agenda(sql, plan, { which: '2026-12-02', now: NOW })).includes(closed.entry.id), false, 'a cancelled file lists nothing')
  await assert.rejects(agenda(sql, plan, { which: 'someday', now: NOW }), /overdue \| yesterday/)
})

test('the work mode: the alarm wakes the agent with the file as it stands at the minute, the step it is the clock of first', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const { entry } = await plannedStep(sql, plan0(), id, 'Проверить почту: ответила ли компания А', '2026-12-03 13:00', { mode: 'work' })
  assert.equal(entry.event, 'agent-task')
  const brief = await alarmBrief(sql, await gate(sql, entry))
  assert.match(brief, /^«Сломался ящик комода» in home\/repairs · open/)
  assert.match(brief, /the step they pressed: sent, planned — «Проверить почту: ответила ли компания А»/)
  assert.match(brief, new RegExp(`npm run projects -- brief ${id}$`))
  assert.ok(brief.length <= 600)
})

// ── 914: a file that is not closed always holds a time (Roma 3744, 3748; his approval, card 12ecf0d0) ──────────────────────────────

const at = (s) => { const [y, m, d] = s.start.split('-').map(Number); const [h, mi] = s.time.split(':').map(Number); return new Date(y, m - 1, d, h, mi) }
const unix = (d) => Math.floor(d.getTime() / 1000)
/** What the command and the element's minute do: the checks into the plan, then the file holds the entry (only while it holds what was read). */
async function arm(sql, plan, want, now, drop = false) {
  const [a] = armChecks(plan, [want], { events: EVENTS, now }, { drop })
  const r = await setNext(sql, want.file.id, { step: want.file.next_step, entry: a.entry.id, holding: want.file.next_entry })
  return { ...a, skipped: Boolean(r.skipped) }
}

test('914: a file is born with its check — tomorrow at 10:00, a nudge the code set; the time the person agreed replaces it', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry } = await arm(sql, plan, { file: await getNode(sql, id), at: defaultAt(NOW), check: 0 }, NOW, true)
  assert.deepEqual([entry.start, entry.time, entry.event, entry.repeat, entry.check, entry.thread, entry.project], ['2026-12-04', '10:00', 'node-notice', 'once', 0, id, 'home/repairs'])
  assert.equal(isCheck(entry), true)
  assert.equal((await getNode(sql, id)).next_entry, entry.id, 'the file holds only the id of its check')
  assert.equal((await gate(sql, entry)).fire, true)
  const agreed = await planNext(plan, await getNode(sql, id), { step: 'Спросить, пришёл ли мастер', at: parseAt('2026-12-05 18:00') }, { events: EVENTS, now: NOW })
  assert.equal(agreed.dropped?.id, entry.id, 'the agreed time replaces the check — it never fires beside it')
  assert.equal(isCheck(agreed.entry), false)
  assert.deepEqual(plan.schedules.map((s) => s.id), [agreed.entry.id])
})

test('914: a check that fired with nothing new re-arms itself — 1, 3, 7, 30 and 30 days at its hour; anything new — 1 day again', async () => {
  const sql = await fresh()
  // born on the samples' clock, before its first check (the real clock would put its first words after every check of the sample)
  const id = (await addThread(sql, { project: 'home/repairs', title: 'Сломался ящик комода', text: 'Юля: сломался ящик', at: unix(NOW) - 60 })).id
  const plan = plan0()
  let { entry } = await arm(sql, plan, { file: await getNode(sql, id), at: defaultAt(NOW), check: 0 }, NOW, true)
  const pauses = []
  for (let i = 0; i < 5; i++) {
    const minute = at(entry)
    assert.equal((await togetherAtMinute(sql, DIR, [entry], async () => ({ ok: true, detail: 'sent' }))).get(entry.id).ok, true)
    const wants = await keepTimes(sql, plan, { now: minute })
    assert.deepEqual(wants.map((w) => [w.file.id, w.why]), [[id, 'behind']])
    entry = (await arm(sql, plan, wants[0], minute)).entry
    pauses.push(Math.round((at(entry) - minute) / 86_400_000))
    assert.equal(entry.time, '10:00')
    assert.equal((await getNode(sql, id)).next_entry, entry.id)
  }
  assert.deepEqual(pauses, [...BACKOFF_DAYS, 30])
  assert.equal(entry.check, 5)
  // the person answered between two checks (an event after the check was set) — the pause starts again at one day
  const minute = at(entry)
  await addEvent(sql, { thread: id, kind: 'reply', text: 'Юля: мастер придёт в пятницу', at: unix(minute) - 3600 })
  const [w] = await keepTimes(sql, plan, { now: minute })
  assert.deepEqual([w.check, Math.round((at(w.at) - minute) / 86_400_000)], [1, 1])
  // an agreed time that fired with nothing new — its file is re-armed at that time's hour, one day later
  const sql2 = await fresh()
  const id2 = await drawer(sql2)
  const plan2 = plan0()
  const agreed = await planNext(plan2, await getNode(sql2, id2), { step: 'Спросить про мастера', at: parseAt('2026-12-05 18:30') }, ctx)
  await setNext(sql2, id2, { step: 'Спросить про мастера', entry: agreed.entry.id })
  const [w2] = await keepTimes(sql2, plan2, { now: at(agreed.entry) })
  assert.deepEqual([w2.at, w2.check], [{ start: '2026-12-06', time: '18:30' }, 1])
})

test('914 negative: closed files, a quiet file, an entry the person switched off, a time ahead — the safety line arms nothing', async () => {
  const sql = await fresh()
  const plan = plan0()
  const files = {}
  for (const name of ['done', 'cancelled', 'quiet', 'off', 'ahead']) {
    files[name] = await drawer(sql)
    await arm(sql, plan, { file: await getNode(sql, files[name]), at: defaultAt(NOW), check: 0 }, NOW, true)
  }
  await setState(sql, files.done, 'done', 'починили')
  await setState(sql, files.cancelled, 'cancelled', 'купили новый')
  switchOff(plan, { thread: files.quiet, now: NOW })
  await setState(sql, files.quiet, 'waiting', 'не напоминай про ящик')
  await setNext(sql, files.quiet, { step: null, entry: null })
  assert.equal(isQuiet(await getNode(sql, files.quiet)), true)
  plan.schedules.find((s) => s.thread === files.off).enabled = false
  const ahead = await planNext(plan, await getNode(sql, files.ahead), { step: 'Через неделю', at: parseAt('2026-12-11 10:00') }, ctx)
  await setNext(sql, files.ahead, { step: 'Через неделю', entry: ahead.entry.id })
  const after = new Date(2026, 11, 4, 10, 1)
  assert.deepEqual((await keepTimes(sql, plan, { now: after })).map((w) => w.file.id), [], 'nothing of them is armed after their minute')
  // the gate keeps a closed file's check from firing even when it is switched on again by hand
  const doneEntry = plan.schedules.find((s) => s.thread === files.done)
  doneEntry.enabled = true
  let sent = 0
  const r = await togetherAtMinute(sql, DIR, [doneEntry], async () => { sent++; return { ok: true, detail: 'sent' } })
  assert.equal(sent, 0)
  assert.match(r.get(doneEntry.id).detail, /is done/)
  assert.equal(timeLost(plan, await getNode(sql, files.done), after), 'behind', 'its time is behind, yet a closed file is never re-armed')
})

test('914: the safety line re-arms a file whose entry was removed by hand, a waiting file with a time, a file the computer slept past', async () => {
  const sql = await fresh()
  const plan = plan0()
  const gone = await drawer(sql)
  const waiting = await drawer(sql)
  const slept = await drawer(sql)
  const legacy = await drawer(sql)
  for (const id of [gone, waiting, slept]) await arm(sql, plan, { file: await getNode(sql, id), at: defaultAt(NOW), check: 0 }, NOW, true)
  plan.schedules = plan.schedules.filter((s) => s.thread !== gone)
  await setState(sql, waiting, 'waiting', 'ждём ответа магазина')
  const late = new Date(2026, 11, 7, 12, 0) // three days after the 10:00 check of Friday, the computer was off
  const wants = await keepTimes(sql, plan, { now: late })
  const by = Object.fromEntries(wants.map((w) => [w.file.id, w]))
  assert.deepEqual(Object.keys(by).sort(), [gone, waiting, slept, legacy].sort())
  assert.deepEqual([by[gone].why, by[gone].at, by[gone].check], ['gone', { start: '2026-12-08', time: '10:00' }, 0])
  assert.deepEqual([by[legacy].why, by[legacy].at], ['none', { start: '2026-12-08', time: '10:00' }], 'a file born before 914 gets its check too')
  assert.deepEqual([by[slept].why, by[slept].at, by[slept].check], ['behind', { start: '2026-12-08', time: '10:00' }, 1], 'never a minute behind now')
  assert.equal(by[waiting].why, 'behind', 'waiting on someone else is not silence: its time is kept')
  assert.equal((await nextCheck(sql, plan, await getNode(sql, slept), new Date(2026, 11, 7, 9, 0))).at.start, '2026-12-07', 'the same day when its hour is still ahead')
})

test('914 negative: the agent set a time while the minute armed a check — the file keeps the agent\'s, the check is not held', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const first = await arm(sql, plan, { file: await getNode(sql, id), at: defaultAt(NOW), check: 0 }, NOW, true)
  const minute = at(first.entry)
  const [want] = await keepTimes(sql, plan, { now: minute })
  const agreed = await planNext(plan, await getNode(sql, id), { step: 'Позвонить мастеру', at: parseAt('2026-12-04 18:00') }, { events: EVENTS, now: minute })
  await setNext(sql, id, { step: 'Позвонить мастеру', entry: agreed.entry.id })
  const late = await arm(sql, plan, want, minute)
  assert.equal(late.skipped, true)
  assert.equal((await getNode(sql, id)).next_entry, agreed.entry.id)
})

test('914: the nudges of one minute go as ONE message — each file named once, a cancelled one left out; nobody reached — no timeline', async () => {
  const sql = await fresh()
  const plan = plan0()
  const a = await drawer(sql)
  const b = (await addThread(sql, { project: 'home/repairs', title: 'Доставка на Тенерифе', text: 'узнать про доставку' })).id
  const c = await drawer(sql)
  const ea = (await arm(sql, plan, { file: await getNode(sql, a), at: defaultAt(NOW), check: 0 }, NOW, true)).entry
  const eb = await planNext(plan, await getNode(sql, b), { step: 'Спросить компанию А', at: parseAt('2026-12-04 10:00'), say: 'Компания А ответила про доставку?' }, ctx)
  await setNext(sql, b, { step: 'Спросить компанию А', entry: eb.entry.id })
  const ec = (await arm(sql, plan, { file: await getNode(sql, c), at: defaultAt(NOW), check: 0 }, NOW, true)).entry
  await setState(sql, c, 'cancelled', 'не нужно')
  const minute = new Date(2026, 11, 4, 10, 0)
  assert.deepEqual(dueAt(plan, minute).map((s) => s.id).sort(), [ea.id, eb.entry.id, ec.id].sort())
  const calls = []
  const r = await togetherAtMinute(sql, DIR, dueAt(plan, minute), async (list) => { calls.push(list.map((x) => x.file.id)); return { ok: true, detail: 'stub: recorded' } })
  assert.equal(calls.length, 1, 'one send for the whole minute')
  assert.deepEqual(calls[0].sort(), [a, b].sort())
  assert.match(r.get(ea.id).detail, /one message for 2 files · the matter's timeline: a reminder/)
  assert.match(r.get(ec.id).detail, /not fired — .* is cancelled/)
  for (const id of [a, b]) assert.equal((await listEvents(sql, id)).filter((e) => e.kind === 'reminder').length, 1)
  // nobody reached — nothing written on any timeline
  const sql2 = await fresh()
  const d = await drawer(sql2)
  const ed = (await arm(sql2, plan0(), { file: await getNode(sql2, d), at: defaultAt(NOW), check: 0 }, NOW, true)).entry
  const r2 = await togetherAtMinute(sql2, DIR, [ed], async () => ({ ok: false, detail: 'the core did not answer' }))
  assert.equal(r2.get(ed.id).ok, false)
  assert.equal((await listEvents(sql2, d)).some((e) => e.kind === 'reminder'), false)
})

test('914: the words of a minute in the person\'s language — one file as before, many with a head, at most eight named, the door\'s 1500', () => {
  const check = (title) => ({ s: { name: `🔔 «${title}»`, check: 0 }, title, link: `https://shop.example.com/ru/tg/projects/home/repairs/${'x'.repeat(16)}` })
  const said = (title, message) => ({ s: { name: 'Шаг', message }, title, link: null })
  const one = minuteText([check('Сломался ящик комода')], 'ru')
  assert.equal(one.own, '⏰ Как продвигается «Сломался ящик комода»?\nУже не актуально — скажи «не напоминай про …», и я замолчу.')
  assert.match(one.main, /^Как продвигается «Сломался ящик комода»\? — https:\/\/shop\.example\.com\/ru\/tg\/projects\/home\/repairs\/x{16}\n/)
  assert.equal(minuteText([said('Ящик', 'Юля, решили покупать новый?')], 'ru').main, 'Юля, решили покупать новый?\n💬 «Ящик»', 'an agreed nudge keeps its 912-5 form')
  const two = minuteText([check('Сломался ящик комода'), said('Доставка на Тенерифе', 'Компания А ответила?')], 'ru')
  assert.equal(two.own, '⏰ Пора вспомнить о делах:\n• Как продвигается «Сломался ящик комода»?\n• «Доставка на Тенерифе»: Компания А ответила?\nУже не актуально — скажи «не напоминай про …», и я замолчу.')
  assert.match(minuteText([check('Drawer'), check('Delivery')], 'en').own, /^⏰ Time to look at these matters:\n• How is «Drawer» going\?/)
  const ten = minuteText(Array.from({ length: 10 }, (_, i) => check(`Дело ${i + 1} ${'д'.repeat(100)}`)), 'ru')
  assert.equal(ten.own.split('\n').filter((l) => l.startsWith('• ')).length, MINUTE_FILES_MAX)
  assert.match(ten.own, /…и ещё 2 — все в «Проектах»/)
  assert.ok(ten.main.length <= 1500, `the main chat's text fits the core's door (${ten.main.length})`)
  assert.match(ten.main, /…и ещё \d+ — все в «Проектах»/)
  assert.ok(!/https:\/\/\S*$/m.test(ten.main.split('\n').slice(0, -2).join('\n')) || ten.main.split('\n').every((l) => !l.startsWith('• ') || /x{16}$/.test(l)), 'no link cut in half')
})

test('989-10: the minute\'s matters as the core\'s notice carries them — file, entry, step, title, the Mini App path; at most eight', () => {
  const file = (id, title) => ({ id, project: 'home/repairs', title })
  const items = [
    { s: { id: 'e-1', step: null }, file: file('mxpdvinxf903a71f', 'Сломался ящик комода') },
    { s: { id: 'e-2', step: 'mxrfzq0000000001' }, file: file('mxrfznot60536553', 'я'.repeat(200)) },
  ]
  const two = ownFiles(items, 'ru')
  assert.deepEqual(two[0], { thread: 'mxpdvinxf903a71f', entry: 'e-1', step: null, title: 'Сломался ящик комода', href: '/ru/tg/projects/home/repairs/mxpdvinxf903a71f' })
  assert.equal(two[1].step, 'mxrfzq0000000001')
  assert.equal(two[1].title.length, 120, 'a long title is clipped to the core\'s 120')
  assert.equal(two[0].href, fileHref(items[0].file, 'ru'), 'the same path as the file\'s own button')
  const nine = Array.from({ length: 9 }, (_, i) => ({ s: { id: `e-${i}` }, file: file(`mxpdvinxf903a7${String(i).padStart(2, '0')}`, `Дело ${i}`) }))
  assert.equal(ownFiles(nine, 'en').length, MINUTE_FILES_MAX)
})

test('989-10: the core delivered the own copy only when its answer counts one; an older core\'s answer → the element sends its own', () => {
  assert.equal(coreDelivered({ ok: true, own: 1 }), true)
  assert.equal(coreDelivered({ ok: false, own: 1 }), true, 'the main chat failed, the element\'s chat has it — no second copy')
  // NEGATIVE: an older core says nothing; a new core that reached nobody there; no answer at all
  assert.equal(coreDelivered({ ok: true, own: null }), false)
  assert.equal(coreDelivered({ ok: true }), false)
  assert.equal(coreDelivered({ ok: true, own: 0 }), false)
  assert.equal(coreDelivered(null), false)
})

test('989-14: the secretary\'s review task — the two commands, each matter with its id, place and check, its brief, never a close by itself', () => {
  const parts = [
    { file: { id: 'mxpdvinxf903a71f', title: 'Ремонт выдвижного ящика', project: 'home/upkeep' }, s: { id: 'e-10', check: 3 }, brief: 'BRIEF-A: last step 12 days ago' },
    { file: { id: 'mxrfznot60536553', title: 'Заменить кран', project: 'home/dom' }, s: { id: 'e-11', check: 0 }, brief: 'BRIEF-B' },
  ]
  const t = reviewTask(parts, 'ru')
  assert.match(t, /npm run projects -- check <id> --at/)
  assert.match(t, /npm run projects -- ask "<one short question>" --file <id>/)
  assert.match(t, /Never close a matter yourself/)
  assert.match(t, /The person's language: ru/)
  assert.match(t, /1\. file mxpdvinxf903a71f «Ремонт выдвижного ящика» \(home\/upkeep\) · check e-10 · 3 check\(s\) in a row with nothing new\nBRIEF-A/)
  assert.match(t, /2\. file mxrfznot60536553 «Заменить кран» \(home\/dom\) · check e-11\nBRIEF-B/)
  assert.ok(reviewTask(Array.from({ length: 50 }, () => ({ ...parts[0], brief: 'я'.repeat(2000) })), 'ru').length <= 30_000)
})
