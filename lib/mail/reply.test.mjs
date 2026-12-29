// 1015 part 3, npm run test:mail — a reply that waits for the person's «да»: the card, the yes for the very words, one letter for one yes, two orders at once. A real SQLite in memory and a made-up mail; every sample has its negative.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ensureChatTables, loadChat } from '../chat/store.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables } from '../projects/threads.mjs'
import { withDrafts } from '../waits/drafts.mjs'
import { besideLetter, planRow } from './beside.mjs'
import { drawDraft } from './draft-face.mjs'
import { doOrders, hourSaid, ordersOf } from './orders.mjs'
import { lookAfter, pressDraft, wordOfYes } from './reply.mjs'
import { askInBot, askMailTalk } from './talk.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const DAY = '2026-12-26', CARDS = { g1: { id: 'g1', who: 'Фонд Norte', address: 'hola@fondo.example', line: 'Зовут на звонок во вторник', at: 1798200000 }, g2: { id: 'g2', who: 'Марта, хозяйка квартиры', address: 'marta@casa.example', line: 'Спрашивает, когда удобно мастеру', at: 1798200000 } }
const NEAR = [{ line: 'Дело: Инвестиции', kind: 'matter', title: 'Инвестиции', href: '/ru/tg/projects/work/funds/m1' }, { line: 'План: вторник', kind: 'plan', title: 'Звонок, вторник', href: '/ru/tg/plan?day=2026-12-29' }]
/** @param {any} [say] what the mail answers: `ask`, `draft`, `job`, `look` */
async function world(say = {}) {
  const sql = sqlOnFile(new Database(':memory:')), sent = [], asked = [], reminded = []
  await ensureChatTables(sql)
  let t = Date.parse('2026-12-26T14:15:00Z')
  const call = async (method, path, body) => {
    const p = `${method} ${path.split('?')[0]}`
    asked.push({ p, path, body })
    if (p === 'GET /api/mail-threads') return { ok: true, list: new URLSearchParams(path.split('?')[1]).get('ids').split(',').map((id) => CARDS[id]).filter(Boolean) }
    if (p === 'GET /api/mailbox') return { ok: true, box: { address: 'anna.example@gmail.com' } }
    if (p === 'GET /api/mail-day') return { ok: true, waiting: say.left ?? [], more: { waiting: 0 } }
    if (p === 'POST /api/mail-ask') return typeof say.ask === 'function' ? say.ask(body) : say.ask
    if (p === 'POST /api/mail-draft') return say.draft?.(body) ?? { ok: true, card: CARDS[body.id], draft: { to: { name: CARDS[body.id].who, address: CARDS[body.id].address }, subject: 'Re: Llamada', language: 'es', text: `Buenas tardes, ${body.words}. Anna`, meaning: `Добрый день, ${body.words}`, lines: [1, 2] } }
    if (p === 'POST /api/jobs') { sent.push(body); return say.job?.(body, sent.length) ?? { ok: true, state: 'done', result: { sentAt: Math.floor(t / 1000) } } }
    if (p.startsWith('GET /api/jobs/')) return say.look?.(path) ?? { ok: false, error: 'silent' }
    throw new Error(p)
  }
  const io = { sql, call, chat: `mail-${DAY}`, day: DAY, lang: 'ru', base: '/ru/mail', zone: 'UTC', now: () => (t += 1000), beside: async () => NEAR, remind: async (_, l) => { reminded.push(l); return { at: l.when ?? 0, stood: false } }, will: async () => 0, dir: '/nowhere', env: {} }
  const talk = async () => (await loadChat(sql, io.chat, { limit: 50 })).messages
  return { sql, io, sent, asked, reminded, later: (ms) => { t += ms }, talk, last: async () => (await talk()).at(-1), say: (text) => askMailTalk({ ...io, text, person: '1' }), draw: (m) => drawDraft(m.metadata.draft, { lang: 'ru', zone: 'UTC', base: '/ru/mail' }) }
}
const reply = (ids, words, answer = '') => ({ ok: true, kind: 'order', answer, did: [], orders: [{ do: 'reply', ids, words, at: '' }] })

