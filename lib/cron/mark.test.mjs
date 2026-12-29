// By whose clock an entry lives, said for a person (core step 1036-5): the screens 8 and 9 agreed in Telegram 5939, word by word. They lived in Vladivostok, flew to New York; it is Sunday, 3 January 2027, 10:12 there.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { minuteText } from '../projects/clock.mjs'
import { lateWords } from './late.mjs'
import { dayIn, hourSaid, markOf, placeMark, ringLine, withRing } from './mark.mjs'
import { onWall } from './moment.cjs'

const NY = 'America/New_York', VLA = 'Asia/Vladivostok', LON = 'Europe/London', NOW = Date.UTC(2027, 0, 3, 15, 12)
const entry = (start, time, more = {}) => onWall({ id: 'x', name: 'Позвонить маме', repeat: 'once', enabled: true, start, time, ...more }, NY, NOW)
const who = { lang: 'ru', trail: [VLA] }, mark = (s, w = who) => markOf(s, w)?.text ?? null

test('the screen 8: every entry says by whose hour it lives', () => {
  const mama = entry('2027-01-05', '14:00', { tz: VLA })
  assert.deepEqual([mama.start, mama.time, mark(mama)], ['2027-01-04', '23:00', 'оставлено по Владивостоку: 5 января, 14:00'])
  assert.equal(mark(entry('2027-01-06', '19:30', { tz: NY })), 'создано в Нью-Йорке')
  assert.equal(mark(entry('2027-01-10', '10:00', { tz: VLA })), 'оставлено по Владивостоку: 10 января, 10:00')
  const london = entry('2027-01-12', '10:00', { tz: LON, of: 'Лондон' })
  assert.deepEqual([london.time, mark(london)], ['05:00', 'по Лондону: 10:00'], 'the same day: the hour alone')
  assert.equal(mark(entry('2026-12-01', '08:00', { repeat: 'daily', tz: VLA })), null, 'what repeats goes by the wall of today')
  assert.equal(mark(entry('2026-12-07', '10:00', { repeat: 'weekly', tz: LON, of: 'Лондон' })), 'по Лондону: 10:00', 'what repeats at a place says the place')
})
test('the hour of a place in whole words, both walls in them; an hour of theirs has one wall', () => {
  const MAD = 'Europe/Madrid', at = (zone, more) => onWall({ repeat: 'once', start: '2027-01-05', time: '10:00', tz: LON, of: 'Лондон', ...more }, zone, NOW), ru = (s) => hourSaid(s, { lang: 'ru' }), en = (s) => hourSaid(s, { lang: 'en' })
  assert.deepEqual([ru(at(MAD)), en(at(MAD))], ['5 января в 10:00 по Лондону, у вас будет 11:00', 'January 5 at 10:00 by London time, 11:00 where you are'])
  assert.equal(ru(at(VLA, { time: '15:00' })), '5 января в 15:00 по Лондону, у вас будет 6 января, 01:00')
  assert.equal(ru(at(MAD, { repeat: 'weekly', start: '2027-01-04' })), 'каждый понедельник в 10:00 по Лондону, сейчас это 11:00 у вас')
  assert.equal(ru(at(VLA, { repeat: 'weekly', start: '2027-01-04', time: '20:00' })), 'каждый понедельник в 20:00 по Лондону, сейчас это вторник, 06:00 у вас')
  assert.deepEqual(['daily', 'weekdays', 'monthly', 'yearly'].map((repeat) => ru(at(MAD, { repeat })).split(' по Лондону')[0]), ['каждый день в 10:00', 'по будням в 10:00', 'каждый месяц, 5 числа, в 10:00', 'каждый год, 5 января, в 10:00'])
  assert.equal(ru(at('Atlantic/Canary')), '5 января в 10:00 по Лондону, у вас столько же')
  assert.deepEqual([ru(onWall({ repeat: 'once', start: '2027-01-05', time: '14:00', tz: VLA }, MAD, NOW)), ru(null), ru({ start: '2027-01-05', time: '10:00', timeless: true })], [null, null, null])
  assert.deepEqual([placeMark(at(MAD), 'ru'), placeMark(at('Atlantic/Canary'), 'ru'), placeMark(entry('2027-01-05', '14:00', { tz: VLA }), 'ru'), placeMark(null, 'ru')], [' (по Лондону: 10:00)', '', '', ''])
})
test('who never moved sees no mark at all; the hour of a place says its place even then', () => {
  const home = { lang: 'ru', trail: [] }
  assert.equal(mark(entry('2027-01-06', '19:30', { tz: NY }), home), null)
  assert.equal(mark(entry('2027-01-12', '10:00', { tz: LON, of: 'Лондон' }), home), 'по Лондону: 10:00')
})
test('the machine is nobody\'s place: a letter the element was born with has no mark, a slip put right in a minute has', () => {
  const at = new Date(Date.UTC(2027, 0, 4, 9)).toISOString()
  assert.equal(mark(entry('2027-01-04', '10:00', { at, tz: 'Europe/Madrid' })), null, 'a moment by the clock of the machine')
  assert.equal(mark(entry('2027-01-04', '19:00', { at, tz: VLA })), 'оставлено по Владивостоку: 19:00', 'a press made in Vladivostok: a zone of theirs')
  assert.equal(mark(entry('2027-01-04', '14:00', { tz: 'Europe/Madrid' }), { lang: 'ru', trail: [] }), 'оставлено по Мадриду: 14:00', 'an hour said by a clock confirmed by mistake: it is caught by its mark')
  for (const s of [entry('2027-01-04', '10:00', { timeless: true }), entry('2027-01-04', '10:00')]) assert.equal(mark(s), null, 'the code\'s own hour')
})
test('one hour on both walls: no hour is repeated; two names of one clock are one clock', () => {
  const s = onWall({ repeat: 'once', start: '2027-01-05', time: '14:00', tz: 'Africa/Lagos' }, 'Europe/Madrid', NOW)
  assert.equal(mark(s, { lang: 'ru', trail: ['Africa/Lagos'] }), 'оставлено по Лагосу')
  assert.equal(mark(onWall({ repeat: 'once', start: '2027-01-05', time: '14:00', tz: 'Europe/Madrid' }, 'Europe/Paris', NOW), { lang: 'ru', trail: [] }), null)
})
test('the screen 9: the reminder rings on time and says whose hour it was', () => {
  const mama = entry('2027-01-05', '14:00', { tz: VLA, message: 'Позвонить маме' }), london = entry('2027-01-12', '10:00', { tz: LON, of: 'Лондон' })
  assert.equal(ringLine(mama, who), 'Вовремя: оставлено по Владивостоку, 5 января, 14:00. У вас сейчас 23:00.')
  assert.equal(ringLine(london, who), 'Вовремя: по Лондону 10:00. У вас сейчас 05:00.')
  assert.equal(ringLine(entry('2027-01-06', '19:30', { tz: NY }), who), 'Создано в Нью-Йорке.')
  assert.equal(ringLine(mama, { lang: 'en', trail: [VLA] }), 'On time: set by Vladivostok time, January 5, 14:00. It is 23:00 where you are.')
  assert.equal(withRing(entry('2027-01-04', '08:00', { repeat: 'daily' }), 'Зарядка', who), 'Зарядка')
})
test('a reminder that comes earlier or later than its minute does not say «now»', () => {
  const mama = entry('2027-01-05', '14:00', { tz: VLA }), said = 'Оставлено по Владивостоку, 5 января, 14:00, у вас это 23:00.'
  assert.equal(ringLine({ ...mama, dueFrom: '22:10' }, who), said)
  assert.equal(lateWords({ ...mama, lateFrom: '23:00' }, withRing({ ...mama, lateFrom: '23:00' }, 'Позвонить маме', who), 'ru'), `Опоздало из-за перезапуска, было на 23:00.\nПозвонить маме\n${said}`)
})
test('a matter\'s reminder in both chats: one — under its words, several — beside each', () => {
  const mama = { s: entry('2027-01-05', '14:00', { tz: VLA, message: 'Позвонить маме' }), title: 'Мама', link: 'https://x.dev/ru/tg/projects/family/1' }, gym = { s: entry('2027-01-04', '23:00', { repeat: 'daily', message: 'Зарядка' }), title: 'Спорт', link: null }
  const one = minuteText([mama], 'ru', [VLA])
  assert.equal(one.own, '⏰ Позвонить маме\nВовремя: оставлено по Владивостоку, 5 января, 14:00. У вас сейчас 23:00.')
  assert.equal(one.main, 'Позвонить маме\nВовремя: оставлено по Владивостоку, 5 января, 14:00. У вас сейчас 23:00.\n💬 «Мама» — https://x.dev/ru/tg/projects/family/1')
  const two = minuteText([mama, gym], 'ru', [VLA]).own.split('\n')
  assert.deepEqual(two.slice(1), ['• «Мама»: Позвонить маме (оставлено по Владивостоку: 5 января, 14:00)', '• «Спорт»: Зарядка'])
  assert.equal(minuteText([gym], 'ru').own, '⏰ Зарядка', 'nobody moved: the words as they were')
})
test('a named day is said in words; its year — only when another one would come to mind', () => {
  assert.equal(dayIn('2027-01-04', 'ru', '2026-12-29'), '4 января')
  assert.equal(dayIn('2026-11-05', 'ru', '2026-12-29'), '5 ноября')
  assert.equal(dayIn('2028-03-05', 'ru', '2026-12-29'), '5 марта 2028 г.')
  assert.equal(dayIn('2025-12-30', 'en', '2026-12-29'), 'December 30, 2025')
  assert.equal(dayIn('2028-03-05', 'ru'), '5 марта', 'nobody asks: no year')
})
