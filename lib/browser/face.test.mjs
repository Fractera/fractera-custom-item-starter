import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import { agoOf } from './ago.mjs'

// the pure part is TypeScript: compiled here in memory, so the test reads the very file the screens read
const js = ts.transpileModule(readFileSync(new URL('./face.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace('@/lib/clock-window.mjs', new URL('../clock-window.mjs', import.meta.url).href)
const { cardOf, curable, FRESH_MS, needsCheck, reasonOf } = await import(`data:text/javascript,${encodeURIComponent(js)}`)

const NOW = Date.UTC(2026, 11, 26, 14, 0), ago = (min) => (NOW - min * 60_000) / 1000
const on = { here: true, allowed: true, ready: 'yes', checkedAt: ago(1) }

test('white only by a fresh answer: old, another account, being worked out, never asked — a check; forbidden or no such element — none', () => {
  assert.equal(needsCheck(on, NOW), false)
  for (const s of [{ ...on, checkedAt: ago(FRESH_MS / 60_000 + 1) }, { ...on, stale: true }, { ...on, ready: 'checking' }, { ...on, checkedAt: null }, { ...on, ready: 'no', checkedAt: ago(120) }]) assert.equal(needsCheck(s, NOW), true)
  for (const s of [{ ...on, allowed: false, stale: true }, { ...on, here: false }, null]) assert.equal(needsCheck(s, NOW), false)
})

test('the card of the home: off · checking · broken with matters or without · white; silence is never white', () => {
  assert.equal(cardOf(on), 'works'); assert.equal(cardOf(on, 'checking'), 'checking'); assert.equal(cardOf(on, 'silent'), 'broken')
  assert.equal(cardOf({ ...on, stale: true }), 'checking', 'an answer under another account is never white')
  assert.equal(cardOf({ ...on, ready: 'no', reason: 'chrome_closed', jobsWaiting: 0 }), 'broken', 'it is said even when nobody waits (4873)')
  assert.equal(cardOf({ ...on, allowed: false }, 'silent'), 'off'); assert.equal(cardOf({ here: false }), null); assert.equal(cardOf(null, 'checking'), null)
  assert.equal(curable('choose'), true); assert.equal(curable('claude_limit'), false); assert.equal(curable(null), false)
})

test('the hour of the answer in words', () => {
  assert.equal(agoOf(ago(0.5), { lang: 'ru', now: NOW }), 'только что'); assert.equal(agoOf(ago(3), { lang: 'ru', now: NOW }), '3 минуты назад'); assert.equal(agoOf(ago(1), { lang: 'en', now: NOW }), '1 minute ago')
  assert.equal(agoOf(ago(125), { lang: 'ru', now: NOW, zone: 'UTC' }), '26 дек, 11:55')
})

test('the reason: what is missing comes before the switch, a strange word is never shown, none while it works or is being checked', () => {
  assert.equal(reasonOf({ here: true, allowed: false, ready: 'no', reason: 'away' }), 'away')
  assert.equal(reasonOf({ here: true, allowed: false, ready: 'checking' }), 'forbidden'); assert.equal(reasonOf({ here: true, allowed: false, ready: 'yes' }), 'forbidden')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'no', reason: 'not_seen' }), 'not_seen')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'no', reason: 'something new' }), 'chrome_closed')
  assert.equal(reasonOf({ here: true, allowed: true, ready: 'yes' }), null); assert.equal(reasonOf({ here: true, allowed: true, ready: 'checking' }), null)
})
