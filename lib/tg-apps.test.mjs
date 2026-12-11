// 951: the place of a kind of apps — settings until its first app, then home; a strange kind never leaves settings.
import assert from 'node:assert/strict'
import { APP_KINDS, appsOf, placeOf } from './tg-apps.mjs'

let n = 0
const ok = (name, fn) => { fn(); n++; console.log(`  ✓ ${name}`) }
ok('three kinds in the order of the screens', () => assert.deepEqual(APP_KINDS, ['telegram', 'android', 'ios']))
ok('no apps — every kind in settings', () => { for (const k of APP_KINDS) assert.equal(placeOf(k, []), 'settings') })
ok('no list at all — settings', () => assert.equal(placeOf('telegram', undefined), 'settings'))
ok('the first Telegram app moves Telegram home, the others stay', () => {
  const apps = [{ kind: 'telegram', id: 'shop' }]
  assert.equal(placeOf('telegram', apps), 'home')
  assert.equal(placeOf('android', apps), 'settings')
  assert.equal(placeOf('ios', apps), 'settings')
})
ok('negative: a strange kind with apps of its own never leaves settings', () => assert.equal(placeOf('watch', [{ kind: 'watch' }]), 'settings'))
ok('apps of one kind are listed alone', () => assert.deepEqual(appsOf('ios', [{ kind: 'ios', id: 'a' }, { kind: 'telegram', id: 'b' }]).map((a) => a.id), ['a']))
console.log(`===TG_APPS_TEST_OK=== ${n}`)
