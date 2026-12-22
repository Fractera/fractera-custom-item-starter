// The listeners' note (core step 993-10; npm run test:chat): what the router read beside a matter's words waits for the matter's one
// answer, and code shapes that answer — never the executor. No network, no model.
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { plainOf } from '../projects/args.mjs'
import { attrsOfArgs, cleanAttrs, keepNote, NOTE_MAX_AGE_MS, shapeAnswer, takeNote, timeOfArgs } from './attrs.mjs'

const CHAT = 'mxpdvinxf903a71f'
const word = (o) => `--attrs=${JSON.stringify(o)}`

test('the router\'s one word is read; anything malformed is nothing', () => {
  assert.deepEqual(attrsOfArgs(['m1', 'Купил шуруповёрт', '--kind', 'talk', word({ place: '  строительный   магазин ', timed: false })]), { place: 'строительный магазин', timed: false })
  assert.deepEqual(attrsOfArgs([word({ displeased: true })]), { displeased: true })
  assert.equal(attrsOfArgs(['--attrs={not json']), null, 'negative: broken JSON is no note')
  assert.equal(attrsOfArgs([word({ place: '', displeased: false })]), null, 'negative: nothing read — no note')
  assert.equal(attrsOfArgs(['m1', 'words']), null, 'negative: no word — no note')
  assert.equal(cleanAttrs({ place: 'x'.repeat(200) }).place.length, 60, 'a place is a few words, cut')
})

test('the word never joins the person\'s words (the template\'s own plainOf)', () => {
  const rest = ['m1', 'Купил шуруповёрт', '--kind', 'talk', '--msg', '171', word({ place: 'строительный магазин', timed: false })]
  assert.deepEqual(plainOf(rest), ['m1', 'Купил шуруповёрт'])
})

test('the note is kept for the matter and taken ONCE; a stale one is dropped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'attrs-'))
  assert.equal(keepNote(dir, CHAT, { place: 'строительный магазин', timed: false }, { at: 1000, msg: 171 }), true)
  const file = join(dir, 'matters', 'attrs', `${CHAT}.json`)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).msg, 171)
  assert.deepEqual(takeNote(dir, CHAT, { now: 2000 }), { place: 'строительный магазин', timed: false })
  assert.equal(existsSync(file), false, 'taken once')
  assert.equal(takeNote(dir, CHAT, { now: 2000 }), null, 'negative: a second answer gets nothing')
  keepNote(dir, CHAT, { displeased: true }, { at: 0 })
  assert.equal(takeNote(dir, CHAT, { now: NOTE_MAX_AGE_MS + 1 }), null, 'negative: a stale note is never shown under a later answer')
  assert.equal(existsSync(file), false, 'and it is gone')
  writeFileSync(file, '{broken')
  assert.equal(takeNote(dir, CHAT), null, 'negative: a broken note is nothing')
  assert.equal(keepNote(dir, '../etc', { displeased: true }), false, 'negative: a foreign path is refused')
  assert.equal(keepNote(dir, CHAT, { place: '' }), false, 'negative: nothing to keep')
})

const BUTTONS = [{ label: '💬 В Проекты', href: '/ru/tg/p/x' }, { label: '⬆️ Sonnet', href: '/ru/tg/p/x?up=sonnet-medium', row: 2 }, { label: '⬆️ Opus', href: '/ru/tg/p/x?up=opus-high', row: 2 }]
const ASK = { line: '📍 Запомнить «строительный магазин» среди ваших мест?', buttons: [{ label: '📍 Да, я ещё здесь', href: '/ru/tg/place/a?via=here', row: -3 }, { label: '🗺 Уже уехал, отмечу на карте', href: '/ru/tg/place/a?via=map', row: -2 }, { label: 'Не запоминать', href: '/ru/tg/place/a?via=no', row: -1 }] }

