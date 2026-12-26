// Run: node --test lib/chat/one-keyboard.test.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { oneKeyboard } from './one-keyboard.mjs'

const key = (label) => [[{ label, href: '/ru/tg' }]]
const shown = (list) => oneKeyboard(list).filter((m) => m.buttons?.length).map((m) => m.id)

test('one keyboard in the whole talk — the last message that has one; the messages themselves stay', () => {
  const talk = [{ id: 'a', buttons: key('Opus') }, { id: 'b' }, { id: 'c', buttons: key('Haiku') }]
  assert.deepEqual(shown(talk), ['c'])
  assert.deepEqual(oneKeyboard(talk).map((m) => m.id), ['a', 'b', 'c'])
  assert.deepEqual(talk[0].buttons, key('Opus'), 'the kept talk is not changed')
})
test('negatives: words after the last answer keep its buttons; no buttons at all; an empty keyboard is not one', () => {
  assert.deepEqual(shown([{ id: 'a', buttons: key('Opus') }, { id: 'b', buttons: key('Haiku') }, { id: 'mine' }]), ['b'])
  assert.deepEqual(shown([{ id: 'a' }, { id: 'b' }]), [])
  assert.deepEqual(shown([{ id: 'a', buttons: key('Opus') }, { id: 'b', buttons: [] }]), ['a'])
  assert.deepEqual(oneKeyboard([]), [])
})
test('4319, 4778: the keyboard before becomes the small card of where it stands, with its way; an open question wins wherever it stands; while somebody thinks none lives', () => {
  const past = (id) => ({ title: id, line: 'Вы отметили это 25 дек, 11:45:22', aside: '18:00', href: `/ru/${id}` }), card = (id) => ({ id, text: `**${id}**`, attachments: [{ kind: 'image' }], buttons: key('Открыть'), past: past(id) }), ask = { id: 'ask', text: 'Где?', buttons: [[{ label: 'Дома', press: 'home' }]] }
  const two = oneKeyboard([card('a'), ask])
  assert.deepEqual([two[0].small, two[0].text, two[0].attachments, two[0].buttons, two[1].buttons], [past('a'), null, undefined, undefined, ask.buttons], 'neither its photo nor its words are left')
  assert.deepEqual(shown([ask, card('a')]), ['ask'], 'a card that came under the question does not take its keys')
  assert.deepEqual([shown([card('a'), card('b')]), oneKeyboard([card('a'), card('b')])[1].small], [['b'], undefined])
  assert.deepEqual(oneKeyboard([card('a')], { closed: true }).map((m) => [m.buttons, m.small.title]), [[undefined, 'a']])
})
test('1015: a card that waits for a word keeps its own keys, a keyboard that only leads somewhere gives way to it, a question with keys that act does not', () => {
  const form = { id: 'f', form: { from: 'a', title: 'Отправить?', keys: [{ label: 'Да', press: 'send' }] } }, ask = { id: 'ask', buttons: [[{ label: 'Дома', press: 'home' }]] }
  assert.deepEqual(shown([{ id: 'a', buttons: key('Открыть') }, form]), []); assert.deepEqual(oneKeyboard([form]), [form]); assert.deepEqual(shown([ask, form]), ['ask'])
  assert.deepEqual(shown([{ id: 'a', buttons: key('Открыть') }, { id: 'g', form: { from: 'a', title: 'Отправляю', keys: [] } }]), ['a'])
})
test('🔒 every screen that draws a talk draws it through this rule', () => {
  const files = execFileSync('git', ['grep', '-l', '-E', 'from "@/_tools/chat/client/chat.client"', '--', 'app', 'components'], { encoding: 'utf8' }).split('\n').filter(Boolean)
  assert.ok(files.length >= 2, 'the screens are found')
  assert.deepEqual(files.filter((f) => !/messages=\{oneKeyboard\(/.test(readFileSync(f, 'utf8'))), [], 'these draw every keyboard they hold')
})
