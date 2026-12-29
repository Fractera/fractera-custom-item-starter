// Samples of a step's place and minutes (core step 1006-1; npm run test:projects): a place in words is found among the person's own or stays
// words, the entry keeps both through a move, the reminder by place lives beside a time at the same place — and the real command end to end:
// an unknown place is asked in the matter's next answer by code and, once kept, the step takes it. Negative controls: a step with a time only
// is what it was; two places of like names, a wrong number and a place with no day are never guessed. Exit code 1 on a miss.
import { confirmClock, personDir } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { setClock } from '../clock.mjs'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { day, matter } from '../matters/matter-bench.mjs'
import { addMyPlace, getAsk, savePlace } from './my-places.mjs'
import { placeNextOf } from './near.mjs'
import { moveNext } from './next.mjs'
import { joinPlace, placeNamed, placeOfEntry, waitingPlace } from './where.mjs'

// their hospital lies on Tenerife, and a place has a clock of its own (core step 1036-7): so they live by it, wherever the machine of this run stands
confirmClock(personDir, 'Atlantic/Canary'); setClock()

const HOSPITEN = { id: 'p1hospitensur', name: 'Hospiten Sur', lat: 28.0607, lon: -16.7306 }
const HOME = { id: 'p2dom000000', name: 'Дом', lat: 28.09, lon: -16.73 }
const MAMA = { id: 'p3dommamy00', name: 'Дом мамы', lat: 28.48, lon: -16.31 }
const PLACES = [HOSPITEN, HOME, MAMA]

test('a place in words: one of theirs by a part of its name; the same name wins over a longer one; an unknown one stays words', () => {
  assert.deepEqual(placeNamed(PLACES, ' hospiten '), { place: { id: HOSPITEN.id, name: 'Hospiten Sur' }, why: 'kept', like: [] })
  assert.equal(placeNamed(PLACES, 'дом').place.id, HOME.id, '«Дом», never «Дом мамы»')
  assert.deepEqual(placeNamed(PLACES, 'Леруа'), { place: { name: 'Леруа' }, why: 'new', like: [] })
  const two = placeNamed([MAMA, { ...HOME, name: 'Дом Анны' }], 'дом')
  assert.deepEqual([two.why, two.place, two.like.length], ['several', { name: 'дом' }, 2], 'negative: of two like names none is chosen')
  assert.equal(placeNamed(PLACES, '  '), null)
})

test('the point is the kept place\'s own of today; a place dropped leaves its words', () => {
  const s = { place: { id: HOSPITEN.id, name: 'Больница' } }
  assert.deepEqual(placeOfEntry(s, PLACES), { id: HOSPITEN.id, name: 'Hospiten Sur', lat: 28.0607, lon: -16.7306 })
  assert.deepEqual(placeOfEntry(s, []), { name: 'Больница' })
  assert.deepEqual(placeOfEntry({ place: { name: 'Аэропорт', lat: 28.04, lon: -16.57 } }, []), { name: 'Аэропорт', lat: 28.04, lon: -16.57 })
  assert.equal(placeOfEntry({ id: 'x' }, PLACES), null, 'negative: a step that names no place has none')
})

test('a kept place joins only the steps of that matter that named it', () => {
  const plan = { schedules: [{ thread: 'a', place: { name: 'леруа' } }, { thread: 'a', place: { name: 'Аптека' } }, { thread: 'b', place: { name: 'Леруа' } }, { thread: 'a' }] }
  assert.equal(waitingPlace(plan, 'a'), 'леруа')
  assert.equal(joinPlace(plan, { thread: 'a', said: 'Леруа', place: { id: 'p9', name: 'Leroy Merlin Adeje' } }), 1)
  assert.deepEqual(plan.schedules.map((s) => s.place?.id ?? null), ['p9', null, null, null])
  assert.equal(waitingPlace(plan, 'a'), 'Аптека')
})

