import assert from 'node:assert/strict'
import test from 'node:test'
import { going, leads, onGoing } from './tg-going.mjs'

test('a press on a row leads to another screen of the same branch', () => {
  for (const [href, here] of [['/ru/tg/cron', '/ru/tg'], ['/ru/tg', '/ru/tg/cron'], ['/tg/projects/a', '/tg'], ['/ru/design/site', '/ru/design'], ['/ru/tg/plan?day=2026-12-26', '/ru/tg']]) assert.equal(leads(href, here), true, `${here} → ${href}`)
})

test('negative: the same screen, another branch, a page of the site, an outside address, a press for a new tab', () => {
  for (const [href, here] of [['/ru/tg/cron/', '/ru/tg/cron'], ['/ru/tg/plan?day=1', '/ru/tg/plan'], ['/ru/design', '/ru/tg'], ['/ru/admin/users', '/ru/tg'], ['/ru', '/ru/tg'], ['https://t.me/x', '/ru/tg'], ['/ru/tgx', '/ru/tg']]) assert.equal(leads(href, here), false, `${here} → ${href}`)
  assert.equal(leads('/ru/tg/cron', '/ru/tg', { metaKey: true }), false)
  assert.equal(leads('/ru/tg/cron', '/ru/tg', { defaultPrevented: true }), false)
})

test('1012-2: the browser opens from the Mini App and leads back into it; the studio is still another branch', () => {
  for (const [href, here] of [['/ru/browser', '/ru/tg'], ['/ru/tg', '/ru/browser'], ['/ru/browser/connect', '/ru/browser'], ['/ru/mail', '/ru/tg/deeds'], ['/ru/tg', '/ru/mail'], ['/ru/mail/letters/g17', '/ru/mail']]) assert.equal(leads(href, here), true, `${here} → ${href}`)
  assert.equal(leads('/ru/browser', '/ru/design'), false)
})

test('whoever listens hears it, whoever left does not', () => {
  let n = 0
  const off = onGoing(() => { n++ })
  going(); off(); going()
  assert.equal(n, 1)
})