test('code shapes the answer: «когда?» without a time; the place question is its OWN message (993-15, Roma 3524)', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'Шуруповёрт — правильное решение 🔧', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false }, asked: ASK })
  assert.equal(s.said, 'Шуруповёрт — правильное решение 🔧\n\n🕐 Когда это было?', 'the answer holds no place question')
  assert.deepEqual(s.buttons, BUTTONS, 'the answer keeps only its own rows')
  assert.deepEqual(s.ask, { text: '📍 Запомнить «строительный магазин» среди ваших мест?', buttons: ASK.buttons }, 'the second message: the question and its three windows')
  const timed = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: { place: 'заправка', timed: true }, asked: ASK })
  assert.ok(!timed.said.includes('Когда'), 'negative: a told time asks no «когда?»')
  const kept = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false }, asked: null })
  assert.equal(kept.said, 'Ок\n\n🕐 Когда это было?', 'a place kept already: only «когда?»')
  assert.deepEqual(kept.buttons, BUTTONS)
  assert.equal(kept.ask, null, 'negative: nothing asked — no second message')
})

test('code shapes the answer: displeasure — a short sorry and «⬆️ Подумать глубже» first; the person raises the model', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'ПВА схватывается за час.', buttons: BUTTONS, note: { displeased: true } })
  assert.equal(s.said, 'Прости, похоже, я ответил не то 🙏\n\nПВА схватывается за час.')
  assert.deepEqual(s.buttons[0], { label: '⬆️ Подумать глубже · Sonnet', href: '/ru/tg/p/x?up=sonnet-medium', row: -4 })
  assert.deepEqual(s.buttons.slice(1).map((b) => b.label), ['💬 В Проекты', '⬆️ Opus'])
  const top = shapeAnswer({ lang: 'ru', text: 'x', buttons: [BUTTONS[0], { label: '⬇️ Sonnet', href: '/s', row: 2 }], note: { displeased: true } })
  assert.equal(top.buttons.length, 2, 'already on the top model: the sorry, no new button')
  const own = shapeAnswer({ lang: 'ru', text: 'Извини, ты прав — вот петли.', buttons: BUTTONS, note: { displeased: true } })
  assert.equal(own.said, 'Извини, ты прав — вот петли.', 'the executor said sorry itself — no second sorry')
  assert.equal(own.buttons[0].label, '⬆️ Подумать глубже · Sonnet', 'the deeper rung still first')
  const both = shapeAnswer({ lang: 'ru', text: 'x', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false, displeased: true }, asked: ASK })
  assert.equal(both.buttons[0].label, '⬆️ Подумать глубже · Sonnet', 'the deeper rung first in the answer')
  assert.ok(!both.buttons.some((b) => b.label.startsWith('📍')), 'no place window under the answer')
  assert.equal(both.ask.buttons.length, 3, 'the place question rides its own message')
})

test('no note — the answer is untouched (negative control)', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: null })
  assert.equal(s.said, 'Ок')
  assert.deepEqual(s.buttons, BUTTONS)
  assert.equal(s.ask, null)
})

test('993-10 item 7: the time ahead the router read — at on this machine\'s clock, wall on theirs; a day stays a day; anything else is no time', () => {
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00', wall: '2026-12-26 11:00' })]), { at: '2026-12-26 10:00', wall: '2026-12-26 11:00' })
  assert.deepEqual(timeOfArgs(['x', word({ place: 'Леруа', timed: true, at: '2026-12-23', wall: '2026-12-23' })]), { at: '2026-12-23', wall: '2026-12-23' })
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00' })]), { at: '2026-12-26 10:00', wall: '2026-12-26 10:00' }, 'no wall — the same clock')
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00', wall: 'в субботу' })]).wall, '2026-12-26 10:00', 'a broken wall falls back to at')
  for (const bad of [{ at: 'в субботу' }, { at: '2026-12-26T10:00:00Z' }, { at: 20261226 }, { place: 'Леруа', timed: true }, {}]) assert.equal(timeOfArgs([word(bad)]), null, JSON.stringify(bad))
  assert.equal(timeOfArgs(['--attrs={broken']), null)
  assert.equal(timeOfArgs(['--at', '2026-12-26 10:00']), null, 'only the router\'s one word counts')
  assert.equal(cleanAttrs({ at: '2026-12-26 10:00', wall: '2026-12-26 10:00' }), null, 'a time alone leaves no note for the answer: it acts at the hand-over')
})