describe('the real command', { concurrency: 4 }, () => {
  const next = (m, ...more) => m.run('next', m.id, 'Забрать анализы', ...more)

  test('a time, one of their places and the minutes — one entry; moved to another minute it keeps both', async () => {
    const m = await matter()
    const p = await addMyPlace(m.sql, HOSPITEN)
    const r = await next(m, '--at', `${day(2)} 09:30`, '--place', 'Hospiten', '--minutes', '40')
    assert.equal(r.status, 0, r.out)
    assert.match(r.out, /40 min · at «Hospiten Sur»/)
    const [e, ...more] = m.entries()
    assert.deepEqual([e.start, e.time, e.minutes, e.place, more.length], [day(2), '09:30', 40, { name: 'Hospiten Sur', id: p.id }, 0])
    await moveNext(m.sql, m.el, m.id, Math.floor(new Date(`${day(3)}T12:15:00`).getTime() / 1000), 'Другое время')
    const [to] = m.entries()
    assert.deepEqual([to.id, to.start, to.time, to.minutes, to.place], [e.id, day(3), '12:15', 40, e.place])
  })

  test('negative: a step with a time only is what it was — no place, no minutes, nothing asked', async () => {
    const m = await matter()
    assert.equal((await next(m, '--at', `${day(2)} 09:30`)).status, 0)
    assert.deepEqual(Object.keys(m.entries()[0]).sort(), ['enabled', 'event', 'id', 'message', 'name', 'project', 'repeat', 'saidAt', 'start', 'thread', 'time', 'tz'])
    await m.answer()
    assert.equal(m.texts().length, 1, 'one message: the answer')
  })

  test('a place nobody has on the map: the next answer asks by itself, once; kept — the step takes it', async () => {
    const m = await matter()
    const r = await next(m, '--at', `${day(2)} 11:00`, '--place', 'Леруа')
    assert.match(r.out, /not among their places: your next reply asks/)
    assert.deepEqual(m.entries()[0].place, { name: 'Леруа' })
    const a = await m.answer()
    const ask = a.out.match(/the place question «Леруа» \(([a-z0-9]+)\), the nearest event names it/)?.[1]
    assert.ok(ask, a.out)
    assert.equal(m.texts().length, 2, 'the answer and the question under it')
    assert.match((await m.answer()).out, /is asked about already/, 'the second answer does not ask again')
    assert.equal(m.texts().length, 3)
    const kept = await savePlace(m.sql, { ask, name: 'Leroy Merlin Adeje', lat: 28.1, lon: -16.74, source: 'map' })
    const plan = readSchedule(m.el)
    assert.equal(joinPlace(plan, { thread: m.id, said: (await getAsk(m.sql, ask)).kind, place: { id: kept.place, name: kept.name } }), 1)
    saveSchedule(m.el, plan)
    assert.deepEqual(m.entries()[0].place, { name: 'Leroy Merlin Adeje', id: kept.place })
  })

  test('a time and a reminder by place live side by side at the same place; another place gives way as before', async () => {
    const m = await matter()
    await addMyPlace(m.sql, HOSPITEN)
    await next(m, '--at', `${day(2)} 09:30`, '--place', 'Hospiten Sur')
    const near = (point) => m.run('near', m.id, 'Анализы', '--kind', 'plan', '--place', 'Hospiten Sur', '--point', point)
    assert.match((await near('28.0608,-16.7307')).out, /beside its time on the clock/)
    assert.equal(m.entries().length, 1, 'the minute stays')
    assert.equal((await m.file()).next_entry, m.entries()[0].id)
    assert.equal((await next(m, '--at', `${day(3)} 10:00`, '--place', 'Hospiten Sur')).status, 0)
    assert.ok(await placeNextOf(m.sql, m.id), 'a new minute at the same place leaves the circle')
    assert.equal((await next(m, '--at', `${day(3)} 11:00`)).status, 0)
    assert.deepEqual([m.entries()[0].time, m.entries()[0].place?.name], ['11:00', 'Hospiten Sur'], '1036-7: the same event at another hour — its place stays, and the circle with it')
    assert.ok(await placeNextOf(m.sql, m.id))
    assert.match((await m.run('next', m.id, 'Забрать результаты', '--at', `${day(3)} 12:00`)).out, /the place plan .* gave way/, 'negative: other words with no place — the time alone, as before')
    assert.equal(await placeNextOf(m.sql, m.id), null)
  })

  test('a day with no minute: the reminder at the check\'s hour, the entry says it has no time; a minute given later ends that', async () => {
    const m = await matter()
    assert.match((await next(m, '--at', day(4))).out, /the day, no minute/)
    assert.deepEqual([m.entries()[0].start, m.entries()[0].time, m.entries()[0].timeless], [day(4), '10:00', true])
    await moveNext(m.sql, m.el, m.id, Math.floor(new Date(`${day(4)}T18:00:00`).getTime() / 1000), null)
    assert.equal('timeless' in m.entries()[0], false)
  })

  test('negative: a wrong number, a place with no day — refused, and the calendar is untouched', async () => {
    const m = await matter()
    const before = JSON.stringify(m.entries())
    const out = await Promise.all([next(m, '--at', `${day(2)} 09:30`, '--minutes', 'час'), next(m, '--at', `${day(2)} 09:30`, '--minutes', '0'), next(m, '--place', 'Hospiten Sur')])
    assert.deepEqual(out.map((r) => r.status), [2, 2, 2])
    assert.match(out[2].out, /belong to an event on the clock/)
    assert.equal(JSON.stringify(m.entries()), before)
  })

  test('a planned step on its own clock says its place and its minutes too', async () => {
    const m = await matter()
    const p = await addMyPlace(m.sql, HOSPITEN)
    const r = await m.run('event', m.id, 'decided', 'Сдать кровь', '--status', 'planned', '--at', `${day(1)} 08:15`, '--place', 'hospiten', '--minutes', '20')
    assert.equal(r.status, 0, r.out)
    const e = m.entries().find((x) => x.step)
    assert.deepEqual([e.minutes, e.place.id], [20, p.id])
    const at = (await m.sql('SELECT name, lat FROM tg_event_places WHERE event = ?', [e.step]))[0]
    assert.deepEqual([at.name, at.lat], ['Hospiten Sur', 28.0607])
  })

  test('1011-1: `event` makes an event, `record` writes the history, `mark` moves the event; the names of before do the same and say the new ones', async () => {
    const m = await matter()
    const rows = async () => m.sql('SELECT id, kind, status, entry, text FROM tg_thread_events WHERE thread = ? ORDER BY at, id', [m.id])
    const had = (await rows()).length
    const set = await m.run('event', m.id, 'Mercadona', '--at', `${day(1)} 10:50`, '--minutes', '50')
    assert.equal(set.status, 0, set.out); assert.match(set.out, /PROJECTS_EVENT/); assert.doesNotMatch(set.out, /RENAMED/)
    const waits = await m.run('event', m.id, 'Спросить про ткань')
    assert.match(waits.out, /it waits for its hour/)
    const rec = await m.run('record', m.id, 'found', 'Петя чинит ящики')
    assert.match(rec.out, /PROJECTS_RECORD/); assert.doesNotMatch(rec.out, /RENAMED/)
    const now = (await rows()).slice(-3)
    assert.equal((await rows()).length, had + 3)
    assert.deepEqual(now.map((r) => [r.text, r.status, Boolean(r.entry)]).sort(), [['Mercadona', 'planned', true], ['Петя чинит ящики', 'done', false], ['Спросить про ткань', 'planned', false]].sort())
    const id = now.find((r) => r.text === 'Mercadona').id
    assert.match((await m.run('mark', id, 'done')).out, /PROJECTS_MARK.*→ done.*off/)
    assert.match((await m.run('record', m.id, 'found', 'x', '--at', `${day(1)} 12:00`)).out, /a record has no hour ahead/, 'negative: the history holds no hour')
    const before = await m.run('event', m.id, 'found', 'Вася тоже чинит')
    assert.match(before.out, /PROJECTS_RENAMED.*record[\s\S]*PROJECTS_RECORD/)
    assert.match((await m.run('step', id, 'done')).out, /PROJECTS_RENAMED.*mark[\s\S]*PROJECTS_MARK/)
  })
})
