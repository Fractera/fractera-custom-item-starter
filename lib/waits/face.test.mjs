// 1015, npm run test:waits — what waits for the person: the sentence and the number of the card, the rows of the feed (face.ts), and which questions of the engine are among them (open.mjs) over a real SQLite in memory.
// Every sample has its negative.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'
import { ensureChatTables, saveMessage } from '../chat/store.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables } from '../projects/threads.mjs'
import { openQuestions } from './open.mjs'

// the pure part is TypeScript: compiled here in memory, so the test reads the very files the screens read
const at = (f) => new URL(f, import.meta.url), url = (code) => `data:text/javascript,${encodeURIComponent(code)}`
const js = (f, swap = {}) => url(Object.entries(swap).reduce((s, [from, to]) => s.replace(from, to), ts.transpileModule(readFileSync(at(f), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText))
const { askOf, countOf, lineOf, rowsOf, sumOf } = await import(js('./face.ts', { '@/lib/mail/face': js('../mail/face.ts', { '@/lib/chat/small-card.mjs': at('../chat/small-card.mjs').href }), '@/lib/words': js('../words.ts') }))

const RU = {
  matter: 'Дело «{title}» ждёт решения', matters: { one: '{n} дело ждёт решения', few: '{n} дела ждут решения', many: '{n} дел ждут решения', other: '{n} дела ждут решения' },
  reply: { one: '{who} ждёт ответа на {what}', other: '{who} ждут ответа на {what}' }, post: ['письмо', 'письма'], act: { one: '{who} ждёт вас в почте', other: '{who} ждут вас в почте' },
  crowd: ['', '', 'двое', 'трое', 'четверо'], people: { one: '{n} человек', few: '{n} человека', many: '{n} человек', other: '{n} человека' }, more: 'и ещё {n}',
}
const matter = (more = {}) => ({ id: 'q1', matter: 'm1', title: 'Комод', text: 'Комод: что решил?', at: 100, href: '/ru/tg/projects/home/buy/m1?ask=q1', day: null, icon: 'house', tone: 'teal', cover: null, ...more })
const letter = (more = {}) => ({ id: 'g1', who: 'Фонд Norte', address: 'hola@fondo.example', line: 'Зовут на звонок', topic: 'work', state: 'wait_me', term: null, at: 50, ...more })
const marta = letter({ id: 'g2', who: 'Марта, хозяйка квартиры', line: 'Когда удобно мастеру', at: 40 }), say = (w, had) => lineOf(sumOf({ matters: [], letters: [], more: 0, ...w }, had), 'ru', RU), count = (w, had) => countOf(sumOf({ matters: [], letters: [], more: 0, ...w }, had))

test('the card says who waits, by name; nobody waits — there is nothing to say and nothing to count', () => {
  assert.equal(say({ letters: [letter(), marta] }), 'Фонд Norte и Марта ждут ответа на письма'); assert.equal(say({ letters: [marta] }), 'Марта ждёт ответа на письмо')
  assert.equal(say({ letters: [letter(), marta, letter({ id: 'g3', who: 'Илья' })] }), 'Фонд Norte, Марта и ещё 1 ждут ответа на письма'); assert.equal(say({}), ''); assert.equal(count({}), 0); assert.equal(countOf(null), 0)
  assert.equal(say({ letters: [letter({ who: null })] }), 'hola@fondo.example ждёт ответа на письмо', 'a sender with no name goes by the address, as it is written')
})
test('two letters of one person are one who waits and two rows; a letter that asks to do something is not called an answer', () => {
  const two = [marta, { ...marta, id: 'g9' }]
  assert.equal(say({ letters: two }), 'Марта ждёт ответа на письма'); assert.equal(count({ letters: two }), 2)
  assert.equal(say({ letters: [letter(), letter({ id: 'g4', who: 'Нотариус Ruiz', state: 'act' })] }), 'Фонд Norte и Нотариус Ruiz ждут вас в почте')
})
test('a matter comes first; beside it whoever wrote is a number, one of them keeps the name', () => {
  assert.equal(say({ matters: [matter()] }), 'Дело «Комод» ждёт решения'); assert.equal(say({ matters: [matter(), matter({ id: 'q2' })] }), '2 дела ждут решения')
  assert.equal(say({ matters: [matter()], letters: [letter(), marta] }), 'Дело «Комод» ждёт решения, двое ждут ответа на письма'); assert.equal(say({ matters: [matter()], letters: [marta] }), 'Дело «Комод» ждёт решения, Марта ждёт ответа на письмо')
  assert.equal(count({ matters: [matter()], letters: [letter(), marta], more: 3 }), 6); assert.equal(say({ matters: [matter()], letters: [letter()], more: 8 }), 'Дело «Комод» ждёт решения, 9 человек ждут ответа на письма')
  assert.equal(say({ matters: [matter({ title: 'Позвонить в страховую компанию про новый договор на машину' })] }), 'Дело «Позвонить в страховую компанию про…» ждёт решения', 'a long title ends between two words')
  assert.equal(say({ matters: [matter({ title: 'Позвонить в страховую' })], letters: [letter(), marta] }), '1 дело ждёт решения, двое ждут ответа на письма', 'two lines of a phone: a long name gives way to the letters')
})
test('a silent mail leaves what stood there; one that answered «nobody» takes it away', () => {
  const had = sumOf({ matters: [], letters: [letter(), marta], more: 0 })
  assert.equal(say({ letters: null }, had), 'Фонд Norte и Марта ждут ответа на письма'); assert.equal(count({ matters: [matter()], letters: null }, had), 3); assert.equal(count({ letters: [] }, had), 0); assert.equal(count({ letters: null }), 0)
})
test('a question says what is asked, without the name its row wears already; another name in it stays', () => {
  const of = { 'Получилось? «Комод»': 'Получилось?', '**Когда?** «Комод»': 'Когда?', 'Комод: что решил?': 'Что решил?', '**Куда едем: «Комод»?** Нажми на место: покажу его на карте.': 'Куда едем? Нажми на место: покажу его на карте.', '**Где будет «Комод»?**': 'Где будет?', '**Сколько это продлится?** «Комод», начало в 19:00': 'Сколько это продлится? Начало в 19:00', 'Получилось? «Заказать торт»': 'Получилось? «Заказать торт»', '«Комод»': '«Комод»', 'Всё сделано. Закрыть дело?': 'Всё сделано. Закрыть дело?' }
  for (const [text, said] of Object.entries(of)) assert.equal(askOf(text, 'Комод'), said, text)
})
test('the feed: a matter and a letter with a day to it are decided now, a letter that names no day can wait; the freshest first; each row leads to where it is decided', () => {
  const { now, later } = rowsOf({ matters: [matter({ at: 45 })], letters: [letter({ term: '2027-01-03' }), marta, letter({ id: 'g4', who: 'Нотариус Ruiz', line: 'Просит копию паспорта', state: 'act', at: 41 })], more: 0 }, 'ru', { letter: '{who} ждёт ответа', till: 'до {day}' })
  assert.deepEqual(now.map((r) => [r.title, r.hint, r.till, r.href]), [['Фонд Norte ждёт ответа', 'Зовут на звонок', 'до 3 января', '/ru/mail/letters/g1'], ['Комод', 'Что решил?', '', '/ru/tg/projects/home/buy/m1?ask=q1']])
  assert.deepEqual(later.map((r) => [r.title, r.hint, r.till]), [['Нотариус Ruiz', 'Просит копию паспорта', ''], ['Марта ждёт ответа', 'Когда удобно мастеру', '']])
  assert.deepEqual(rowsOf({ matters: [], letters: null, more: 0 }, 'ru', { letter: '', till: '' }), { now: [], later: [] })
  assert.deepEqual(rowsOf({ matters: [], letters: [letter({ draft: '2026-12-26' })], more: 0 }, 'ru', { letter: '{who} ждёт ответа', till: 'до {day}', draft: 'Ответ: {who}', ready: 'готов' }).later.map((r) => [r.title, r.hint, r.href]), [['Ответ: Фонд Norte', 'готов', '/ru/mail?side=chat&day=2026-12-26']], 'a reply that is ready stands in place of its letter')
})

const Database = createRequire(import.meta.url)('better-sqlite3'), ZONE = 'Atlantic/Canary', NOW = new Date('2026-12-26T10:00:00Z'), T = Math.floor(NOW / 1000)
async function world() {
  const sql = sqlOnFile(new Database(':memory:'))
  await ensureTables(sql); await ensureChatTables(sql)
  const born = async (title) => (await addThread(sql, { project: 'home/repairs', title, text: title, at: T - 9000 })).id
  const ask = async (id, m, more = {}) => { const q = { kind: 'done', text: `Получилось? «${id}»`, state: 'open', shown: T - 600, live: 0, ...more }; await sql('INSERT INTO tg_questions (id, matter, kind, text, state, show_at, shown, live, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [id, m, q.kind, q.text, q.state, q.shown, q.shown, q.live, T - 700]) }
  const chat = (day, id) => saveMessage(sql, `day-${day}`, { id, role: 'assistant', parts: [{ type: 'text', text: 'x' }], metadata: { at: T * 1000, via: 'node', author: 'node' } })
  return { sql, born, ask, chat, open: () => openQuestions(sql, { zone: ZONE, now: NOW }) }
}
test('a question that was shown and not answered waits; one nobody saw, an answered one, news, one about erasing, and those of finished and quiet matters do not', async () => {
  const w = await world(), ids = {}
  for (const t of ['waits', 'unseen', 'answered', 'news', 'erase', 'done', 'cancelled', 'quiet', 'later']) ids[t] = await w.born(t)
  await w.ask('waits', ids.waits); await w.ask('unseen', ids.unseen, { shown: 0 }); await w.ask('answered', ids.answered, { state: 'answered' }); await w.ask('news', ids.news, { state: 'news', kind: 'news' }); await w.ask('erase', ids.erase, { kind: 'erase' })
  for (const t of ['done', 'cancelled', 'quiet', 'later']) { await w.ask(t, ids[t], { shown: T - 60 }); await w.sql('UPDATE tg_nodes SET state = ?, next_entry = ? WHERE id = ?', [t === 'later' || t === 'quiet' ? 'waiting' : t, t === 'later' ? 'e1' : null, ids[t]]) }
  assert.deepEqual((await w.open()).map((q) => [q.id, q.title, q.project, q.at, q.day]), [['later', 'later', 'home/repairs', T - 60, null], ['waits', 'waits', 'home/repairs', T - 600, null]])
})
test('one matter is one row, its freshest question; a question of the planner\'s talk names the day whose chat it stands in: one left behind — today\'s, one ahead — its own', async () => {
  const w = await world(), a = await w.born('a'), b = await w.born('b'), c = await w.born('c')
  await w.ask('old', a, { shown: T - 900 }); await w.ask('new', a, { shown: T - 100 })
  await w.ask('behind', b, { live: 1, shown: T - 200 }); await w.chat('2026-12-24', 'ask-behind'); await w.ask('ahead', c, { live: 1, shown: T - 300 }); await w.chat('2026-12-26', 'ask-ahead'); await w.chat('2026-12-28', 'ask-ahead-2026-12-28')
  assert.deepEqual((await w.open()).map((q) => [q.id, q.day]), [['new', null], ['behind', '2026-12-26'], ['ahead', '2026-12-28']])
})
