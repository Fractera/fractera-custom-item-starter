// The messages of the chat after a change of the Claude account (core step 1015; the drawing agreed in Telegram 4888, 4907). Telegram and «Браузер» are stand-ins. Run: node --test lib/browser/moved.test.mjs
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { accountMoved, heard, saysOf } from './moved.mjs'

const ON = { here: true, allowed: true, ready: 'yes', browser: { name: 'Browser 2' }, claude: 'a…k@example.com' }
function stand({ before = ON, after = ON, refuse = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'moved-')), tg = join(dir, 'channel', 'telegram'), calls = [], asked = []
  mkdirSync(tg, { recursive: true })
  writeFileSync(join(tg, '.env'), 'TELEGRAM_BOT_TOKEN=T\n'); writeFileSync(join(tg, 'access.json'), JSON.stringify({ allowFrom: ['42'] })); writeFileSync(join(tg, 'person.json'), JSON.stringify({ lang: 'ru' })); writeFileSync(join(dir, 'domain.json'), JSON.stringify({ url: 'https://hq.example.com' }))
  let n = 100, now = before
  const fetchImpl = async (url, init) => {
    const method = String(url).split('/').at(-1), body = JSON.parse(init.body)
    calls.push({ method, ...body })
    const no = refuse?.(method)
    return { status: no ? 400 : 200, json: async () => (no ? { ok: false, description: no } : { ok: true, result: { message_id: method === 'sendMessage' ? ++n : body.message_id } }) }
  }
  const io = { env: { SERVICE_DATA_DIR: dir, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'en,ru' }, fetchImpl, state: async () => now, check: async () => { asked.push('check'); now = after; return after }, seen: async () => { asked.push('seen') } }
  return { io, calls, asked, file: join(dir, 'browser-said.json') }
}
const keysOf = (c) => c.reply_markup.inline_keyboard.flat().map((k) => [k.text, k.web_app.url])

test('the same browser: one message goes from «Проверяю» to «на связи»; «Понятно» takes it away and nothing is left', async () => {
  const s = stand()
  assert.deepEqual(await accountMoved(s.io), { said: true })
  assert.deepEqual(s.calls.map((c) => c.method), ['sendMessage', 'editMessageText'])
  assert.match(s.calls[0].text, /^Вы сменили аккаунт Claude\. Проверяю/); assert.deepEqual(keysOf(s.calls[0]), [])
  assert.equal(s.calls[1].message_id, 101); assert.match(s.calls[1].text, /^✅ Браузер на связи/)
  assert.deepEqual(keysOf(s.calls[1]), [['Понятно', 'https://hq.example.com/ru/browser?heard=1']])
  assert.deepEqual(await heard(s.io), { ok: true, more: false })
  assert.equal(s.calls.at(-1).method, 'deleteMessage'); assert.equal(existsSync(s.file), false); assert.deepEqual(s.asked, ['check', 'seen'])
  await heard(s.io); assert.equal(s.calls.length, 3, 'a second press finds nothing')
})

test('another browser: after «Понятно» the second message, once; its «Понятно» clears the chat', async () => {
  const s = stand({ after: { ...ON, was: { browser: { name: 'Browser <1>' }, claude: 'a…a@example.com', other: true } } })
  await accountMoved(s.io)
  assert.deepEqual(await heard(s.io), { ok: true, more: true })
  const m = s.calls.at(-1)
  assert.equal(m.method, 'sendMessage'); assert.match(m.text, /Теперь я работаю в другом браузере/); assert.match(m.text, /Был: Chrome, «Browser &lt;1&gt;», аккаунт Claude a…a@example\.com\nСтал: Chrome, «Browser 2»/); assert.match(m.text, /LinkedIn/)
  assert.deepEqual(await heard(s.io), { ok: true, more: false })
  assert.equal(s.calls.at(-1).method, 'deleteMessage'); assert.equal(s.calls.at(-1).message_id, 102); assert.deepEqual(s.asked, ['check', 'seen']); assert.equal(existsSync(s.file), false)
})

test('it does not answer: red, the way to the settings, and that key takes the message away; silence of «Браузер» is never «на связи»', async () => {
  for (const after of [{ ...ON, ready: 'no', reason: 'chrome_closed' }, null, { ...ON, stale: true }]) {
    const s = stand({ after })
    await accountMoved(s.io)
    assert.match(s.calls[1].text, /^🔴 Браузер не отвечает/); assert.deepEqual(keysOf(s.calls[1]), [['Открыть настройки', 'https://hq.example.com/ru/browser?seen=1']])
    assert.deepEqual(await heard(s.io, { only: true }), { ok: true, more: false }); assert.equal(s.calls.at(-1).method, 'deleteMessage'); assert.deepEqual(s.asked, ['check'])
  }
  assert.match(saysOf('answer', { ...ON, ready: 'no', reason: 'choose' }, 'ru').html, /несколько браузеров/)
})

test('forbidden, no such element or silent before the start — nothing is said and nothing is run', async () => {
  for (const before of [{ ...ON, allowed: false }, { here: false }, null]) {
    const s = stand({ before })
    assert.deepEqual(await accountMoved(s.io), { said: false, why: 'off' }); assert.deepEqual(s.calls, []); assert.deepEqual(s.asked, [])
  }
})

test('the account changed again before «Понятно»: the older message goes, one stands; a message older than two days is rewritten', async () => {
  const s = stand()
  await Promise.all([accountMoved(s.io), accountMoved(s.io)])
  assert.deepEqual(s.calls.map((c) => c.method), ['sendMessage', 'editMessageText', 'deleteMessage', 'sendMessage', 'editMessageText'])
  const old = stand({ refuse: (m) => (m === 'deleteMessage' ? "Bad Request: message can't be deleted" : m === 'editMessageCaption' ? 'Bad Request: there is no caption in the message to edit' : null) })
  await accountMoved(old.io); await heard(old.io)
  assert.equal(old.calls.at(-1).method, 'editMessageText'); assert.match(old.calls.at(-1).text, /Вы это прочитали/); assert.deepEqual(old.calls.at(-1).reply_markup.inline_keyboard, []); assert.equal(existsSync(old.file), false)
})
