// The door of the person's clock (core step 1036-4): who is asked, what it says, what a press writes, and the locks of its route read from the file. Who is let in is proven on a built server
// (the stand of two places). The moment is the one of the agreed drawings: Tuesday, 29 December 2026, 14:24:31 in Madrid, 23:24:31 in Vladivostok.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { keepZone, keptZone, zoneFileOf } from './clock-confirm.mjs'
import { askedAt } from './clock-asked.mjs'
import { changeSeen, clockHere, clockPressed, clockSeen, clocksOf, mayTurn } from './clock-door.mjs'
import { turnsOf } from './clock-page.mjs'

const NOW = Date.UTC(2026, 11, 29, 13, 24, 31), DAY = 86_400_000, VL = 'Asia/Vladivostok', MAD = 'Europe/Madrid'
const hour = (off, at = NOW) => new Date(at + off * 60_000).toISOString().slice(11, 16)
const PERSON = { who: '7001', ticket: '7001', architect: false, people: ['7001'] }, had = { TZ: process.env.TZ, TZ_GIVEN: process.env.TZ_GIVEN, SERVICE_DATA_DIR: process.env.SERVICE_DATA_DIR }
let dir
before(() => { dir = mkdtempSync(join(tmpdir(), 'clock-door-')); process.env.SERVICE_DATA_DIR = dir })
beforeEach(() => { rmSync(join(dir, 'channel'), { recursive: true, force: true }); process.env.TZ = MAD; delete process.env.TZ_GIVEN })
after(() => { rmSync(dir, { recursive: true, force: true }); for (const [k, v] of Object.entries(had)) { if (v === undefined) delete process.env[k]; else process.env[k] = v } })

/** What the door says, its `turns` held apart: they are always those of the zone it names (1036-5). */
const see = (view = PERSON, now = NOW, lang = 'ru') => { const { turns, ...said } = clockSeen(view, { dir, lang, now }); assert.deepEqual(turns, turnsOf(said.tz, now)); return said }
const press = (b, view = PERSON, now = NOW, lang = 'ru') => clockPressed(b, { dir, who: view.who, lang, now })

