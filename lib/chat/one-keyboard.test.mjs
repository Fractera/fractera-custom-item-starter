// Run: node --test lib/chat/one-keyboard.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { oneKeyboard } from './one-keyboard.mjs'

const key = (label) => [[{ label, href: '/ru/tg' }]]
const shown = (list) => oneKeyboard(list).filter((m) => m.buttons?.length).map((m) => m.id)

test('one block of buttons in the whole talk — the last message that has one; the messages themselves stay', () => {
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
