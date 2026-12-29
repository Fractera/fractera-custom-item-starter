// The person has moved (core step 1036-6): is it an arrival, whose is it, the words of the alarm, its keys and what a press means. The moment is the one of the agreed drawings 10–12: Tuesday, 5 January 2027,
// 09:12 in London, 10:12 in Madrid.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { livedYesterday, movedWords, moveKeys, moveOf, placeOf, pressOf, stayedWords, theirClock } from './clock-moved.mjs'

const MAD = 'Europe/Madrid', LON = 'Europe/London', NOW = Date.UTC(2027, 0, 5, 9, 12, 8), DAY = 86_400_000, days = (n) => new Date(NOW - n * DAY).toISOString()
const kept = (more = {}) => ({ tz: MAD, at: days(20), who: '77', ...more })

test('an arrival is asked about, not a zone: the first time here, a second trip, a laptop that stays at home', () => {
  const phone = (to, before, k = kept()) => moveOf({ kept: k, to, by: 'phone', before }, NOW)
  assert.deepEqual([phone(LON, null), phone(LON, MAD), phone(LON, 'Europe/Paris')], ['moved', 'moved', 'moved'], 'a new phone in London · it flew in · by way of Paris')
  assert.deepEqual([phone(LON, LON), phone(LON, 'Europe/Lisbon')], ['stays', 'stays'], 'it named this very clock at its last opening here: it has not arrived now')
  assert.deepEqual([phone(MAD, LON), phone('Europe/Paris', LON), phone('Africa/Ceuta', null)], ['same', 'same', 'same'], 'home, or where the clock is the same the year round: silence')
  assert.equal(phone('Africa/Lagos', null), 'moved', 'one hour with Madrid in January and another in summer: two clocks')
  const stayed = kept({ at: days(1), against: LON })
  assert.deepEqual([phone(LON, LON, stayed), phone(LON, null, stayed), phone(LON, MAD, stayed), phone('Asia/Tokyo', LON, stayed)], ['stays', 'stays', 'moved', 'moved'], '«остаюсь по Мадриду» holds until the next arrival, on another device too')
  assert.equal(phone(LON, 'Mars/Olympus', stayed), 'stays', 'a device that named nonsense is a new one')
  assert.equal(phone(LON, null, null), 'first')
})

test('told in words: once a trip, a week long; nobody confirmed a clock yet — that is asked first', () => {
  const said = (to, k = kept()) => moveOf({ kept: k, to, by: 'words' }, NOW)
  assert.deepEqual([said(LON), said('Europe/Paris'), said(LON, null)], ['moved', 'same', 'first'])
  assert.deepEqual([1, 6, 8].map((n) => said(LON, kept({ at: days(n), against: LON }))), ['stays', 'stays', 'moved'])
  assert.equal(said('Asia/Tokyo', kept({ at: days(1), against: LON })), 'moved', 'on from there')
})

test('whose move it is, and where a phone stands', () => {
  const v = (who, people) => ({ who, people })
  assert.deepEqual([theirClock(v('77', ['77']), kept({ who: 'account' })), theirClock(v('88', ['77', '88']), kept()), theirClock(v('77', ['77', '88']), kept()), theirClock(v('x', []), kept({ who: 'x' })), theirClock(v('x', []), null), theirClock(v('99', ['77']), kept())],
    [true, false, true, true, true, false])
  assert.deepEqual([placeOf({ tz: LON, off: 0 }, 'ru', NOW), placeOf({ tz: 'Asia/Almaty', off: 360 }, 'ru', NOW), placeOf({ tz: LON, off: null }, 'ru', NOW), placeOf({ tz: null, off: null }, 'ru', NOW), placeOf(null, 'ru', NOW)].map((z, i) => (i === 1 ? z !== 'Asia/Almaty' && z !== null : z)),
    [LON, true, LON, null, null], 'a phone with old tables: the clock of the world that shows its hour')
})

