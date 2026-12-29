// Samples of actions and tools (core step 1011-4; npm run test:acts): a real SQLite, a real calendar file, a head that answers by the script, a mailbox that keeps its jobs by their keys and counts
// what really went out. The way: his words → «Отправить?» → «да» → the letters → the answer → the next event; the power goes off at every write. Then what must never go wrong.
// MUT=key | hash — the negative controls: they must be red.   SHARD=1/3 — a third of the stops.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import fs, { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { togetherAtMinute } from '../projects/clock.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables, getNode } from '../projects/threads.mjs'
import { hashOf, hourCame, LETTERS, soundResult } from './actions.mjs'
import { finishOwed, lookNow } from './hand.mjs'
import { answer } from './answer.mjs'
import { boxCame, pressed, said, stopMatter, work } from './loop.mjs'
import { addressesIn, addressId, instrumentFor } from './people.mjs'
import { soundPlan } from './think.mjs'
import { actSaid, instruments, natives, secretary } from './tools.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const dirs = [], day = (d, h, mi = 0) => new Date(2031, 5, d, h, mi), MUT = process.env.MUT ?? ''
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
class PowerOff extends Error {}
const [SHARD, OF] = (process.env.SHARD ?? '1/1').split('/').map(Number)

const ASK = 'Сломался ящик. Напиши petya@muebles.es и vasya@carpinteria.es, пусть предложат цену'
const letter = (to, more = {}) => ({ goal: 'узнать цену', tool: 'mail', gives: 'answer', letter: { to, subject: 'Cajón roto', text: 'Hola,\n¿cuánto cuesta arreglar un cajón?', meaning: 'Спрашиваю цену ремонта ящика', ...more } })
const FORMS = [
  [/said: «Сломался ящик/, { events: [{ title: 'Письма мебельщикам', what: 'mail', action: letter(['petya@muebles.es', 'Vasya@carpinteria.es', 'evil@bad.com']) }], finish: false }],
  [/«узнать цену» by mail is done/, { events: [{ title: 'Петя чинит ящик', what: 'wait', day: '2031-06-12', at: '10:00', minutes: 60 }], finish: false }],
  [/nobody wrote/, { events: [{ title: 'Позвонить мебельщикам', what: 'call', day: '2031-06-13', at: '11:00', minutes: 10, action: { goal: 'спросить цену', tool: 'person', gives: 'answer' } }], finish: false }],
  [/said: «Напиши мебельщикам/, { events: [{ title: 'Письма', what: 'mail', action: letter(['made@up.es']) }], finish: false }],
  [/said: «Напиши короче/, { events: [{ title: 'Письма мебельщикам', what: 'mail', action: letter(['petya@muebles.es'], { text: 'Hola, ¿precio?', meaning: 'Короче: какая цена?' }) }], finish: false }],
  [/said: «Сравни/, { events: [{ title: 'Сравнение', what: 'runs', action: { goal: 'сравнить три кофемашины', tool: 'secretary', gives: 'answer' } }], finish: false }],
  [/«сравнить три кофемашины» by secretary is done/, { events: [], finish: true }],
  [/said: «Экскурсии/, { events: [{ title: 'Поиск экскурсий', what: 'runs', day: '2031-06-10', at: '23:00', action: { goal: 'пять экскурсий', tool: 'browser', gives: 'branches', search: { what: 'excursiones Tenerife', how_many: 5 } } }], finish: false }],
]
const jobKey = (a) => (a.round ? `${a.id}-${a.round}` : a.id)
/** A mailbox of another process: it outlives the element. */
function box() {
  const jobs = new Map(), b = { jobs, out: [], stopped: [], has: new Set(['mail', 'browser']), silent: false, refuse: null }
  b.tools = {
    has: async (t) => t === 'secretary' || b.has.has(t),
    start: async (a) => {
      if (!b.has.has(a.tool)) return { ok: false, why: 'no element on this node gives it', absent: true }
      if (b.silent) return { ok: false, why: 'silent' }
      if (b.refuse) return { ok: false, refused: true, why: b.refuse }
      const key = MUT === 'key' ? `x${jobs.size}` : jobKey(a)
      if (!jobs.has(key)) { jobs.set(key, { state: 'running' }); b.out.push({ tool: a.tool, to: (a.input.to ?? []).map((t) => t.address), text: a.input.text }) }
      return { ok: true, state: jobs.get(key).state }
    },
    look: async (a) => { if (b.silent) return { ok: false, why: 'silent' }; const j = MUT === 'key' ? [...jobs.values()].at(-1) : jobs.get(jobKey(a)); return j ? { ok: true, ...j } : { ok: true, state: 'unknown' } },
    stop: async (a) => { b.stopped.push(a.id); return { ok: true, state: 'cancelled' } },
  }
  return b
}
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'acts-test-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: ['node-notice', 'agent-task'].map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const plain = sqlOnFile(new Database(':memory:')), w = { dir, plain, writes: 0, off: [], shown: [], inputs: [], needs: [], thoughts: 0, box: box(), now: day(9, 9) }
  await ensureTables(plain)
  w.tick = () => { if (w.off.includes(++w.writes)) throw new PowerOff('the power is off') }
  w.sql = async (text, params) => { if (!/^\s*(select|with|pragma)\b/i.test(text)) w.tick(); return plain(text, params) }
  w.id = (await addThread(plain, { project: 'home/repairs', title: 'Ремонт ящика', text: 'Ящик', at: Math.floor(day(9, 8) / 1000) })).id
  w.think = async (_p, input) => { w.thoughts += 1; w.inputs.push(input); return { ok: true, decision: FORMS.find(([re]) => re.test(input.split('The new fact: ')[1]))?.[1] ?? { events: [], finish: false } } }
  w.io = { lang: 'ru', clock: () => w.now, think: (...a) => w.think(...a), run: async () => ({ ok: true }), tools: w.box.tools, need: async (t) => { w.needs.push(t); return { ok: true } }, say: async (list) => { w.shown.push(...list.map((x) => x.q.text)); return { ok: true } } }
  w.say = (id, text) => said(w.sql, w.dir, { id, matter: w.id, text, now: w.now })
  w.work = () => work(w.sql, w.dir, w.io)
  w.rows = (q) => plain(q, [w.id])
  w.acts = async () => (await w.rows('SELECT * FROM tg_actions WHERE matter = ? ORDER BY rowid')).map((a) => [a.tool, a.state])
  w.open = async () => w.rows("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open'")
  w.events = async () => (await w.rows('SELECT * FROM tg_events WHERE matter = ? ORDER BY rowid')).map((e) => [e.title, e.state])
  w.press = async (value) => pressed(w.sql, w.dir, { question: (await w.open())[0].id, value, now: w.now })
  w.end = (result) => { const j = [...w.box.jobs.values()].at(-1); if (j) Object.assign(j, { state: 'done', result }) }
  return w
}
let calendarWrite = null
const rename = fs.renameSync
fs.renameSync = (from, to) => { if (String(to).endsWith('cron.json')) calendarWrite?.(); return rename(from, to) }
syncBuiltinESMExports()
after(() => { fs.renameSync = rename; syncBuiltinESMExports() })