test('whose hour it is may be said by a person of this bot, by its own admin, by the architect while the bot knows nobody; never for another person', () => {
  const people = ['7001'], of = (o) => mayTurn({ who: 'x', ticket: null, architect: false, people, ...o })
  assert.deepEqual([of({ ticket: '7001' }), of({ ticket: '7002' }), of({}), of({ architect: true }), of({ architect: true, people: [] }), of({ architect: true, ticket: '7001' }), of({ ticket: '7001', people: [] })], [true, false, true, false, true, true, false])
})
test('nobody has confirmed: the server\'s own hour and the question; the architect who looks at another person\'s element is asked nothing', () => {
  assert.deepEqual(see(), { at: NOW, tz: MAD, city: 'Мадрид', off: 60, confirmed: false, may: true, ask: true, moved: null, today: false })
  assert.deepEqual([see({ ...PERSON, ticket: null, architect: true }).ask, see({ ...PERSON, ticket: '7002' }).ask], [false, false])
})
test('the list: this phone\'s own clock apart, then every clock of the planet from west to east, the server\'s own row marked', () => {
  const q = clocksOf({ phone: VL, off: 600, lang: 'ru', now: NOW })
  assert.deepEqual([q.here, hour(q.here.off)], [{ tz: VL, city: 'Владивосток', off: 600 }, '23:24'])
  assert.deepEqual([q.rows[0].label, q.rows.filter((r) => r.mine).map((r) => r.label), q.rows.some((r) => r.label.startsWith('Владивосток'))], ['Паго-Паго, Мидуэй', ['Мадрид, Париж, Берлин'], true])
  assert.ok(JSON.stringify(q).length < 6000, 'a few kilobytes')
  assert.equal(clocksOf({ phone: 'Asia/Almaty', off: 360, lang: 'ru', now: NOW }).here, null, 'a phone with old tables shows another hour than its zone has: nobody says «on this phone»')
  assert.deepEqual([clocksOf({ phone: 'Mars/Olympus', off: 0, lang: 'ru', now: NOW }).here, clocksOf({ lang: 'en', now: NOW }).here], [null, null])
})
test('«Да, совпадает» by mistake: the phone shows another hour — the second question with both, and nothing is written', () => {
  const said = press({ tz: MAD, phone: { tz: VL, off: 600 } })
  assert.deepEqual(said, { ask: { phone: { tz: VL, city: 'Владивосток', off: 600 }, shown: { tz: MAD, city: 'Мадрид', off: 60 } } })
  assert.equal(existsSync(zoneFileOf(dir)), false)
  assert.equal(see().ask, true)
})
test('the row of the list, then «Да, совпадает»: the clock is kept, this process lives by it, and for this day they are told whose it is', () => {
  assert.deepEqual(press({ tz: VL, chosen: true, phone: { tz: VL, off: 600 } }), { kept: { tz: VL, city: 'Владивосток', off: 600 }, asked: null, stays: false })
  assert.deepEqual([keptZone(dir).tz, keptZone(dir).who, keptZone(dir).source, new Date(NOW).getHours()], [VL, '7001', 'widget', 23])
  assert.deepEqual(see(), { at: NOW, tz: VL, city: 'Владивосток', off: 600, confirmed: true, may: true, ask: false, moved: null, today: true })
  assert.equal(see({ ...PERSON, ticket: null, architect: true }).today, false, 'the architect is told nothing on the home of another person')
  assert.equal(see(PERSON, Date.UTC(2026, 11, 29, 13, 59)).today, true, 'it is 23:59 on their wall')
  assert.equal(see(PERSON, Date.UTC(2026, 11, 29, 14, 0)).today, false, 'their next day has begun, though it is the same day in Madrid')
})
test('the answer to the second question is taken as it is and remembers the phone', () => {
  assert.deepEqual(press({ tz: MAD, sure: true, phone: { tz: VL, off: 600 } }), { kept: { tz: MAD, city: 'Мадрид', off: 60 }, asked: null, stays: false })
  assert.deepEqual([keptZone(dir).tz, keptZone(dir).against], [MAD, VL])
})
test('a phone in Lagos says yes to the hour of Madrid: Lagos is kept, and in summer it is an hour apart', () => {
  assert.equal(press({ tz: MAD, phone: { tz: 'Africa/Lagos', off: 60 } }).kept.tz, 'Africa/Lagos')
  assert.equal(hour(see(PERSON, NOW + 180 * DAY).off, NOW + 180 * DAY), '14:24')
})
test('a clock the node kept before is confirmed: no question, and no line for the day', () => {
  keepZone(dir, { tz: VL, who: '7001' }, new Date(NOW))
  writeFileSync(zoneFileOf(dir), JSON.stringify({ tz: VL, at: new Date(NOW).toISOString(), source: 'agent' }))
  assert.deepEqual([see().confirmed, see().ask, see().today], [true, false, false])
})
test('the card of the settings: what a change means, in the words «по …»; another person\'s clock is seen and not turned', () => {
  const plan = { schedules: [{ id: 'a', name: 'Зарядка', repeat: 'daily', enabled: true, start: '2026-12-01', time: '07:30' }, { id: 'b', name: 'Позвонить маме', repeat: 'once', enabled: true, start: '2027-01-05', time: '14:00', tz: VL }] }
  assert.deepEqual(changeSeen(plan, { was: VL, tz: 'America/New_York', lang: 'ru', now: NOW }), { by: 'Нью-Йорку', was: 'Владивостоку', repeats: 1, left: 1 })
  assert.deepEqual([changeSeen(plan, { was: VL, tz: VL, lang: 'ru', now: NOW }), changeSeen(plan, { was: VL, tz: 'Mars/Olympus', lang: 'ru', now: NOW })], [null, null])
  assert.deepEqual([see({ ...PERSON, ticket: null, architect: true }).may, see().may], [false, true])
})
test('nonsense writes nothing', () => {
  for (const b of [{}, { tz: 'Mars/Olympus' }, { tz: null, phone: 7 }, { tz: '../../etc/passwd' }, { tz: ['Europe/Madrid', 1] }]) assert.equal(press(b), null, JSON.stringify(b))
  assert.equal(existsSync(zoneFileOf(dir)), false)
  assert.deepEqual(press({ tz: MAD, phone: { tz: 7, off: 'ten' } }).kept.tz, MAD, 'a phone that says nothing is no phone')
})
test('the route: every answer behind the admin\'s lock, a press only from its own page and only by whose clock it is, never cached', () => {
  const route = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'app', '[lang]', '(protectedLayer)', 'tg', 'api', 'clock', 'route.ts'), 'utf8')
  const get = route.slice(route.indexOf('export async function GET')), post = get.slice(get.indexOf('export async function POST'))
  for (const f of [get, post]) assert.match(f.split('\n').slice(1, 3).join('\n'), /await viewerOf\(req\)\s+if \(!view\) return say\(\{ ok: false \}, status\)/)
  assert.match(route, /adminSessionOfMiniApp\(req\)\s+if \(!session\) return \{ status, view: null \}/)
  const at = ['fromOwnPage(req)', 'mayTurn(view)', 'clockPressed('].map((s) => post.indexOf(s))
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2], 'the locks stand before the pen')
  assert.match(route, /"Cache-Control": "no-store"/)
})

