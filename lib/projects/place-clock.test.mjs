// node lib/projects/place-clock.test.mjs — an hour of a place, end to end (core step 1036-7): the real command, a real SQLite file, a real calendar; the person lives in Madrid, whatever clock this machine has.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { day, matter } from '../matters/matter-bench.mjs'
import { onWall } from '../cron/moment.cjs'
import { addMyPlace } from './my-places.mjs'

const MAD = 'Europe/Madrid', LON = 'Europe/London', on = day(12)
/** The matter's entries as the file keeps them, the check aside: [the hour, its zone, the place]. */
const kept = (m) => m.entries().filter((e) => !Number.isInteger(e.check) && e.enabled !== false).map((e) => [e.time, e.tz, e.of])
const bench = () => matter({ tz: MAD })

describe('an hour of a place, by the command', { concurrency: 4 }, () => {
  test('a zone named beside the hour: London\'s 10:00 is 11:00 in Madrid, and both are said in ready words', async () => {
    const m = await bench(), r = await m.run('next', m.id, 'Встреча с Джоном', '--at', `${on} 10:00`, '--tz', LON)
    assert.equal(r.status, 0, r.out)
    assert.deepEqual(kept(m), [['10:00', LON, 'Лондон']])
    assert.deepEqual([onWall(m.entries()[0], MAD).start, onWall(m.entries()[0], MAD).time], [on, '11:00'])
    assert.match(r.out, /===HOUR=== say it so: «\d+ [а-я]+ в 10:00 по Лондону, у вас будет 11:00»/)
    const again = await m.run('next', m.id, 'встреча с Джоном', '--at', `${on} 12:00`)
    assert.deepEqual([again.status, ...kept(m)], [0, ['12:00', LON, 'Лондон']], '«перенеси на 12»: the same event, its clock stays')
    assert.equal((await m.run('next', m.id, 'Купить билет', '--at', `${on} 09:00`)).status, 0)
    assert.deepEqual(kept(m), [['09:00', MAD, undefined]], 'other words are another event: nothing is inherited')
  })
  test('a bare city, a kept place abroad, a kept place at home, a thing with a city in its name', async () => {
    const m = await bench()
    await addMyPlace(m.sql, { name: 'офис Джона', lat: 51.5074, lon: -0.1278, kind: 'other', source: 'map' })
    await addMyPlace(m.sql, { name: 'паб Лондон', lat: 40.4168, lon: -3.7038, kind: 'other', source: 'map' })
    const says = async (words, place) => { const r = await m.run('event', m.id, words, '--at', `${on} 10:00`, '--place', place); assert.equal(r.status, 0, r.out); return r.out }
    await says('Обед', 'Лондон')
    await says('Встреча', 'офис Джона')
    const pub = await says('Пиво', 'паб Лондон')
    assert.deepEqual(kept(m), [['10:00', LON, 'Лондон'], ['10:00', LON, 'Лондон'], ['10:00', MAD, undefined]])
    assert.ok(!pub.includes('===HOUR==='), 'one wall: nothing to add')
    const blind = await says('Осмотр', 'у Марины')
    assert.match(blind, /nobody knows where «у Марины» is, so its hour is by their own clock.*--tz <its zone>/)
    assert.deepEqual(kept(m).at(-1), ['10:00', MAD, undefined])
  })
  test('their own hour named beside a thing in London stays theirs; a zone nobody knows keeps nothing', async () => {
    const m = await bench()
    assert.equal((await m.run('event', m.id, 'Созвон с Джоном', '--at', `${on} 10:00`, '--place', 'Лондон', '--tz', MAD)).status, 0)
    assert.deepEqual(kept(m), [['10:00', MAD, 'Мадрид']])
    const bad = await m.run('event', m.id, 'Созвон', '--at', `${on} 10:00`, '--tz', 'Mars/Base')
    assert.deepEqual([bad.status, kept(m).length], [2, 1])
    assert.match(bad.out, /is no zone — a name as Europe\/London/)
  })
  test('what code hears in their words: the clock they named, never one it does not know', async () => {
    const heard = async (words) => {
      const m = await bench()
      await m.says(words)
      await m.run('note', m.id, words, `--attrs=${JSON.stringify({ at: `${on} 20:00`, wall: `${on} 20:00` })}`)
      return { m, a: await m.answer() }
    }
    const york = await heard('созвон в 20:00 по Нью-Йорку')
    assert.deepEqual(kept(york.m), [['20:00', 'America/New_York', 'Нью-Йорк']])
    assert.match(york.a.text, /⏰ Напомню: .+ \(по Нью-Йорку: .*20:00\)$/)
    const spain = await heard('созвон в 20:00 по испанскому времени')
    assert.deepEqual(kept(spain.m), [])
    assert.match(spain.a.out, /left alone: they named a clock code does not know \(«по испанскому времени»\)/)
    assert.deepEqual(kept((await heard('забрать путеводитель по Лондону в 20:00')).m), [['20:00', MAD, undefined]])
  })
})