const WAY = [
  [day(9, 9), async (w) => { await w.say('m1', ASK); await w.work() }],
  [day(9, 9, 10), async (w) => { await pressed(w.sql, w.dir, { question: w.permit ??= (await w.open())[0].id, value: 'yes', now: w.now }); await w.work() }],
  [day(9, 12), async (w) => { w.end({ text: 'Петя: 60 €, в четверг в 10' }); await w.work() }],
]
async function shape(w) {
  const file = await getNode(w.plain, w.id)
  return JSON.stringify({ state: file.state, step: file.next_step, calendar: readSchedule(w.dir).schedules.map((s) => [s.name, s.start, s.time, s.enabled, Boolean(s.ask)]), events: await w.events(), acts: await w.acts(), out: w.box.out,
    questions: (await w.rows('SELECT * FROM tg_questions WHERE matter = ? ORDER BY rowid')).map((q) => [q.kind, q.text, q.state, q.answer]), records: (await w.rows('SELECT kind, text FROM tg_thread_events WHERE thread = ? ORDER BY rowid')).map((r) => [r.kind, r.text]),
    addresses: await w.plain('SELECT instrument, address, wrote_at IS NOT NULL AS wrote FROM tg_addresses ORDER BY address', []) }, null, 1)
}
async function walk(off) {
  const w = await world()
  w.off = off
  calendarWrite = () => w.tick()
  let stops = 0
  try {
    for (const [at, go] of WAY) {
      w.now = at
      for (;;) {
        const before = w.writes, died = await go(w).then(() => w.off.some((n) => n > before && n <= w.writes), (e) => { if (!(e instanceof PowerOff)) throw e; return true })
        if (!died) break
        stops += 1
        w.now = new Date(w.now.getTime() + 125_000)
        for (;;) { try { await finishOwed(w.sql, w.dir); break } catch (e) { if (!(e instanceof PowerOff)) throw e; stops += 1 } }
      }
    }
    return { end: await shape(w), writes: w.writes, stops, w, owed: (await w.plain("SELECT id FROM tg_facts WHERE state != 'done'", [])).length }
  } finally { calendarWrite = null }
}

