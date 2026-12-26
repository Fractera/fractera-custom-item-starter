// 1015, npm run test:mail — what the screens say of the mail (face.ts) and the talk of its day (talk.mjs) over a real SQLite in memory; «Почта» is a stand-in. Every sample has its negative.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'
import { ensureChatTables, loadChat } from '../chat/store.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { askMailTalk, chatOfMail, pairsOf, saidOf } from './talk.mjs'

// the pure part is TypeScript: compiled here in memory, so the test reads the very file the screens read
const js = ts.transpileModule(readFileSync(new URL('./face.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace('@/lib/chat/small-card.mjs', new URL('../chat/small-card.mjs', import.meta.url).href)
const { asksPassword, doneCard, hourOf, linesOf, namesOf, reasonOf, stepOf } = await import(`data:text/javascript,${encodeURIComponent(js)}`)
const letter = (more) => ({ id: 'g1', who: 'Фонд Norte', address: 'hola@fondo.example', line: 'Зовут на звонок', topic: 'work', state: 'wait_me', at: 1, ...more })

test('the first thing a person needs: no element, no box, a password never given, the letters; an unknown silence is not «no box»', () => {
  assert.equal(stepOf(null), 'silent'); assert.equal(stepOf({ here: false }), 'absent')
  assert.equal(stepOf({ here: true, state: 'none' }), 'connect'); assert.equal(stepOf({ here: true, state: 'no_password' }), 'connect')
  for (const state of ['first_pass', 'working', 'trouble', 'off']) assert.equal(stepOf({ here: true, state }), 'day')
  assert.equal(stepOf({ here: true, state: 'no_password', first: { since: '2026-12-15' } }), 'day', 'a box that was read once is not connected anew: its reason stands above its letters')
})
test('which reasons wait for new letters of a password, and which do not', () => {
  for (const code of ['password_revoked', 'password_wrong', 'no_app_passwords']) assert.equal(asksPassword({ code }), true)
  for (const code of ['server_silent', 'model_limit', 'model_unavailable', 'off_by_you', 'something_new']) assert.equal(asksPassword({ code }), false)
  assert.equal(reasonOf({ here: true, state: 'working', reasons: [] }), null); assert.equal(asksPassword(null), false)
})
test('whoever waits is named first; of the rest the thing comes first, then whose it is and till when; nothing is invented for a bare letter', () => {
  assert.deepEqual(linesOf(letter(), 'ru'), { title: 'Фонд Norte', hint: 'Зовут на звонок' })
  assert.deepEqual(linesOf(letter({ state: 'know', who: 'Aguas del Sur', line: 'Счёт за воду, 38,20 €', term: '2027-01-03' }), 'ru'), { title: 'Счёт за воду, 38,20 €', hint: 'Aguas del Sur · 3 января' })
  assert.deepEqual(linesOf(letter({ state: 'know', line: null, who: null }), 'ru'), { title: 'hola@fondo.example', hint: 'hola@fondo.example' })
  assert.deepEqual(linesOf(letter({ state: 'know', term: 'завтра' }), 'ru').hint, 'Фонд Norte', 'a term that is no day is not shown')
})
test('one that was dealt with is the thin card of every feed: whose it is, what was done and its second', () => {
  const at = new Date(2026, 11, 26, 14, 12, 5).getTime() / 1000, words = { lang: 'ru', answered: 'Вы ответили {at}', marked: 'Вы отметили это {at}', href: '/ru/mail/letters/g1' }
  const a = doneCard(letter({ state: 'wait_them', did: 'answered', doneAt: at }), words)
  assert.equal(a.title, 'Фонд Norte: Зовут на звонок'); assert.equal(a.line, 'Вы ответили 26 дек, 14:12:05'); assert.equal(a.sign, '✉️'); assert.equal(a.href, '/ru/mail/letters/g1')
  assert.equal(doneCard(letter({ state: 'know', did: 'marked', doneAt: at }), words).line, 'Вы отметили это 26 дек, 14:12:05')
})
test('two by name and the others by number: nobody who waits is left unsaid', () => {
  const l = [letter(), letter({ who: 'Марта' }), letter({ who: 'Нотариус' })]
  assert.equal(namesOf(l, 'ru', 'и ещё {n}'), 'Фонд Norte, Марта и ещё 1'); assert.equal(namesOf(l.slice(0, 2), 'ru', 'и ещё {n}'), 'Фонд Norte и Марта'); assert.equal(namesOf(l.slice(0, 1), 'ru', 'и ещё {n}', 7), 'Фонд Norte и ещё 6'); assert.equal(namesOf([], 'ru', 'и ещё {n}'), '')
})
test('an hour for a letter of this day, a day for an older one', () => {
  const at = new Date(2026, 11, 18, 10, 5).getTime() / 1000
  assert.equal(hourOf(at, '2026-12-18', 'ru'), '10:05'); assert.equal(hourOf(at, '2026-12-26', 'ru'), '18 дек')
})

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureChatTables(sql); return sql }
const io = { day: '2026-12-26', person: '42', lang: 'ru', base: '/ru/mail', zone: 'Atlantic/Canary' }
const words = (m) => m.parts.find((p) => p.type === 'text').text, keys = (m) => m.parts.find((p) => p.type === 'data-buttons')?.data.rows.flat() ?? []

test('a question and its answer are kept in the talk of that day, with where it was taken from and the way to the letter; the next question carries the pairs before it', async () => {
  const sql = await fresh(), asked = []
  const ask = async (b) => { asked.push(b); return { ok: true, kind: 'found', answer: `Ответ ${asked.length}`, letters: [{ id: `g${asked.length}` }], source: 'Из письма фонда, сегодня в 11:48' } }
  for (const text of ['раз', 'два', 'три', 'четыре', 'пять']) await askMailTalk({ sql, ask, text, ...io })
  const { messages } = await loadChat(sql, chatOfMail(io.day), { limit: 50 })
  assert.equal(messages.length, 10); assert.equal(words(messages[1]), 'Ответ 1\n> Из письма фонда, сегодня в 11:48'); assert.deepEqual(keys(messages[1]), [{ label: 'Открыть письмо', href: '/ru/mail/letters/g1' }])
  assert.deepEqual(asked.map((b) => b.before.length), [0, 1, 2, 3, 3]); assert.deepEqual(asked[4].before.at(-1), { q: 'четыре', a: 'Ответ 4' }, 'the line «from where» is no part of what was said'); assert.equal(asked[0].day, io.day)
  assert.equal((await loadChat(sql, chatOfMail('2026-12-25'), { limit: 5 })).messages.length, 0, 'another day has a talk of its own')
})
test('a refusal is an answer too: their words never stay without one, and no box leads to the connection', async () => {
  const sql = await fresh()
  await askMailTalk({ sql, ask: async () => ({ ok: false, error: 'no_box' }), text: 'что в почте?', ...io }); await askMailTalk({ sql, ask: async () => ({ ok: false, error: 'something_new' }), text: 'ну?', ...io })
  const { messages } = await loadChat(sql, chatOfMail(io.day), { limit: 9 })
  assert.match(words(messages[1]), /ещё не подключена/); assert.deepEqual(keys(messages[1]).map((k) => k.href), ['/ru/mail/connect']); assert.match(words(messages[3]), /не отвечает/); assert.equal(keys(messages[3]).length, 0)
})
test('what this part cannot do is said, never pretended; many letters bring no key to one of them', () => {
  const o = saidOf({ ok: true, kind: 'order', order: { do: 'reply', id: 'g7', words: 'да' } }, io)
  assert.match(o.text, /пока не умею/); assert.equal(o.rows[0][0].href, '/ru/mail/letters/g7'); assert.equal(o.mail.kind, 'order')
  assert.deepEqual(saidOf({ ok: true, kind: 'found', answer: 'Двое.', letters: [{ id: 'g1' }, { id: 'g2' }], source: '' }, io), { text: 'Двое.', rows: [], mail: { kind: 'found', letters: ['g1', 'g2'] } })
  assert.deepEqual(pairsOf([{ role: 'assistant', parts: [] }, { role: 'user', parts: [{ type: 'text', text: 'а' }] }]), [], 'a question that waits is no pair')
})