test('screen 11: the card says whose box, to whom, what it belongs to, the text and its meaning; nothing is sent before «да»', async () => {
  const w = await world({ ask: reply(['g1'], 'удобно после 16:00') })
  await w.say('Ответь фонду, что удобно после 16:00')
  const m = await w.last(), { form } = w.draw(m)
  assert.deepEqual([form.from, form.title, form.rows.map((r) => [r.label, r.value, r.href])], ['anna.example@gmail.com', 'Отправить этот ответ?', [['Кому', 'Фонд Norte', '/ru/mail/letters/g1'], ['Дело', 'Инвестиции', NEAR[0].href], ['План', 'Звонок, вторник', NEAR[1].href]]])
  assert.deepEqual([form.body, form.meaning, form.sub, form.keys.map((k) => k.press)], ['«Buenas tardes, удобно после 16:00. Anna»', 'Добрый день, удобно после 16:00', 'hola@fondo.example', ['send', 'change']])
  assert.equal(w.sent.length, 0)
  assert.deepEqual((await pressDraft(w.io, { id: m.id, press: 'send', hash: 'another' })), { ok: false, error: 'other_text' }, 'a yes for another text sends nothing')
  assert.equal(w.sent.length, 0)
  assert.equal((await pressDraft(w.io, { id: m.id, press: 'send', hash: m.metadata.draft.hash })).state, 'sent')
  assert.deepEqual(w.sent.map((s) => [s.tool, s.input.thread, s.input.to, s.input.text]), [['mail-reply', 'g1', [{ address: 'hola@fondo.example' }], 'Buenas tardes, удобно после 16:00. Anna']])
  const { small } = w.draw(await w.last())
  assert.equal(small.title, 'Ответ ушёл · Фонд Norte'); assert.match(small.line, /^Отправлено 26 дек, 14:15:\d\d$/)
  assert.deepEqual(await pressDraft(w.io, { id: m.id, press: 'send', hash: m.metadata.draft.hash }), { ok: false, error: 'over' }); assert.equal(w.sent.length, 1)
})
test('two presses at once are one letter', async () => {
  const w = await world({ ask: reply(['g1'], 'да') })
  await w.say('Ответь фонду'); const m = await w.last(), press = () => pressDraft(w.io, { id: m.id, press: 'send', hash: m.metadata.draft.hash })
  assert.deepEqual((await Promise.all([press(), press()])).filter((r) => r.ok).length, 1); assert.equal(w.sent.length, 1)
})
test('«да» in words sends, «да, но в пять» does not; «не надо» takes it away', async () => {
  assert.deepEqual(['да', 'Да!', 'отправь', 'Да, отправляй', 'ок', 'send it', 'да, но в пять', 'не надо', 'Не отправляй', 'нет', 'отмена', 'даша', 'нет, напиши в пять', '👍'].map(wordOfYes), ['yes', 'yes', 'yes', 'yes', 'yes', 'yes', null, 'no', 'no', 'no', 'no', null, null, null])
  const w = await world({ ask: reply(['g1'], 'удобно') })
  await w.say('Ответь фонду'); await w.say('да')
  assert.equal(w.sent.length, 1); assert.equal(w.asked.filter((a) => a.p === 'POST /api/mail-ask').length, 1, 'the mail is not asked what «да» means'); assert.equal((await w.last()).parts[0].text, 'Отправил ✅')
  const n = await world({ ask: reply(['g1'], 'удобно') })
  await n.say('Ответь фонду'); await n.say('не надо')
  const gone = (await n.talk()).find((m) => m.metadata.draft); assert.equal(n.sent.length, 0); assert.equal(n.draw(gone).small.title, 'Ответ не отправлен · Фонд Norte')
})
test('«Изменить»: the next words change that text, the old card is thin, only the new one can be sent', async () => {
  const w = await world({ ask: reply(['g1'], 'удобно') })
  await w.say('Ответь фонду'); const old = await w.last()
  await pressDraft(w.io, { id: old.id, press: 'change' }); assert.equal(w.draw(await w.last()).form.sub, 'Напишите внизу, что изменить')
  await w.say('добавь, что приду с Ильёй')
  const body = w.asked.filter((a) => a.p === 'POST /api/mail-draft').at(-1).body
  assert.deepEqual([body.was, body.words], [old.metadata.draft.text, 'добавь, что приду с Ильёй'])
  assert.deepEqual(await pressDraft(w.io, { id: old.id, press: 'send', hash: old.metadata.draft.hash }), { ok: false, error: 'over' })
  const drafts = (await w.talk()).filter((m) => m.metadata.draft); assert.deepEqual(drafts.map((m) => m.metadata.draft.state), ['changed', 'waits'])
})
test('the mail asks one more thing: the next words go together with the first ones', async () => {
  let n = 0
  const w = await world({ ask: reply(['g2'], 'отвечу'), draft: () => (n++ ? undefined : { ok: true, card: CARDS.g2, ask: 'В какой день удобно мастеру?', draft: null }) })
  await w.say('Ответь Марте'); const q = await w.last()
  assert.equal(q.parts[0].text, 'В какой день удобно мастеру?'); assert.deepEqual(w.draw(q), {}, 'it stands as plain words')
  await w.say('в среду'); assert.equal(w.asked.filter((a) => a.p === 'POST /api/mail-draft').at(-1).body.words, 'отвечу\nв среду')
})
test('screen 13: two wait — they choose; «Обоим» is two letters, one question at a time', async () => {
  const w = await world({ ask: reply(['g1', 'g2'], 'согласна', 'Согласия ждут двое.') })
  await w.say('Скажи, что я согласна'); const m = await w.last(), { form } = w.draw(m)
  assert.deepEqual([form.title, form.sub, form.keys.map((k) => [k.label, k.press])], ['Кому ответить?', 'Согласия ждут двое.', [['Фонд Norte: Зовут на звонок во вторник', 'to:g1'], ['Марта: Спрашивает, когда удобно мастеру', 'to:g2'], ['Обоим', 'to:all']]])
  assert.equal(w.asked.some((a) => a.p === 'POST /api/mail-draft'), false, 'nobody is guessed')
  await pressDraft(w.io, { id: m.id, press: 'to:all' })
  const one = await w.last(); assert.deepEqual([w.draw(one).form.rows[0].value, w.draw(one).form.sub], ['Фонд Norte', 'hola@fondo.example · Затем: Марта'])
  await pressDraft(w.io, { id: one.id, press: 'send', hash: one.metadata.draft.hash })
  const two = await w.last(); assert.deepEqual([w.draw(two).form.rows[0].value, w.sent.length], ['Марта', 1])
  await w.say('отправь'); assert.deepEqual(w.sent.map((s) => s.input.thread), ['g1', 'g2'])
  assert.deepEqual(await pressDraft(w.io, { id: m.id, press: 'to:g9' }), { ok: false, error: 'over' })
})
test('screen 14: a reminder at the hour they said and the rest closed, in one message', async () => {
  const ask = { ok: true, kind: 'order', answer: '', did: Array.from({ length: 16 }, (_, i) => ({ id: `k${i}`, state: 'know' })), orders: [{ do: 'remind', ids: ['g2'], words: 'в семь', at: '2026-12-26T19:00' }] }
  const w = await world({ ask, left: [CARDS.g2] }); await w.say('Марте отвечу сама, напомни в семь. Остальное не важно')
  assert.equal((await w.last()).parts[0].text, 'Напомню сегодня в 19:00. Остальные 16 писем закрыл, почта за сегодня разобрана ✅'); assert.equal(w.reminded[0].when, Date.parse('2026-12-26T19:00:00Z'))
  const o = await world({ ask, left: [CARDS.g2, CARDS.g1] }); await o.say('То же'); assert.equal((await o.last()).parts[0].text, 'Напомню сегодня в 19:00. Остальные 16 писем закрыл.', 'somebody still waits: the day is not sorted')
  assert.equal(hourSaid('2026-12-26T19:00', { zone: 'Atlantic/Canary', now: 0 }), Date.parse('2026-12-26T19:00:00Z')); assert.equal(hourSaid('2026-12-26T10:00', { zone: 'UTC', now: Date.parse('2026-12-26T14:00:00Z') }), null); assert.equal(hourSaid('', { zone: 'UTC', now: 0 }), null)
})
test('🔒 what may have gone is never sent again by itself: a silence is asked about, a refusal is a new round, «maybe» waits for their eyes', async () => {
  let job = { ok: false, error: 'silent' }
  const w = await world({ ask: reply(['g1'], 'да'), job: () => ({ ok: false, error: 'silent' }), look: () => job })
  await w.say('Ответь фонду'); const m = await w.last(); await pressDraft(w.io, { id: m.id, press: 'send', hash: m.metadata.draft.hash })
  assert.equal(w.draw(await w.last()).form.title, 'Отправляю ответ…'); assert.deepEqual(w.draw(await w.last()).form.keys, [])
  w.later(6000); assert.equal(await lookAfter(w.io), 1, 'still silent, still on its way')
  job = { ok: true, state: 'done', result: { sentAt: null, why: 'Связь прервалась, посмотрите «Отправленные»' } }; assert.equal(await lookAfter(w.io), 0)
  assert.equal(w.draw(await w.last()).form.note, 'Связь прервалась, посмотрите «Отправленные»'); assert.deepEqual(w.draw(await w.last()).form.keys.map((k) => k.press), ['went', 'notwent']); assert.equal(w.sent.length, 1)
  await pressDraft(w.io, { id: m.id, press: 'notwent' }); const d = (await w.last()).metadata.draft; assert.equal(d.state, 'waits')
  await pressDraft(w.io, { id: m.id, press: 'send', hash: d.hash }); assert.deepEqual(w.sent.map((s) => s.key), [`${m.id}-0`, `${m.id}-1`])
})
test('the password is gone: the draft is whole, says why, leads to the password, and the next «да» is a new round; a door that never took it — the same key', async () => {
  const w = await world({ ask: reply(['g1'], 'да'), job: (_, n) => (n === 1 ? { ok: true, state: 'failed', why: 'Google не принял пароль', needs: 'box' } : undefined) })
  await w.say('Ответь фонду'); const m = await w.last(); await pressDraft(w.io, { id: m.id, press: 'send', hash: m.metadata.draft.hash })
  const { form } = w.draw(await w.last()); assert.equal(form.note, 'Google не принял пароль.'); assert.equal(form.keys[0].href, '/ru/mail/connect'); assert.equal(form.keys.filter((k) => k.main).length, 1, 'one thing leads'); assert.equal(form.body, '«Buenas tardes, да. Anna»')
  await w.say('да'); assert.deepEqual(w.sent.map((s) => s.key), [`${m.id}-0`, `${m.id}-1`])
  const n = await world({ ask: reply(['g1'], 'да'), job: () => ({ ok: false, error: 'silent' }), look: () => ({ ok: false, error: 'no_job' }) })
  await n.say('Ответь фонду'); const a = await n.last(); await pressDraft(n.io, { id: a.id, press: 'send', hash: a.metadata.draft.hash }); n.later(6000); await lookAfter(n.io); await n.say('да')
  assert.deepEqual(n.sent.map((s) => s.key), [`${a.id}-0`, `${a.id}-0`])
})
test('a mail of an older version answers without `orders`: read as before; a refusal of a draft says why and leaves nothing to send', async () => {
  assert.equal(ordersOf({ ok: true, kind: 'order', order: { do: 'reply', id: 'g1' } }), null); assert.equal(ordersOf({ ok: true, orders: [] }), null)
  const w = await world({ ask: reply(['g1'], 'да'), draft: () => ({ ok: false, error: 'nobody_reads', why: 'на этот адрес никто не ответит' }) }); await w.say('Ответь'); const m = await w.last()
  assert.equal(m.parts[0].text, 'На этот адрес никто не ответит.'); assert.equal(m.metadata.draft, undefined)
})
test('the common chat: the reply is made in the mail of the day, the bot says it is ready and leads there; it waits among «Ждут вас» in place of its letter', async () => {
  const w = await world({ ask: reply(['g1'], 'удобно') }), said = await askInBot({ call: w.io.call, text: 'Ответь фонду, что удобно', lang: 'ru', base: '/ru/mail', zone: 'UTC', orders: (r, asked) => doOrders(w.io, r, asked) })
  assert.deepEqual([said.text, said.quote, said.buttons], ['Ответ готов: Фонд Norte. Отправлю после вашего «да».', 'Добрый день, удобно', [{ text: 'Посмотреть и отправить', href: '/ru/mail?side=chat' }]]); assert.equal(w.sent.length, 0)
  const waits = await withDrafts(w.sql, { letters: [CARDS.g1, CARDS.g2], more: 0 }); assert.deepEqual(waits.letters.map((l) => [l.id, l.draft]), [['g1', DAY], ['g2', undefined]])
  assert.deepEqual((await withDrafts(w.sql, { letters: [], more: 0 })).letters.map((l) => [l.id, l.who, l.draft]), [['g1', 'Фонд Norte', DAY]]); assert.equal((await withDrafts(w.sql, { letters: null, more: 0 })).letters, null)
  await w.say('да'); assert.equal((await withDrafts(w.sql, { letters: [], more: 0 })).letters.length, 0)
})
test('the common chat: a matter alone goes to the planner by its name, a reminder is set here once and is no order any more', async () => {
  const run = async (orders, more = {}) => { const w = await world({ ask: { ok: true, kind: 'order', answer: '', did: [], order: null, orders, ...more } }); return [await askInBot({ call: w.io.call, text: 'сделай', lang: 'ru', base: '/ru/mail', zone: 'UTC', orders: (r, asked) => doOrders(w.io, r, asked) }), w] }
  const [m, a] = await run([{ do: 'matter', ids: ['g1'], words: 'сделай дело', at: '' }]); assert.equal(m.order, 'matter'); assert.equal((await a.talk()).length, 0)
  const [r, b] = await run([{ do: 'remind', ids: ['g2'], words: 'в семь', at: '2026-12-26T19:00' }]); assert.deepEqual([r.order, r.text, b.reminded.length], [undefined, 'Напомню сегодня в 19:00.', 1])
})
test('the door refuses a sending with its `reason`: said to the person, nothing went, the next «да» is a new round', async () => {
  const w = await world({ ask: reply(['g1'], 'да'), job: (_, n) => (n === 1 ? { ok: false, error: 'not_in_thread', reason: 'этого адреса нет в переписке' } : undefined) }); await w.say('Ответь фонду'); await w.say('да')
  assert.equal(w.draw((await w.talk()).find((m) => m.metadata.draft)).form.note, 'Этого адреса нет в переписке.')
})
test('the row «План»: the day is never cut, a long name is', () => {
  assert.deepEqual([planRow('Звонок', 'вторник', 'вт'), planRow('Барбекю у Серёжи', 'суббота', 'сб'), planRow('Встреча с нотариусом Ruiz', 'понедельник', 'пн')], ['Звонок, вторник', 'Барбекю у Серёжи, сб', 'Встреча с нотари…, пн'])
})
test('what goes beside a letter: the open matters and the days ahead; a reminder of a letter and a closed matter do not', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'beside-')), sql = sqlOnFile(new Database(':memory:')); mkdirSync(join(dir, 'data'))
  await ensureTables(sql); const now = Date.now(), day = new Date(now + 2 * 86_400_000).toISOString().slice(0, 10), entry = (id, name, event) => ({ id, name, event, start: day, time: '16:00', tz: 'UTC', repeat: 'once', enabled: true })
  await addThread(sql, { project: 'work/funds', title: 'Инвестиции', text: 'x', at: Math.floor(now / 1000) }); const gone = await addThread(sql, { project: 'work/funds', title: 'Старое', text: 'x', at: Math.floor(now / 1000) }); await sql("UPDATE tg_nodes SET state = 'done' WHERE id = ?", [gone.id])
  writeFileSync(join(dir, 'data', 'cron.json'), JSON.stringify({ schedules: [entry('call', 'Звонок', 'node-notice'), entry('mail-g2', 'Марта: спрашивает', 'mail-reminder')] }))
  const near = await besideLetter(sql, { lang: 'ru', zone: 'UTC', now, dir }); rmSync(dir, { recursive: true, force: true })
  assert.deepEqual(near.map((n) => [n.kind, n.title.split(',')[0]]), [['matter', 'Инвестиции'], ['plan', 'Звонок']]); assert.equal(near[1].href, `/ru/tg/plan?day=${day}`)
})