test('their phone names its zone at an opening (1036-6): London after Madrid is asked about on the home, of this person alone; staying or going ends it, and the line of the day stands', () => {
  const LON = 'Europe/London', JAN = Date.UTC(2027, 0, 5, 9, 12, 8), here = (tz, before, view = PERSON, now = JAN) => clockHere({ do: 'here', phone: { tz, off: tz === LON ? 0 : 60 }, before }, view, { dir, lang: 'ru', now }).road
  const at = (view = PERSON, now = JAN) => see(view, now), lives = () => keepZone(dir, { tz: MAD, who: '7001' }, new Date(Date.UTC(2026, 11, 20)))
  assert.equal(here(LON, null), 'first', 'nobody has confirmed any clock: the first question stands on the home already')
  lives()
  assert.deepEqual([here(MAD, null), at().moved, here(LON, LON), here(LON, MAD, { ...PERSON, ticket: null, architect: true }), here(LON, MAD, { ...PERSON, who: '7002', ticket: '7002', people: ['7001', '7002'] }), askedAt(dir, JAN)], ['same', null, 'stays', 'none', 'none', null])
  assert.equal(here(LON, MAD), 'moved')
  const m = at()
  assert.deepEqual([m.tz, m.ask, m.today, m.moved, hour(m.moved.off, JAN), hour(m.moved.was.off, JAN)], [MAD, false, false, { tz: LON, city: 'Лондон', off: 0, was: { tz: MAD, city: 'Мадрид', off: 60, by: 'Мадриду' }, yesterday: true }, '09:12', '10:12'])
  assert.deepEqual([at({ ...PERSON, ticket: null, architect: true }).moved, at({ ...PERSON, who: '7002', ticket: '7002', people: ['7001', '7002'] }).moved], [null, null], 'nobody else is asked')
  const stay = press({ tz: MAD, sure: true, phone: { tz: LON, off: 0 } }, PERSON, JAN)
  assert.deepEqual([stay.kept.tz, stay.stays, stay.asked.tz, keptZone(dir).against, at().moved, at().today, here(LON, null)], [MAD, true, LON, LON, null, true, 'stays'])
  assert.equal(here(LON, MAD), 'moved', 'the second trip asks again')
  const go = press({ tz: LON, phone: { tz: LON, off: 0 } }, PERSON, JAN)
  assert.deepEqual([go.kept.tz, go.stays, go.asked.was, at().tz, at().moved, at().today], [LON, false, MAD, LON, null, true])
  assert.equal(here(MAD, LON, PERSON, JAN + 3_600_000), 'moved')
  assert.equal(at(PERSON, JAN + 3_600_000).moved.yesterday, false, 'home the same evening: they did not live by London yesterday')
  assert.equal(clockHere({ do: 'here' }, PERSON, { dir, lang: 'ru', now: JAN }).road, 'none', 'a phone that told nothing')
})
test('a phone whose hour was set by hand still names Madrid (1036-6): the hour of London is an arrival, the hour of home is none, and the place it was taken for goes back to the phone', () => {
  const LON = 'Europe/London', JAN = Date.UTC(2027, 0, 5, 9, 12, 8), here = (off, before, tz = MAD) => { const r = clockHere({ do: 'here', phone: { tz, off }, before }, PERSON, { dir, lang: 'ru', now: JAN }); return [r.road, r.place] }
  keepZone(dir, { tz: MAD, who: '7001' }, new Date(Date.UTC(2026, 11, 20)))
  assert.deepEqual(here(60, null), ['same', MAD])
  assert.deepEqual(here(0, MAD), ['moved', LON], 'of the clocks that show it the one of their own part of the world, never Dakar')
  assert.deepEqual(here(60, LON), ['back', MAD], 'set back before they answered: the question answered itself')
  assert.deepEqual(here(60, LON, LON), ['same', MAD], 'a phone of London that shows the hour they live by: Madrid, never Casablanca')
  assert.deepEqual(clockHere({ do: 'here', phone: { tz: LON, off: 0 }, before: MAD }, { ...PERSON, ticket: null, architect: true }, { dir, lang: 'ru', now: JAN }), { road: 'none', asked: null, place: null })
})