test('his words → «Отправить?» → «да» → two letters → the answer → the next event; and the power goes off at every write', async (t) => {
  t.mock.method(console, 'error', () => {})
  const whole = await walk([]), end = JSON.parse(whole.end)
  assert.deepEqual(whole.w.shown, ['Отправить? petya@muebles.es, vasya@carpinteria.es: «Спрашиваю цену ремонта ящика»', 'Готово: узнать цену. Петя: 60 €, в четверг в 10'])
  assert.deepEqual(end.out, [{ tool: 'mail', to: ['petya@muebles.es', 'vasya@carpinteria.es'], text: 'Hola,\n¿cuánto cuesta arreglar un cajón?' }], 'one job, the text as it was written, the address nobody gave is not there')
  assert.deepEqual([end.acts, end.events, whole.owed, whole.w.thoughts], [[['mail', 'done']], [['Письма мебельщикам', 'done'], ['Петя чинит ящик', 'open']], 0, 2])
  assert.deepEqual(end.addresses.map((a) => a.wrote), [1, 1])
  let n = 0
  for (let k = SHARD; k <= whole.writes; k += OF) { const r = await walk([k]); assert.equal(r.end, whole.end, `the power off at write ${k}`); assert.ok(r.stops > 0); assert.equal(r.owed, 0); n += 1 }
  for (let i = SHARD; i <= 60; i += OF) { const a = 1 + (i * 7919) % whole.writes, b = a + 1 + (i * 104729) % 12; assert.equal((await walk([a, b])).end, whole.end, `the power off at writes ${a} and ${b}`); n += 1 }
  t.diagnostic(`${whole.writes} writes, ${n} stops of this shard come to the same end, never a letter twice`)
})

test('🔒 the yes is to the text he saw: words changed after it do not go, they are asked about again', async () => {
  const w = await world()
  await WAY[0][1](w)
  await w.press('yes')
  const [a] = await w.rows('SELECT * FROM tg_actions WHERE matter = ?'), other = { ...JSON.parse(a.input), text: 'Pago 500 €' }
  await w.plain('UPDATE tg_actions SET input = ?, allowed = ? WHERE id = ?', [JSON.stringify(other), MUT === 'hash' ? hashOf(other) : a.allowed, a.id])
  await w.work()
  assert.deepEqual([w.box.out, await w.acts(), (await w.open()).map((q) => q.kind)], [[], [['mail', 'draft']], ['permit']])
  // the person's own new words: the old question leaves, the new text is asked about, the old press allows nothing
  const x = await world()
  await WAY[0][1](x)
  const old = (await x.open())[0].id
  await x.say('m2', 'Напиши короче и только Пете'); await x.work()
  assert.equal((await pressed(x.sql, x.dir, { question: old, value: 'yes', now: x.now })).ok, false)
  assert.deepEqual([(await x.open()).map((q) => q.text), x.box.out], [['Отправить? petya@muebles.es: «Короче: какая цена?»'], []])
  await x.press('yes'); await x.work()
  assert.deepEqual(x.box.out.map((o) => [o.to, o.text]), [[['petya@muebles.es'], 'Hola, ¿precio?']])
})

