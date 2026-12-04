// Samples of a file's time (node step 912-5; npm run test:projects): a real SQLite in memory, the calendar a plain object, the clock a
// fixed Date — what binds an entry to a file or a step, what its minute may do and writes, what closing switches off, and the person's
// «overdue / yesterday / today / tomorrow». Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addEvent, addThread, ensureTables, getNode, listEvents, setNext, setState, setStep } from './threads.mjs'
import { agenda, alarmBrief, atMinute, bindExisting, fileHref, gate, noticeText, planNext, planStep, switchOff } from './clock.mjs'
import { boundWhy, newEntry, parseAt } from '../cron/pen.mjs'
import { isOff, occursOn, hm } from '../cron/occurs.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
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
  const a = await planNext(sql, plan, id, { step: 'Спросить, решили ли покупать новый', at: parseAt('2026-12-03 10:00') }, ctx)
  await setNext(sql, id, { step: 'Спросить, решили ли покупать новый', entry: a.entry.id })
  assert.equal(a.entry.event, 'node-notice')
  assert.equal(a.entry.thread, id)
  assert.equal(a.entry.project, 'home/repairs')
  assert.equal(a.entry.step, undefined)
  assert.equal((await getNode(sql, id)).next_entry, a.entry.id)
  const b = await planNext(sql, plan, id, { step: 'Спросить про доставку', at: parseAt('2026-12-04 11:00'), mode: 'work' }, ctx)
  assert.equal(b.dropped?.id, a.entry.id, 'the unfired next entry is replaced, never left to fire')
  assert.deepEqual(plan.schedules.map((s) => s.id), [b.entry.id])
  assert.equal(b.entry.event, 'agent-task')
})

test('a planned step on the clock: its id is born first, the entry names the step and the file, the step holds the entry', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry, stepId } = await planStep(sql, plan, id, { text: 'Написать компании А про доставку на Тенерифе', at: parseAt('2026-12-03 13:00'), say: 'Компания А ответила про доставку?' }, ctx)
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
  assert.throws(() => newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', step: 'aaaaaaaaaaaaaa' }, { events: EVENTS, now: NOW }), /names its file/)
  assert.throws(() => newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', thread: '../core' }, { events: EVENTS, now: NOW }), /not an id/)
  assert.equal(parseAt('2026-12-05 25:00'), null)
  const s = newEntry(plan, { event: 'node-notice', name: 'x', time: '10:00', repeat: 'once', start: '2026-12-05', thread: 'mabc1234ffff0000' }, { events: EVENTS, now: NOW })
  assert.match(boundWhy(s), /belongs to the file mabc1234ffff0000.*npm run projects/)
  assert.equal(boundWhy({ id: 'plain' }), null)
  const sql = await fresh()
  const id = await drawer(sql)
  await setState(sql, id, 'cancelled', 'Купили новый в другом месте')
  await assert.rejects(planNext(sql, plan0(), id, { step: 'x', at: parseAt('2026-12-05 10:00') }, ctx), /is cancelled — reopen it first/)
})

test('an entry written by `calendar add` joins a file; one that belongs to another file is refused', () => {
  const plan = plan0()
  const s = newEntry(plan, { event: 'node-notice', name: 'Звонок', time: '10:00', repeat: 'once', start: '2026-12-05' }, { events: EVENTS, now: NOW })
  plan.schedules.push(s)
  bindExisting(plan, s.id, { thread: 'mabc1234ffff0000', step: 'mabc1234ffff0001', project: 'home/repairs' })
  assert.equal(s.thread, 'mabc1234ffff0000')
  assert.equal(s.step, 'mabc1234ffff0001')
  assert.throws(() => bindExisting(plan, s.id, { thread: 'mzzz1234ffff0000' }), /belongs to the file/)
  assert.throws(() => bindExisting(plan, 'nope', { thread: 'mabc1234ffff0000' }), /no calendar entry/)
})

async function plannedStep(sql, plan, id, text, at, input = {}) {
  const { entry, stepId } = await planStep(sql, plan, id, { text, at: parseAt(at), ...input }, ctx)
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
  const r = await atMinute(sql, entry, async (g) => { calls.push(g.file.id); return { ok: true, detail: 'main chat: sent' } })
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
    const r = await atMinute(sql, entry, async () => { sent++; return { ok: true, detail: 'sent' } })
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
  const old = await planNext(sql, plan, id, { step: 'Первый шаг', at: parseAt('2026-12-03 14:00') }, ctx)
  await setNext(sql, id, { step: 'Первый шаг', entry: old.entry.id })
  const next = await planNext(sql, plan, id, { step: 'Второй шаг', at: parseAt('2026-12-03 15:00') }, ctx)
  await setNext(sql, id, { step: 'Второй шаг', entry: next.entry.id })
  assert.match((await gate(sql, old.entry)).why, /another next step/)
  assert.equal((await gate(sql, next.entry)).fire, true)
  assert.match((await gate(sql, { ...entry, thread: 'mnone000000000000' })).why, /not in this element/)
})

test('negative: the handler reached nobody — no reminder on the timeline, the step stays planned (the run log names the error)', async () => {
  const sql = await fresh()
  const id = await drawer(sql)
  const plan = plan0()
  const { entry, stepId } = await plannedStep(sql, plan, id, 'Спросить про цену', '2026-12-03 13:00')
  const before = (await listEvents(sql, id)).length
  const r = await atMinute(sql, entry, async () => ({ ok: false, detail: 'the core did not answer' }))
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
  const daily = (await planNext(sql, plan, id, { step: 'Каждый день: проверить почту', at: parseAt('2026-12-01 08:00'), repeat: 'daily' }, ctx)).entry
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
