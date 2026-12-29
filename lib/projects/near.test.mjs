// Samples of the reminders by place (node step 918; npm run test:projects): the four circles, one point checking every circle at once
// (Roma's catch-up), once per visit, a coarse point that cannot say it is inside, the message only once it reached the person, a plan as
// the matter's next contact by place (its time entry leaves the calendar, the safety line leaves the file alone, a time or «Не
// напоминать» ends it) and a note that outlives its matter. A real SQLite in memory and a real calendar file in a temporary element
// folder; a negative control in every case. Exit code 1 on a miss.
import '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { keepTimes, planNext } from './clock.mjs'
import { NEAR_MESSAGE_MAX, VISIT_GAP_S, addReminder, checkPoint, dueReminders, far, listReminders, nearMessage, nearText, offReminders, placeNextOf, pointFromText, radiusOf } from './near.mjs'
import { moveNext, placeNext, quietFile } from './next.mjs'
import { addPoint, placesOfEvents } from './places.mjs'
import { sqlOnFile } from './store.mjs'
import { addThread, ensureTables, getNode, listEvents, setNext, setState } from './threads.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const EVENTS = ['node-notice', 'telegram-message', 'agent-task']
const dirs = []
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })

// the Louvre's Pyramid, a restaurant ~100 m from it, a café ~400 m away, the Eiffel Tower ~3.3 km away; Madrid — far from all
const LOUVRE = { lat: 48.8611, lon: 2.3358 }
const RESTAURANT = { lat: 48.8620, lon: 2.3358 }
const CAFE = { lat: 48.8647, lon: 2.3358 }
const EIFFEL = { lat: 48.8584, lon: 2.2945 }
const MADRID = { lat: 40.4168, lon: -3.7038 }
const T0 = 1_800_000_000
const H = 3600

async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'near-test-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(dir, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: EVENTS.map((id) => ({ id })) }))
  saveSchedule(dir, { repeatsPaused: false, schedules: [] })
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql)
  return { dir, sql }
}
const armed = (r, over = {}) => ({ id: 'r', state: 'armed', inside_at: null, radius_m: 150, ...r, ...over })

test('the four circles, a point in words and a distance in the person\'s units; anything else is refused', () => {
  assert.equal(radiusOf(undefined), 150, 'the default circle is the small one')
  for (const r of [150, 1000, 5000, '10000']) assert.equal(radiusOf(r), Number(r))
  for (const r of [300, 0, -150, 'big']) assert.equal(radiusOf(r), null, String(r))
  assert.deepEqual(pointFromText('48.8606, 2.3376'), { lat: 48.8606, lon: 2.3376 })
  for (const raw of ['Лувр', '91,0', '48.86', '']) assert.equal(pointFromText(raw), null, raw)
  assert.deepEqual([far(150, 'ru'), far(1000, 'ru'), far(2500, 'en'), far(10_000, 'en')], ['150 м', '1 км', '2.5 km', '10 km'])
})

test('one point checks every circle at once, the nearest first; outside, off or coarse — nothing', () => {
  const list = [armed({ id: 'louvre', ...LOUVRE, radius_m: 10_000 }), armed({ id: 'resto', ...RESTAURANT, radius_m: 150 }),
    armed({ id: 'cafe', ...CAFE, radius_m: 150 }), armed({ id: 'gone', ...RESTAURANT, state: 'off' })]
  const r = dueReminders(list, { ...LOUVRE, accuracy: 20 }, T0)
  assert.deepEqual(r.due.map((d) => d.r.id), ['louvre', 'resto'], 'the café 400 m away stays outside its 150 m; an off one never fires')
  assert.ok(r.due[1].distance > 80 && r.due[1].distance < 120, String(r.due[1].distance))
  assert.deepEqual(dueReminders(list, MADRID, T0).due, [], 'Madrid is outside every circle')
  // a point coarser than the small circle cannot say it is inside it — the huge one still hears it
  assert.deepEqual(dueReminders(list, { ...RESTAURANT, accuracy: 500 }, T0).due.map((d) => d.r.id), ['louvre'])
  assert.deepEqual(dueReminders(list, { lat: 'x', lon: 1 }, T0).due, [], 'not a point — nothing')
})