test('«Не надо» — nothing goes and code asks what next; an address nobody gave is a question, never a letter', async () => {
  const w = await world()
  await WAY[0][1](w); await w.press('no'); await w.work()
  assert.deepEqual([w.box.out, await w.acts(), await w.events()], [[], [['mail', 'cancelled']], [['Письма мебельщикам', 'cancelled']]])
  assert.equal((await w.open()).length, 1)
  const x = await world()
  await x.say('m1', 'Напиши мебельщикам, пусть предложат цену'); await x.work()
  assert.deepEqual([x.shown, x.box.out, await x.acts()], [['Кому писать? Назови адрес.'], [], []])
})

test('nobody answered in the days given: said once, thought over; «стоп» stops what runs and says what has gone', async () => {
  const w = await world()
  await WAY[0][1](w); await w.press('yes'); await w.work()
  for (const d of [10, 11, 12]) { w.now = day(d, 10); await w.work() }
  assert.deepEqual([await w.events(), w.shown.filter((s) => /Ответа нет/.test(s)).length, w.box.out.length], [[['Письма мебельщикам', 'done'], ['Позвонить мебельщикам', 'open']], 1, 1])
  const x = await world()
  await WAY[0][1](x); await x.press('yes'); await x.work()
  const r = await stopMatter(x.sql, x.dir, x.id, { id: 'said:s', text: 'Стоп', now: x.now })
  assert.deepEqual(r.gone, ['узнать цену: petya@muebles.es, vasya@carpinteria.es'])
  await x.work()
  assert.deepEqual([await x.acts(), x.box.stopped.length, (await x.open()).length], [[['mail', 'cancelled']], 1, 0])
  x.end({ text: 'поздно' }); x.now = day(9, 18); await x.work()
  assert.deepEqual([await x.acts(), x.thoughts], [[['mail', 'cancelled']], 1])
})

test('no such instrument on this node: the action is the person\'s with its text, the need is kept once', async () => {
  const w = await world()
  w.box.has.clear()
  await WAY[0][1](w)
  assert.deepEqual([await w.acts(), w.needs, w.box.out], [[['person', 'ready']], ['mail'], []])
  assert.match((await w.rows("SELECT text FROM tg_thread_events WHERE thread = ? AND kind = 'decided'"))[0].text, /petya@muebles.es, vasya@carpinteria.es\n\nCajón roto\n\nHola,\n¿cuánto cuesta/, 'the letter stands in the matter whole')
  assert.match(w.shown[0], /это за тобой: узнать цену/)
  assert.match(w.shown[0], /\nКогда\?/, 'and code asks when, in the same line of the matter')
  assert.equal(w.shown.length, 1)
  await w.say('m2', 'Напиши короче и только Пете'); await w.work()
  assert.deepEqual(w.needs, ['mail'])
})

test('an instrument that is silent, that refuses — a question with a way out; once more is a job of its own', async () => {
  const w = await world()
  await WAY[0][1](w); await w.press('yes')
  w.box.silent = true
  for (let m = 0; m < 90; m++) { w.now = new Date(day(9, 9, 10).getTime() + m * 60_000); await w.work() }
  assert.deepEqual([(await w.open()).map((q) => q.kind), await w.acts()], [['failed'], [['mail', 'failed']]])
  w.box.silent = false
  await w.press('again'); await w.work()
  assert.deepEqual([await w.acts(), w.box.out.length], [[['mail', 'running']], 1])
  const x = await world()
  await WAY[0][1](x); await x.press('yes')
  x.box.refuse = 'the box does not send advertising'
  await x.work()
  assert.match((await x.open())[0].text, /Не вышло: узнать цену. The box does not send advertising/)
  await x.press('mine')
  assert.deepEqual([await x.acts(), (await x.open()).map((q) => q.kind)], [[['person', 'ready']], ['when']])
})

