// 995-1: the Mini App never fetches the shell kit's script; every other page does, as before.
import assert from 'node:assert/strict'
import test from 'node:test'
import { MINI_APP, shellLoader } from './mini-app.mjs'

test('the Mini App and every screen under it are known by the address', () => {
  for (const p of ['/tg', '/tg/', '/ru/tg', '/ru/tg/', '/ru/tg/projects/home/dom/mxrfznot60536553', '/en/tg/cron', '/pt-BR/tg/keys', '/zh-Hans/tg', '/ru/design', '/ru/design/site', '/design']) {
    assert.equal(MINI_APP.test(p), true, p)
  }
})

test('negative: every other page is not the Mini App', () => {
  for (const p of ['/', '/ru', '/ru/', '/ru/blog', '/ru/tgx', '/tgx', '/ru/blog/tg', '/ru/admin/tg', '/ru/telegram', '/ru/designs', '/ru/blog/design']) {
    assert.equal(MINI_APP.test(p), false, p)
  }
})

test('the loader appends the kit\'s script on a page and nothing on a Mini App screen', () => {
  const run = (pathname) => {
    const added = []
    const document = { createElement: (tag) => ({ tag }), body: { appendChild: (s) => added.push(s) } }
    new Function('location', 'document', shellLoader('/shell-kit/shell-kit.abc123.js'))({ pathname }, document)
    return added
  }
  assert.deepEqual(run('/ru/tg/projects'), [], 'a Mini App screen fetches nothing')
  const [s] = run('/ru')
  assert.deepEqual([s.tag, s.src, s.async], ['script', '/shell-kit/shell-kit.abc123.js', true])
  assert.equal(run('/ru/blog/post').length, 1)
})
