// What a change of the clock means for what is planned (core step 1036-5): the screens 7 and 12 agreed in Telegram 5939.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeOf, changeWords } from './clock-change.mjs'
import { onWall } from './cron/moment.cjs'

const NY = 'America/New_York', VLA = 'Asia/Vladivostok', MAD = 'Europe/Madrid', LON = 'Europe/London'
const NOW = Date.UTC(2027, 0, 3, 15, 10) // Vladivostok 4 January 01:10, New York 3 January 10:10
const e = (name, start, time, more = {}) => ({ id: name, name, repeat: 'once', enabled: true, start, time, tz: VLA, ...more })
const plan = { schedules: [
  e('Проверить почту', '2026-12-01', '08:00', { repeat: 'daily' }), e('Зарядка', '2026-12-01', '07:30', { repeat: 'daily', tz: undefined }), e('Созвон', '2026-12-07', '10:00', { repeat: 'weekly', tz: LON, of: 'Лондон' }),
  e('Оплатить аренду', '2027-01-10', '10:00'), e('Позвонить маме', '2027-01-05', '14:00'), e('Вчера', '2027-01-03', '10:00'), e('Выключена', '2027-01-09', '10:00', { enabled: false }),
  e('Встреча', '2027-01-12', '10:00', { tz: LON, of: 'Лондон' }), e('Без минуты', '2027-01-08', '10:00', { timeless: true }), e('Письмо', '2027-01-04', '16:00', { tz: MAD, at: '2027-01-04T15:00:00.000Z' }),
] }

test('the screen 7: two repeat, two dated ones stay by Vladivostok and ring on time', () => {
  const c = changeOf(plan, { was: VLA, tz: NY, now: NOW })
  assert.equal(c.repeats, 2)
  assert.deepEqual(c.left, [
    { name: 'Позвонить маме', said: { start: '2027-01-05', time: '14:00' }, shown: { start: '2027-01-04', time: '23:00' } },
    { name: 'Оплатить аренду', said: { start: '2027-01-10', time: '10:00' }, shown: { start: '2027-01-09', time: '19:00' } }])
})
test('before the press and after it the same is counted, on either wall', () => {
  const on = (zone) => ({ schedules: plan.schedules.map((s) => onWall(s, zone, NOW)) }), q = { was: VLA, tz: NY, now: NOW }
  assert.deepEqual(changeOf(on(VLA), q), changeOf(plan, q))
  assert.deepEqual(changeOf(on(NY), q), changeOf(plan, q))
})
test('two names of one clock leave nothing behind; the way back leaves what was said there', () => {
  assert.deepEqual(changeOf({ schedules: [e('a', '2027-01-10', '10:00', { tz: MAD })] }, { was: MAD, tz: 'Europe/Paris', now: NOW }).left, [])
  const back = changeOf({ schedules: [...plan.schedules, e('Ужин с Томом', '2027-01-06', '19:30', { tz: NY })] }, { was: NY, tz: VLA, now: NOW })
  assert.deepEqual(back.left, [{ name: 'Ужин с Томом', said: { start: '2027-01-06', time: '19:30' }, shown: { start: '2027-01-07', time: '10:30' } }])
})
test('repeating ones paused as a whole are not counted: they do not ring', () => assert.equal(changeOf({ ...plan, repeatsPaused: true }, { was: VLA, tz: NY, now: NOW }).repeats, 0))
test('the screen 12: the words of the chat', () => {
  const now = Date.UTC(2027, 0, 5, 9, 13), two = { schedules: [e('Звонок в банк', '2027-01-07', '12:00', { tz: MAD }), e('Забрать машину', '2027-01-08', '18:00', { tz: MAD })] }, q = { lang: 'ru', was: MAD, tz: LON }
  assert.equal(changeWords(changeOf(two, { was: MAD, tz: LON, now }), q),
    ' Всё, что повторяется, пойдёт по Лондону. С датой остались по Мадриду 2 записи и прозвенят вовремя: «Звонок в банк» 7 января в 12:00 по Мадриду, у вас это 11:00; «Забрать машину» 8 января в 18:00 по Мадриду, у вас 17:00.')
  assert.equal(changeWords(changeOf(plan, { was: VLA, tz: NY, now: NOW }), { lang: 'ru', was: VLA, tz: NY }).includes('«Позвонить маме» 5 января в 14:00 по Владивостоку, у вас это 4 января, 23:00;'), true, 'another day there: the day is said')
  const five = { schedules: [6, 7, 8, 9, 10].map((d) => e(`Дело ${d}`, `2027-01-${String(d).padStart(2, '0')}`, '12:00', { tz: MAD })) }
  assert.match(changeWords(changeOf(five, { was: MAD, tz: LON, now }), q), / С датой остались по Мадриду 5 записей .*«Дело 8» 8 января в 12:00 по Мадриду, у вас 11:00 и ещё 2\.$/)
  assert.equal(changeWords({ repeats: 0, left: [] }, q), ' Всё, что повторяется, пойдёт по Лондону.', 'nothing stayed: nothing is said of it')
})