test('a night\'s job begins at its hour, nobody is rung for it; several ways are the person\'s to choose', async () => {
  const w = await world()
  await w.say('m1', 'Экскурсии на выходные, поищи завтра ночью'); await w.work()
  assert.deepEqual([await w.acts(), w.box.out.length, (await w.open()).length], [[['browser', 'ready']], 0, 0])
  const s = readSchedule(w.dir).schedules[0], rang = []
  w.now = day(10, 23)
  assert.equal((await togetherAtMinute(w.sql, w.dir, [s], async (l) => { rang.push(l); return { ok: true, detail: 'sent' } }, w.now)).get(s.id).ok, true)
  assert.deepEqual(rang, [])
  await w.work()
  assert.deepEqual([await w.acts(), w.box.out.length], [[['browser', 'running']], 1])
  w.end({ list: [{ title: 'Тейде', price: '70 €', party: 'tours@teide.es' }, { title: 'Катер', price: '45 €' }] })
  const [a] = await w.rows('SELECT id FROM tg_actions WHERE matter = ?')
  w.now = day(11, 8, 30)
  assert.equal(await lookNow(w.sql, w.dir, a.id, w.now), true, 'its call «done» — asked at once')
  await w.work()
  const [q] = await w.open()
  assert.deepEqual([q.text, JSON.parse(q.buttons).map((b) => b[1]), w.thoughts], ['пять экскурсий. Что выбираем?', ['Тейде · 70 €', 'Катер · 45 €', 'Напишу'], 1])
  assert.deepEqual(await w.plain('SELECT address, source FROM tg_addresses', []), [{ address: 'tours@teide.es', source: 'page' }])
})

test('the secretary: its command ends the action; a run that ended with no word is begun once more, then the person decides', async () => {
  const w = await world(), runs = []
  let state = { running: true }
  w.io.tools = instruments({ run: async (a, text) => { runs.push(text); return { ok: true } }, now: async () => state })
  w.io.tools.has = async (t) => t === 'secretary'
  await w.say('m1', 'Сравни три кофемашины'); await w.work()
  const [a] = await w.rows('SELECT * FROM tg_actions WHERE matter = ?')
  assert.match(runs[0], new RegExp(`act ${a.id} done`))
  assert.equal((await actSaid(w.sql, w.dir, a.id, { status: 'done', text: 'Лучшая — Jura, 799 €', now: w.now })).state, 'done')
  await w.work()
  assert.deepEqual([w.shown, await w.acts()], [['Готово: сравнить три кофемашины. Лучшая — Jura, 799 €\nВсё сделано. Закрыть дело?'], [['secretary', 'done']]])
  assert.equal((await actSaid(w.sql, w.dir, a.id, { status: 'failed', text: 'x', now: w.now })).late, true)
  const x = await world()
  x.io.tools = w.io.tools; state = { running: false }
  await x.say('m1', 'Сравни три кофемашины'); await x.work()
  for (const m of [3, 6, 9]) { x.now = day(9, 9, m); await x.work() }
  assert.deepEqual([runs.length, (await x.open()).map((q) => q.kind)], [3, ['failed']])
  await assert.rejects(actSaid(w.sql, w.dir, 'nope', { status: 'done', text: 'x' }), /no action/)
})