test('once per visit: the same visit stays quiet, a point after twelve hours with none inside is a new visit', () => {
  const r = armed({ id: 'resto', ...RESTAURANT })
  assert.equal(dueReminders([{ ...r, inside_at: T0 - H }], RESTAURANT, T0).due.length, 0, 'an hour ago inside — the same visit')
  assert.equal(dueReminders([{ ...r, inside_at: T0 - H }], RESTAURANT, T0).stay.length, 1)
  assert.equal(dueReminders([{ ...r, inside_at: T0 - VISIT_GAP_S }], RESTAURANT, T0).due.length, 1, 'twelve hours — a new visit')
})

test('a note and a plan are kept with their decided step at that place; a plan needs a matter that goes on, a note may stand on any', async () => {
  const { sql } = await world()
  const f = await addThread(sql, { project: 'life/places', title: 'Ресторан у Лувра', text: 'Ужасный ужин', at: T0 })
  const n = await addReminder(sql, { thread: f.id, name: 'Le Fumoir', ...RESTAURANT, words: 'Больше никогда не заказывать здесь ужин', kind: 'note', lang: 'ru', at: T0 })
  assert.equal(n.reminder.state, 'armed')
  const story = await listEvents(sql, f.id)
  assert.equal(story[0].kind, 'decided')
  assert.equal(story[0].text, '📍 Le Fumoir · 150 м: Больше никогда не заказывать здесь ужин')
  const placed = (await placesOfEvents(sql, [story[0]])).get(story[0].id)
  assert.deepEqual([placed.name, placed.lat, placed.source], ['Le Fumoir', RESTAURANT.lat, 'near'])
  await setState(sql, f.id, 'done', 'Решено')
  await assert.rejects(addReminder(sql, { thread: f.id, name: 'Le Fumoir', ...RESTAURANT, words: 'x', kind: 'plan' }), /a plan needs a matter that goes on/)
  const again = await addReminder(sql, { thread: f.id, name: 'Le Fumoir, терраса', ...RESTAURANT, words: 'И на террасе тоже', kind: 'note' })
  assert.equal(again.reminder.state, 'armed', 'a note stands on a done matter')
  for (const bad of [{ radius: 300 }, { name: ' ' }, { words: '' }, { lat: 91 }, { kind: 'alarm' }]) {
    await assert.rejects(addReminder(sql, { thread: f.id, name: 'x', ...RESTAURANT, words: 'y', ...bad }), undefined, JSON.stringify(bad))
  }
  await assert.rejects(addReminder(sql, { thread: 'nofile0000000', name: 'x', ...RESTAURANT, words: 'y' }), /no matter/)
})

