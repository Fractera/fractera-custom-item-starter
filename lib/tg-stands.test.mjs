// Run: node --test lib/tg-stands.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { lives, popsUp, standKey, standOf } from './tg-stands.mjs'

const until = '2026-12-22T14:40:00.000Z'
const card = { id: 'aaaaaaaa' }, question = { id: 'bbbbbbbb', node: true }

test('one thing at a time, the heaviest first: the account, the question of the terminal, the person\'s card', () => {
  assert.deepEqual(standOf({ stop: { kind: 'five', until }, asks: [question, card] }), { kind: 'stop', id: `five:${until}` })
  assert.deepEqual(standOf({ stop: null, asks: [card, question] }), { kind: 'ask', id: 'bbbbbbbb' })
  assert.deepEqual(standOf({ asks: [card] }), { kind: 'ask', id: 'aaaaaaaa' })
})
test('negatives: nothing stands; a card already pressed waits for the agent; the template\'s update stands in nobody\'s way', () => {
  assert.equal(standOf({}), null)
  assert.equal(standOf({ stop: null, asks: null }), null)
  assert.equal(standOf({ asks: [{ ...card, claimedAt: until }, { id: 'cccccccc', update: true }] }), null)
})
test('the window comes up by itself once; a new thing comes up again; the same limit renewed at another hour is a new thing', () => {
  const five = standOf({ stop: { kind: 'five', until } })
  assert.equal(popsUp(five, []), true)
  assert.equal(popsUp(five, [standKey(five)]), false)
  assert.equal(popsUp(standOf({ stop: { kind: 'five', until: '2026-12-22T19:40:00.000Z' } }), [standKey(five)]), true)
  assert.equal(popsUp(null, []), false)
})
test('an open window lives as long as its own thing: outweighed by a limit or pressed — it stays; settled, or another reset — it goes', () => {
  const five = { kind: 'five', until }
  assert.equal(lives({ stop: five, asks: [card] }, 'ask:aaaaaaaa'), true)
  assert.equal(lives({ asks: [{ ...card, claimedAt: until }] }, 'ask:aaaaaaaa'), true)
  assert.equal(lives({ stop: five }, `five:${until}`), false, 'a key without its kind is nobody\'s')
  assert.equal(lives({ stop: five }, `stop:five:${until}`), true)
  assert.equal(lives({ stop: { kind: 'five', until: '2026-12-22T19:40:00.000Z' } }, `stop:five:${until}`), false)
  assert.deepEqual([lives({ asks: [question] }, 'ask:aaaaaaaa'), lives({}, 'ask:aaaaaaaa'), lives({ asks: null }, null)], [false, false, false])
})