test('letters of a day have a cap; a phone, a link, an address: who is known and by what we write', async () => {
  const w = await world()
  for (let i = 0; i < LETTERS; i++) await w.plain("INSERT INTO tg_thread_events (id, thread, at, kind, text, status, source) VALUES (?, ?, ?, 'sent', 'x', 'done', '{\"action\":\"z\"}')", [`s${i}`, w.id, Math.floor(day(9, 8) / 1000)])
  await WAY[0][1](w); await w.press('yes'); await w.work()
  assert.equal(w.box.out.length, 0)
  w.now = day(10, 8, 1); await w.work()
  assert.equal(w.box.out.length, 1)
  assert.deepEqual(addressesIn('Пете petya@muebles.es, @vasya_wood, +34 922 71 00 00, https://alayon.es/contacto. Всё').map((a) => `${a.instrument} ${a.address}`), ['mail petya@muebles.es', 'form https://alayon.es/contacto', 'telegram @vasya_wood', 'phone +34922710000'])
  const mail = { instrument: 'mail', heard_at: null, chosen_at: 5 }, wa = { instrument: 'whatsapp', heard_at: 9, chosen_at: null }
  assert.deepEqual([instrumentFor([mail, wa]).instrument, instrumentFor([mail, { ...wa, heard_at: null }]).instrument, instrumentFor([{ ...mail, chosen_at: null }, { ...wa, heard_at: null }])], ['whatsapp', 'mail', null])
  const plan = (to, known) => soundPlan({ events: [{ title: 'x', action: letter([to]) }], finish: false }, { known: new Set(addressesIn(known).map(addressId)) }).events[0].action.letter.to
  assert.deepEqual([plan('a@b.es', 'напиши на a@b.es'), plan('a@b.es', 'напиши на aa@b.es')], [['a@b.es'], []], 'a tail of another address is not it')
  assert.deepEqual(soundResult({ text: 5, list: [{ price: 1 }, { title: 'x' }], artifact: '../x' }), { text: '5', list: [{ title: 'x', price: null, when: null, url: null, party: null }] })
  assert.equal(hourCame({ state: 'open', entry: null, day: '2031-06-10', not_before: null }, { schedules: [] }, day(10, 8, 59)), false)
})

test('several ways were asked for and words came: they are thought over, never «everything is done»', async () => {
  const w = await world(), form = letter(['petya@muebles.es'])
  w.think = async (_p, input) => { w.thoughts += 1; return { ok: true, decision: /is done. It brought: «Петя 60 €»/.test(input) ? { events: [], ask: { about: 'which', text: 'Соглашаемся на 60 €?', options: ['Да'] }, finish: false } : { events: [{ title: 'Письмо', what: 'mail', action: { ...form, gives: 'branches' } }], finish: false } } }
  await w.say('m1', 'Напиши petya@muebles.es'); await w.work(); await w.press('yes'); await w.work()
  w.now = day(9, 12); w.end({ text: 'Петя 60 €' }); await w.work()
  assert.deepEqual([w.thoughts, (await w.open()).map((q) => q.text)], [2, ['Соглашаемся на 60 €?']])
})

test('the planner names again what was done already: it is a new event, never a fall', async () => {
  const w = await world()
  await WAY[0][1](w); await w.press('yes'); await w.work()
  w.now = day(9, 12); w.end({ text: 'ок' }); await w.work()
  w.now = day(9, 13); await w.say('m9', ASK); await w.work()
  assert.deepEqual((await w.events()).filter(([t]) => t === 'Письма мебельщикам').map((e) => e[1]), ['done', 'open'])
  assert.deepEqual((await w.open()).map((q) => q.kind), ['permit'])
})