test('the check of a point: one message for what is due, the step only after it reached the person; the same visit sends nothing', async () => {
  const { sql } = await world()
  const f = await addThread(sql, { project: 'travel/paris', title: 'Лувр', text: 'Не успели в Лувр', at: T0 })
  const g = await addThread(sql, { project: 'life/places', title: 'Le Fumoir', text: 'Ужасный ужин', at: T0 })
  await addReminder(sql, { thread: f.id, name: 'Лувр', ...LOUVRE, radius: 10_000, words: 'Вы снова в Париже — на этот раз точно попадём в Лувр?', kind: 'plan', at: T0 })
  await addReminder(sql, { thread: g.id, name: 'Le Fumoir', ...RESTAURANT, words: 'Никогда не заказывать здесь ужин', at: T0 })
  const sent = []
  const ok = async (items) => { sent.push(items); return { ok: true, detail: 'message 1' } }
  // a failed send writes nothing: the next point tries again
  const down = await checkPoint(sql, LOUVRE, async () => ({ ok: false, detail: 'no bot' }), { now: T0 + H, lang: 'ru' })
  assert.deepEqual([down.due, down.sent], [2, 0])
  assert.equal((await listEvents(sql, f.id)).filter((e) => e.kind === 'reminder').length, 0, 'nobody got it — no reminder on the timeline')
  const r1 = await checkPoint(sql, LOUVRE, ok, { now: T0 + 2 * H, lang: 'ru' })
  assert.deepEqual([r1.due, r1.sent, sent.length, sent[0].length], [2, 2, 1, 2], 'both circles, ONE message')
  assert.deepEqual(sent[0].map((d) => d.file.id), [f.id, g.id], 'the nearest first — the Louvre under the point, the restaurant 100 m away')
  const text = nearText(sent[0], 'ru')
  assert.match(text, /^📍 Лувр · 0 м\nВы снова в Париже — на этот раз точно попадём в Лувр\?\n\n📍 Le Fumoir · \d+ м\nНикогда не заказывать здесь ужин$/)
  const [rem] = (await listEvents(sql, f.id)).filter((e) => e.kind === 'reminder')
  assert.match(rem.text, /^📍 Лувр · 0 м: Вы снова в Париже/)
  assert.equal(rem.source.channel, 'place')
  assert.equal((await listReminders(sql, { thread: f.id }))[0].fired_n, 1)
  // the same visit: half an hour later — nothing sent; a point far away — nothing either
  const r2 = await checkPoint(sql, LOUVRE, ok, { now: T0 + 2 * H + 1800 })
  assert.deepEqual([r2.sent, r2.stay, sent.length], [0, 2, 1])
  assert.equal((await checkPoint(sql, MADRID, ok, { now: T0 + 3 * H })).sent, 0)
  // back in Paris two days later — a new visit
  const r3 = await checkPoint(sql, EIFFEL, ok, { now: T0 + 50 * H })
  assert.deepEqual([r3.sent, sent.at(-1).map((d) => d.r.name)], [1, ['Лувр']], 'the Eiffel Tower is inside the Louvre\'s 10 km, outside the restaurant\'s 150 m')
  assert.equal((await checkPoint(sql, LOUVRE, ok, { now: T0 + 50 * H })).sent, 1, 'the restaurant: its own visit is new — its last point inside was two days ago')
})

test('more than one message holds waits for the next point; a reminder of a vanished file goes off', async () => {
  const { sql } = await world()
  const f = await addThread(sql, { project: 'life/places', title: 'Много мест', text: 'x', at: T0 })
  for (let i = 0; i < NEAR_MESSAGE_MAX + 2; i++) await addReminder(sql, { thread: f.id, name: `Место ${i}`, ...RESTAURANT, words: `Слова ${i}`, at: T0 })
  let got = 0
  const r = await checkPoint(sql, RESTAURANT, async (items) => { got = items.length; return { ok: true, detail: 'm' } }, { now: T0 + H })
  assert.deepEqual([r.due, r.sent, got], [NEAR_MESSAGE_MAX + 2, NEAR_MESSAGE_MAX, NEAR_MESSAGE_MAX])
  assert.equal((await checkPoint(sql, RESTAURANT, async (items) => ({ ok: items.length === 2, detail: 'm' }), { now: T0 + H + 60 })).sent, 2, 'the two that waited')
  await sql('DELETE FROM tg_nodes WHERE id = ?', [f.id])
  await addReminder(sql, { thread: (await addThread(sql, { project: 'life/places', title: 'y', text: 'y', at: T0 })).id, name: 'Живое', ...CAFE, words: 'z', at: T0 })
  await sql("UPDATE tg_place_reminders SET inside_at = NULL", [])
  const left = await checkPoint(sql, RESTAURANT, async () => ({ ok: true, detail: 'm' }), { now: T0 + 30 * H })
  assert.equal(left.sent, 0, 'the vanished file\'s reminders are not sent')
  assert.equal((await listReminders(sql)).length, 1, 'only the living one stays armed')
})

