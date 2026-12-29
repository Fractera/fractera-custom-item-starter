// The press «Да, совпадает» and the list of the world's clocks (core step 1036-4). The moment is the one of the agreed drawings: Tuesday, 29 December 2026, 14:24:31 in Madrid, 23:24:31 in Vladivostok.
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { keepZone, keptZone, meant, trailAt, whoseIsWrong, zoneFileOf } from './clock-confirm.mjs'
import table from './zones.json' with { type: 'json' }
import { byOf, cityOf, inOf, nameOf, offOf, rowsAt } from './zones.mjs'

const NOW = Date.UTC(2026, 11, 29, 13, 24, 31), SUMMER = Date.UTC(2027, 6, 1, 12)
const hour = (off) => new Date(NOW + off * 60_000).toISOString().slice(11, 16)
const phone = (tz, off = offOf(NOW, tz)) => ({ tz, off })

test('the phone shows the hour that was confirmed: its own name is kept, so that its summer is its own', () => {
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone('Africa/Lagos') }, NOW), { keep: 'Africa/Lagos' })
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone('Europe/Madrid') }, NOW), { keep: 'Europe/Madrid' })
  assert.notEqual(offOf(SUMMER, 'Africa/Lagos'), offOf(SUMMER, 'Europe/Madrid'), 'the very reason: they part in summer')
})
test('the phone shows another hour: asked once more, nothing is kept; the second answer is taken as it is and remembers the phone', () => {
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone('Asia/Vladivostok') }, NOW), { ask: { phone: 'Asia/Vladivostok', shown: 'Europe/Madrid' } })
  assert.deepEqual(meant({ shown: 'Europe/Madrid', sure: true, phone: phone('Asia/Vladivostok') }, NOW), { keep: 'Europe/Madrid', against: 'Asia/Vladivostok' })
  assert.deepEqual(meant({ shown: 'Asia/Vladivostok', sure: true, phone: phone('Asia/Vladivostok') }, NOW), { keep: 'Asia/Vladivostok' })
})
test('a row taken by hand: the phone lives in it — the phone\'s own name; another clock within the year — what they took', () => {
  assert.deepEqual(meant({ shown: 'Europe/Madrid', chosen: true, phone: phone('Europe/Paris') }, NOW), { keep: 'Europe/Paris' })
  assert.deepEqual(meant({ shown: 'Africa/Lagos', chosen: true, phone: phone('Europe/Madrid') }, NOW), { keep: 'Africa/Lagos' })
})
test('a phone with old tables names Almaty and shows the hour of before: the hour they see decides, and a name that shows another hour is never kept', () => {
  const old = phone('Asia/Almaty', 360)
  assert.equal(offOf(NOW, 'Asia/Almaty'), 300)
  assert.deepEqual(meant({ shown: 'Asia/Omsk', chosen: true, phone: old }, NOW), { keep: 'Asia/Omsk' })
  assert.deepEqual(meant({ shown: 'Asia/Omsk', phone: old }, NOW), { keep: 'Asia/Omsk' }, 'the server in Omsk: they confirmed 19:24, Almaty would be 18:24')
  assert.deepEqual(meant({ shown: 'Asia/Almaty', phone: old, lang: 'ru' }, NOW), { ask: { phone: 'Asia/Omsk', shown: 'Asia/Almaty' } }, 'the two hours of the question are two different ones')
  assert.deepEqual(meant({ shown: 'Asia/Almaty', sure: true, phone: old }, NOW), { keep: 'Asia/Almaty', against: 'Asia/Almaty' })
})
test('a phone that names nothing or nonsense: its hour is still compared; a zone that is none is refused', () => {
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: null }, NOW), { keep: 'Europe/Madrid' })
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone('Mars/Olympus', 60) }, NOW), { keep: 'Europe/Madrid' })
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone(null, 0), lang: 'ru' }, NOW), { ask: { phone: 'Africa/Dakar', shown: 'Europe/Madrid' } })
  assert.deepEqual(meant({ shown: 'Europe/Madrid', phone: phone(null, 7) }, NOW), { keep: 'Europe/Madrid' }, 'no clock of the world shows such an hour: there is nothing to offer')
  assert.equal(meant({ shown: 'Mars/Olympus', phone: phone('Europe/Madrid') }, NOW), null)
})
test('the name kept is the one of today: a new Linux has no file of «Calcutta»', () => {
  assert.deepEqual(['Asia/Calcutta', 'Europe/Kiev', 'America/Godthab', 'US/Pacific', 'Asia/Kolkata', ' UTC ', 'nowhere', '', null].map(nameOf), ['Asia/Kolkata', 'Europe/Kyiv', 'America/Nuuk', 'America/Los_Angeles', 'Asia/Kolkata', 'UTC', null, null, null])
  assert.deepEqual([cityOf('Atlantic/Canary', 'ru'), byOf('Atlantic/Canary', 'ru'), cityOf('Atlantic/Canary', 'en'), byOf('Asia/Vladivostok', 'ru'), byOf('Asia/Vladivostok', 'en'), cityOf('Asia/Calcutta', 'ru')], ['Канарские острова', 'Канарским островам', 'Canary Islands', 'Владивостоку', 'Vladivostok', 'Индия'])
})
test('the list goes from west to east as it was drawn, and the server\'s own row is marked', () => {
  const list = rowsAt(NOW, 'ru', 'Europe/Berlin')
  assert.deepEqual(list.slice(0, 9).map((r) => `${r.label} ${hour(r.off)}`), ['Паго-Паго, Мидуэй 02:24', 'Адак 03:24', 'Гонолулу, Таити 03:24', 'Маркизские острова 03:54', 'Анкоридж, Джуно 04:24', 'Острова Гамбье 04:24', 'Лос-Анджелес, Ванкувер 05:24', 'Питкэрн 05:24', 'Денвер, Калгари 06:24'])
  assert.deepEqual(list.filter((r) => r.mine).map((r) => `${r.label} ${hour(r.off)}`), ['Мадрид, Париж, Берлин 14:24'])
  assert.deepEqual(list.map((r) => r.off), list.map((r) => r.off).toSorted((a, b) => a - b))
  assert.equal(rowsAt(NOW, 'en').length, list.length)
})
test('every zone this Node knows stands in one row and has its name in both languages', () => {
  const inRows = table.rows.flatMap((r) => r.of)
  assert.equal(new Set(inRows).size, inRows.length, 'no zone in two rows')
  assert.ok(table.rows.length >= 55 && table.rows.length <= 70, `${table.rows.length} rows`)
  for (const [tz, line] of Object.entries(table.names)) assert.ok(line.length === 4 && line.every(Boolean) && /^(в|во|на) /.test(line[3]) && nameOf(tz) === tz, tz)
  for (const r of table.rows) for (const l of ['ru', 'en']) assert.ok(r.of.includes(r[l][0]) && r[l][1].startsWith(cityOf(r[l][0], l)), `${r[l][1]}: the first city is the zone that is kept`)
})
test('«создано в …»: the name in its place, with its own preposition', () => {
  const ru = { 'America/New_York': 'в Нью-Йорке', 'Asia/Vladivostok': 'во Владивостоке', 'Atlantic/Canary': 'на Канарских островах', 'Pacific/Easter': 'на острове Пасхи', 'America/Miquelon': 'на Сен-Пьере и Микелоне', 'Asia/Tokyo': 'в Токио', 'Europe/Athens': 'в Афинах', 'Indian/Mauritius': 'на Маврикии', 'Asia/Calcutta': 'в Индии' }
  for (const [tz, words] of Object.entries(ru)) assert.equal(inOf(tz, 'ru'), words)
  assert.equal(inOf('America/New_York', 'en'), 'in New York')
})
test('the zones they lived by: another clock that stood an hour or more; a slip put right in a minute is no move', () => {
  const dir = mkdtempSync(join(tmpdir(), 'trail-')), had = [process.env.TZ, process.env.SERVICE_DATA_DIR], at = (min) => new Date(NOW + min * 60_000), go = (tz, min) => keepZone(dir, { tz, who: '7' }, at(min)).trail
  process.env.SERVICE_DATA_DIR = dir
  try {
    assert.equal(go('Europe/Madrid', 0), undefined, 'the first one: nobody has moved')
    assert.equal(go('Asia/Vladivostok', 3), undefined, 'three minutes later: it was a slip')
    assert.deepEqual(go('America/New_York', 6000), ['Asia/Vladivostok'])
    assert.deepEqual(go('America/Toronto', 9000), ['Asia/Vladivostok'], 'another name of the same clock is no move')
    assert.deepEqual(go('Asia/Vladivostok', 12_000), ['Asia/Vladivostok', 'America/Toronto'], 'the way back: what was said there will say so')
    assert.deepEqual(trailAt(dir), ['Asia/Vladivostok', 'America/Toronto']); assert.deepEqual(trailAt(undefined), [])
  } finally { for (const [k, v] of [['TZ', had[0]], ['SERVICE_DATA_DIR', had[1]]]) if (v === undefined) delete process.env[k]; else process.env[k] = v; rmSync(dir, { recursive: true, force: true }) }
})
test('the file is written whole, says who pressed and what stood before, and the process counts by it at once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'clock-')), had = [process.env.TZ, process.env.SERVICE_DATA_DIR]
  process.env.SERVICE_DATA_DIR = dir
  try {
    assert.equal(keptZone(dir), null)
    const first = keepZone(dir, { tz: 'Asia/Vladivostok', who: '42' }, new Date(NOW))
    assert.deepEqual(first, { tz: 'Asia/Vladivostok', at: '2026-12-29T13:24:31.000Z', source: 'widget', who: '42', was: null })
    assert.equal(new Date(NOW).getHours(), 23)
    keepZone(dir, { tz: 'America/New_York', who: '42', against: 'Asia/Vladivostok' }, new Date(NOW))
    assert.equal(new Date(NOW).getHours(), 8)
    const file = JSON.parse(readFileSync(zoneFileOf(dir), 'utf8'))
    assert.deepEqual([file.tz, file.was, file.against], ['America/New_York', 'Asia/Vladivostok', 'Asia/Vladivostok'])
    assert.deepEqual(readdirSync(join(dir, 'channel', 'telegram')), ['zone.json'], 'nothing is left beside it')
  } finally {
    rmSync(dir, { recursive: true, force: true })
    if (had[0] === undefined) delete process.env.TZ; else process.env.TZ = had[0]
    if (had[1] === undefined) delete process.env.SERVICE_DATA_DIR; else process.env.SERVICE_DATA_DIR = had[1]
  }
})
test('two clocks part: the third says whose is wrong; agreed or nobody to ask — nobody is blamed', async () => {
  const at = 1_800_000_000_000, MIN = 60_000, io = (server) => ({ now: () => at, witness: async () => at - server })
  assert.deepEqual(await whoseIsWrong(7 * MIN, io(-7 * MIN)), { whose: 'server', by: -7 * MIN }, 'the server is seven minutes behind')
  assert.deepEqual(await whoseIsWrong(7 * MIN, io(0)), { whose: 'phone', by: 7 * MIN }, 'the phone is seven minutes ahead')
  assert.deepEqual(await whoseIsWrong(-7 * MIN, { now: () => at, witness: async () => { throw new Error('no network') } }), { whose: null, by: -7 * MIN })
  let asked = 0
  assert.equal(await whoseIsWrong(89_000, { witness: async () => { asked += 1; return at } }), null); assert.equal(asked, 0, 'nobody is asked while they agree')
})