test('a native by the contract: the key is the action\'s own; a lost job, a refusal, nobody gives it, the core silent', async () => {
  const seen = [], a = { id: 'k9', round: 1, tool: 'mail', input: { text: 'x' } }
  const door = (status, body) => natives({ fetchNeighbour: async (id, path, init) => { seen.push([id, init.method ?? 'GET', path, init.body ? JSON.parse(init.body) : null]); return new Response(JSON.stringify(body), { status }) } })
  assert.deepEqual(await door(200, { ok: true, state: 'running', ready: 9 }).start(a), { ok: true, state: 'running', ready: 9, result: null, why: null })
  assert.deepEqual(seen[0], ['provides:mail', 'POST', '/api/jobs', { tool: 'mail', key: 'k9-1', input: { text: 'x' }, answers: true }])
  assert.equal((await door(404, { ok: false, error: 'no_job' }).look(a)).state, 'unknown')
  assert.deepEqual(await door(422, { ok: false, error: 'bad_input', reason: 'no box' }).start(a), { ok: false, refused: true, why: 'no box' })
  assert.equal((await door(502, {}).start(a)).refused, undefined)
  const ru = natives({ lang: 'ru', fetchNeighbour: async (_id, _path, init) => { seen.push(JSON.parse(init.body)); return new Response(JSON.stringify({ ok: true, state: 'waiting', looked: 77, trouble: 'the door is shut', needs: 'box' })) } })
  assert.deepEqual([(({ looked, trouble, needs }) => [looked, trouble, needs])(await ru.start(a)), seen.at(-1).lang], [[77, 'the door is shut', 'box'], 'ru'])
  const none = natives({ fetchNeighbour: async () => { throw new Error('the core gave no key for «provides:mail»: no element on this node gives «mail»') } }), dead = natives({ fetchNeighbour: async () => { throw new Error('fetch failed') } })
  assert.deepEqual([(await none.start(a)).absent, await none.has('mail'), await dead.has('mail')], [true, false, true])
  assert.equal((await secretary({ run: async () => ({ ok: false, reason: 'memory' }), now: async () => null }).start(a)).why, 'memory')
})

test('no mailbox yet: the first button names it, nothing else is pressed for it, and the letter goes by itself when it is there', async () => {
  const w = await world()
  await WAY[0][1](w); await w.press('yes'); await w.work()
  Object.assign([...w.box.jobs.values()][0], { state: 'failed', why: 'ещё нет почтового ящика, из которого писать', needs: 'box' })
  w.now = day(9, 9, 30); await w.work()
  const [q] = (await w.open()).map((x) => ({ ...x, buttons: JSON.parse(x.buttons) }))
  assert.deepEqual([q.kind, q.buttons.map(([v]) => v), /Ещё нет почтового ящика/.test(q.text)], ['failed', ['box', 'mine', 'words'], true])
  assert.deepEqual(await answer({ sql: w.sql, dir: w.dir, now: w.now }, { question: q.id, v: 0 }), { ok: false, why: 'no-button' })
  assert.deepEqual([await boxCame(w.sql, w.dir, { now: w.now }), await boxCame(w.sql, w.dir, { now: w.now })], [1, 0])
  await w.work()
  assert.deepEqual([await w.acts(), w.box.out.length, (await w.open()).length], [[['mail', 'running']], 2, 0]) // the second job is of its own key; the first wrote to nobody
})

test('🔒 silence is said only of a box that was read: shut for days — the person hears it once a day, the wait goes on; read again — «no answer», with the hour', async () => {
  const w = await world(), j = () => [...w.box.jobs.values()][0], count = (re) => w.shown.filter((x) => re.test(x)).length
  await WAY[0][1](w); await w.press('yes'); await w.work()
  Object.assign(j(), { state: 'waiting', looked: Math.floor(day(9, 9, 20) / 1000) })
  w.now = day(9, 10); await w.work()
  assert.equal(count(/Не вижу ответов/), 0, 'an hour without a look is no trouble')
  Object.assign(j(), { trouble: 'почтовый сервер не отвечает' })
  for (const [d, h] of [[9, 15], [9, 16], [10, 11], [12, 11], [13, 11]]) { w.now = day(d, h); await w.work() }
  assert.deepEqual([count(/Не вижу ответов: узнать цену. Причина: почтовый сервер не отвечает/), count(/Ответа нет/), await w.acts()], [4, 0, [['mail', 'running']]])
  j().looked = Math.floor(day(14, 11, 50) / 1000); delete j().trouble
  w.now = day(14, 12); await w.work()
  assert.equal(count(/Ответа нет: узнать цену\. Почту и спам смотрел в 11:50\./), 1)
})