test('a plan is the matter\'s next contact by place: its time entry leaves the calendar, the safety line leaves it alone, a time ends it', async () => {
  const { dir, sql } = await world()
  const f = await addThread(sql, { project: 'travel/paris', title: 'Лувр', text: 'Не успели в Лувр', at: T0 })
  // 09:00 on the step's own day by THIS machine's clock — the clock the calendar reads «10:00» on (lib/cron/pen.mjs firstMinute). ✗ It was
  // T0 + H, 09:00 UTC: on a CET server «10:00» is 09:00 UTC, «already passed», and every element's prebuild there failed (aifa.dev, 2026-12-06).
  const now = new Date(2027, 0, 15, 9, 0)
  const plan = readSchedule(dir)
  const t = await planNext(plan, await getNode(sql, f.id), { step: 'Купить билеты', at: { start: '2027-01-15', time: '10:00' } }, { events: EVENTS, now })
  saveSchedule(dir, plan)
  await setNext(sql, f.id, { step: 'Купить билеты', entry: t.entry.id })
  const p = await placeNext(sql, dir, f.id, { name: 'Лувр', ...LOUVRE, radius: 10_000, words: 'Вы снова в Париже — запланируем Лувр?' }, now)
  assert.equal(p.dropped, t.entry.id)
  assert.equal(readSchedule(dir).schedules.length, 0, 'the unfired time entry left the calendar')
  let file = await getNode(sql, f.id)
  assert.deepEqual([file.next_step, file.next_entry], ['Вы снова в Париже — запланируем Лувр?', null])
  assert.equal((await placeNextOf(sql, f.id)).id, p.reminder.id)
  // the safety line: no time, yet the file holds its next contact by place — no check is armed
  const lone = await addThread(sql, { project: 'travel/paris', title: 'Без времени', text: 'x', at: T0 })
  const wants = await keepTimes(sql, readSchedule(dir), { now })
  assert.deepEqual(wants.map((w) => w.file.id), [lone.id], 'only the file with neither a time nor a place gets a check')
  // a note does not hold a matter's time: a file with only a note gets its check
  await addReminder(sql, { thread: lone.id, name: 'Кафе', ...CAFE, words: 'кофе тут хороший' })
  assert.deepEqual((await keepTimes(sql, readSchedule(dir), { now })).map((w) => w.file.id), [lone.id])
  // a second plan replaces the first — one next contact
  const p2 = await placeNext(sql, dir, f.id, { name: 'Лувр, вход Карусель', ...LOUVRE, radius: 1000, words: 'Вход через Карусель' }, now)
  assert.equal(p2.replaced, p.reminder.id)
  assert.equal((await listReminders(sql, { thread: f.id })).length, 1)
  // «Другое время» ends the place plan
  const m = await moveNext(sql, dir, f.id, T0 + 30 * H, 'Другое время', now)
  assert.deepEqual(m.place, [p2.reminder.id])
  assert.equal(await placeNextOf(sql, f.id), null)
  assert.equal((await listReminders(sql, { thread: f.id, all: true })).find((r) => r.id === p2.reminder.id).off_why, 'time')
  file = await getNode(sql, f.id)
  assert.ok(file.next_entry, 'the time is the next contact again')
})

test('«Не напоминать» switches off every reminder of the matter, by time and by place; done ends only the plan', async () => {
  const { dir, sql } = await world()
  const f = await addThread(sql, { project: 'travel/paris', title: 'Лувр', text: 'Не успели', at: T0 })
  await placeNext(sql, dir, f.id, { name: 'Лувр', ...LOUVRE, radius: 10_000, words: 'Лувр?' })
  await addReminder(sql, { thread: f.id, name: 'Кафе у Лувра', ...CAFE, words: 'Тут дорого' })
  const q = await quietFile(sql, dir, f.id, 'не напоминай про Лувр')
  assert.equal(q.places.length, 2)
  assert.equal((await listReminders(sql, { thread: f.id })).length, 0)
  // a closed matter: its plan ends, its note stays (the command's rule for done and cancelled)
  const g = await addThread(sql, { project: 'travel/paris', title: 'Орсе', text: 'Музей Орсе', at: T0 })
  await placeNext(sql, dir, g.id, { name: 'Орсе', ...EIFFEL, radius: 5000, words: 'Орсе?' })
  await addReminder(sql, { thread: g.id, name: 'Кафе у Орсе', ...EIFFEL, words: 'Здесь вкусно' })
  await setState(sql, g.id, 'done', 'Сходили')
  assert.deepEqual((await offReminders(sql, { thread: g.id, kinds: ['plan'], why: 'done' })).length, 1)
  assert.deepEqual((await listReminders(sql, { thread: g.id })).map((r) => r.kind), ['note'])
  // negative control: nothing to switch off — nothing happens, and no target is refused
  assert.deepEqual(await offReminders(sql, { thread: g.id, kinds: ['plan'], why: 'done' }), [])
  await assert.rejects(offReminders(sql, {}), /an id or a matter/)
})