test('the alarm in his words, the keys as on the drawing: where they are first and blue, staying second, then every other clock from west to east', () => {
  const at = { lang: 'ru', tz: LON, was: MAD }
  assert.equal(movedWords(at), '⚠️ Вчера вы находились в часовом поясе Мадрид, сегодня вы находитесь в часовом поясе Лондон. Нам нужно синхронизировать часы для дальнейшего взаимодействия. Пожалуйста, выберите из списка ваш текущий часовой пояс.')
  assert.match(movedWords({ ...at, named: true }), /часовой пояс\. Вы назвали время: поставлю его, как только выберете\.$/)
  assert.match(movedWords({ ...at, list: false }), /Пожалуйста, выберите ваш текущий часовой пояс\.$/)
  assert.match(movedWords({ ...at, yesterday: false }), /^⚠️ До сих пор вы находились в часовом поясе Мадрид, сейчас вы находитесь в часовом поясе Лондон\. /)
  const keys = moveKeys({ ...at, now: NOW }), text = keys.map((k) => (typeof k === 'string' ? k : k.text))
  assert.deepEqual([keys[0], ...text.slice(1, 6)], [{ text: 'Лондон · 09:12', style: 'primary' }, 'Остаюсь по Мадриду · 10:12', 'Паго-Паго, Мидуэй · 22:12', 'Адак · 23:12', 'Гонолулу, Таити · 23:12', 'Маркизские острова · 23:42'])
  assert.deepEqual([keys.length, new Set(text).size, text.filter((t) => /^(Лондон|Мадрид)/.test(t)).length], [61, 61, 1])
  for (const lang of ['ru', 'en']) for (const yesterday of [true, false]) for (const list of [true, false]) assert.doesNotMatch(movedWords({ ...at, lang, yesterday, list, named: true }), /undefined|null|—/)
  assert.deepEqual([stayedWords({ lang: 'ru', tz: MAD, back: false, now: NOW + 60_000 }), stayedWords({ lang: 'ru', tz: MAD, back: true, now: NOW })], ['✅ Часы по-прежнему идут по Мадриду, сейчас 10:13.', '✅ Вы снова по Мадриду, часы не меняю.'])
  assert.deepEqual([livedYesterday(kept({ at: days(1) }), NOW), livedYesterday(kept({ at: new Date(NOW - 3_600_000).toISOString() }), NOW), livedYesterday(null, NOW)], [true, false, true], 'two flights in one day: no «yesterday»')
})

test('a press comes as their own words: every key of the list, a place typed or said by voice; anything else is no answer', () => {
  const q = { kind: 'moved', tz: LON, was: MAD, at: days(0) }, press = (t, w = q) => pressOf(t, w, NOW)
  assert.deepEqual(['Лондон · 09:12', 'Лондон', 'по Лондону', 'в Лондоне.', 'London', 'Остаюсь по Мадриду · 10:12', 'остаюсь по мадриду', 'Мадрид', 'I stay by Madrid', 'Нью-Йорк, Торонто · 04:12'].map((t) => press(t)), [LON, LON, LON, LON, LON, MAD, MAD, MAD, MAD, 'America/New_York'])
  assert.deepEqual(['я в Лондоне, но часы оставь мадридские', 'Лондон красивый город', 'да', '', null, 'завтра в 14:00 катер', 'Марс'].map((t) => press(t)), [null, null, null, null, null, null, null])
  for (const lang of ['ru', 'en']) for (const k of moveKeys({ lang, tz: LON, was: MAD, now: NOW })) assert.ok(press(typeof k === 'string' ? k : k.text), JSON.stringify(k))
  assert.deepEqual([press('Лондон', { ...q, tz: 'Europe/Guernsey' }), press('Мадрид', { ...q, was: 'Europe/Paris' })], ['Europe/Guernsey', 'Europe/Paris'], 'the names their phone gave stay theirs')
  const first = { kind: 'first', tz: MAD, at: days(0), chat: '77' }
  assert.deepEqual([press('Владивосток · 23:24', first), press('Остаюсь по Мадриду', first)], ['Asia/Vladivostok', null])
})