test('the visit a reminder is set in never fires it; set from afar, the first visit does', async () => {
  const { sql } = await world()
  const f = await addThread(sql, { project: 'life/places', title: 'Le Fumoir', text: 'Ужасный ужин', at: T0 })
  await addPoint(sql, { ...RESTAURANT, accuracy: 15, at: T0 - 600 })
  const here = await addReminder(sql, { thread: f.id, name: 'Le Fumoir', ...RESTAURANT, words: 'Никогда здесь не ужинать', at: T0 })
  assert.equal(here.reminder.inside_at, T0 - 600, 'the person sits there now — this visit counts as seen')
  const sent = []
  const send = async (items) => { sent.push(items); return { ok: true, detail: 'm' } }
  assert.equal((await checkPoint(sql, RESTAURANT, send, { now: T0 + 60 })).sent, 0, 'still at the table — nothing')
  assert.equal((await checkPoint(sql, RESTAURANT, send, { now: T0 + 13 * H })).sent, 1, 'the next evening — it fires')
  // negative control: set from Madrid (the last point is far), the first point there fires
  const g = await addThread(sql, { project: 'travel/paris', title: 'Лувр', text: 'x', at: T0 })
  await addPoint(sql, { ...MADRID, at: T0 + 14 * H })
  const afar = await addReminder(sql, { thread: g.id, name: 'Лувр', ...LOUVRE, radius: 10_000, words: 'Лувр?', at: T0 + 14 * H + 60 })
  assert.equal(afar.reminder.inside_at, null)
  // and a last point inside but older than a visit counts for nothing
  const h = await addThread(sql, { project: 'life/places', title: 'Кафе', text: 'x', at: T0 })
  await sql('DELETE FROM tg_places', [])
  await addPoint(sql, { ...CAFE, at: T0 })
  assert.equal((await addReminder(sql, { thread: h.id, name: 'Кафе', ...CAFE, words: 'кофе', at: T0 + VISIT_GAP_S + 1 })).reminder.inside_at, null)
})

test('the message of a point: the words, one button per matter into the Mini App', () => {
  const louvre = { id: 'f1', project: 'travel/paris', title: 'Лувр' }
  const items = [{ r: { name: 'Лувр', words: 'Лувр?' }, distance: 40, file: louvre }, { r: { name: 'Лувр, Карусель', words: 'Вход тут' }, distance: 300, file: louvre },
    { r: { name: 'Le Fumoir', words: 'Не ужинать' }, distance: 90, file: { id: 'f2', project: 'life/places', title: 'Le Fumoir' } }]
  const m = nearMessage(items, 'ru')
  assert.deepEqual(m.buttons, [{ label: '📍 Лувр', href: '/ru/tg/projects/travel/paris/f1' }, { label: '📍 Le Fumoir', href: '/ru/tg/projects/life/places/f2' }])
  assert.equal(m.text.split('\n\n').length, 3, 'every circle its own words')
  assert.match(m.text, /^📍 Лувр · 40 м\nЛувр\?/)
})

test('the Bot API body of a point\'s message: the words and a web_app button per matter into this element\'s Mini App', async () => {
  const { messageWithButtons } = await import('./telegram.mjs')
  const items = [{ r: { name: 'Лувр', words: 'Лувр?' }, distance: 40, file: { id: 'f1', project: 'travel/paris', title: 'Лувр' } }]
  const m = nearMessage(items, 'ru')
  const body = messageWithButtons({ chat: '90413601', text: m.text, site: 'https://el.example.com', buttons: m.buttons, max: NEAR_MESSAGE_MAX })
  assert.equal(body.chat_id, '90413601')
  assert.equal(body.text, '📍 Лувр · 40 м\nЛувр?')
  assert.deepEqual(body.reply_markup.inline_keyboard, [[{ text: '📍 Лувр', web_app: { url: 'https://el.example.com/ru/tg/projects/travel/paris/f1' } }]])
})
