// Samples of the Mini App's tree below an item and its graph mirror (node step 912-2; npm run test:projects): a real SQLite in memory,
// the graph's doors faked — what is written, what is counted, what is mirrored, what a query returns. 912-4: the cards' vectors and the
// answer with buttons into the Mini App (the vector store and Telegram faked). Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { entryChecks } from '../cron/occurs.mjs'
import { addEvent, addFolder, addThread, BRIEF_MAX, briefOf, children, ensureTables, fileNumbers, filesUnder, getNode, listEvents, numbersOf, owed, pathOf, projectOf, setNext, setState, setStep, setSummary } from './threads.mjs'
import { CARDS, cardOf, cardTexts, find, flush, keywords, markOf, parseMark, skeletonGraph, threadGraph, threadMark, vectorId } from './mirror.mjs'
import { sqlOnFile } from './store.mjs'
import { keepReply, linkLang, messageWithButtons, sendWithButtons } from './telegram.mjs'
import { loadChat } from '../chat/store.mjs'
import { runModelOf } from '../chat/run-model.mjs'
import { near, strongWords } from './words.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); await ensureTables(sql); return sql }
const place = (p) => `Social › ${p.split('/')[1]}`
const noSlash = (g) => [...g.chunks, ...g.entities, ...g.relationships].every((x) => !String(x.file_path).includes('/'))

test('a tree of any depth below an item: folders inside folders, a file at the bottom, the path from the item down', async () => {
  const sql = await fresh()
  const account = await addFolder(sql, { project: 'social/instagram', title: '@roma.armstrong' })
  const reels = await addFolder(sql, { project: 'social/instagram', parent: account.id, title: 'Reels' })
  const chat = await addThread(sql, { project: 'social/instagram', parent: reels.id, title: 'Утренние тренировки', text: 'Серия коротких видео', parties: ['Анна'] })
  assert.deepEqual((await children(sql, { project: 'social/instagram' })).map((n) => n.title), ['@roma.armstrong'])
  assert.deepEqual((await children(sql, { project: 'social/instagram', parent: account.id })).map((n) => [n.kind, n.title]), [['folder', 'Reels']])
  assert.deepEqual((await pathOf(sql, chat.id)).map((p) => p.title), ['@roma.armstrong', 'Reels', 'Утренние тренировки'])
  const [e] = await listEvents(sql, chat.id)
  assert.equal(e.kind, 'said')
  assert.equal(e.status, 'done')
  assert.deepEqual(e.parties, ['Анна'])
  assert.equal((await getNode(sql, chat.id)).state, 'open')
})

test('negative: a place that is not <group>/<item>, a folder of another item, a file as a parent, an unknown kind, state or status', async () => {
  const sql = await fresh()
  assert.equal(projectOf('social'), null)
  assert.equal(projectOf('social/instagram/reels'), null)
  await assert.rejects(addThread(sql, { project: '../core', title: 'x' }), /project/)
  const yt = await addFolder(sql, { project: 'social/youtube', title: 'Канал' })
  await assert.rejects(addThread(sql, { project: 'social/instagram', parent: yt.id, title: 'x' }), /lives under social\/youtube/)
  const a = await addThread(sql, { project: 'life/home', title: 'Ящик комода', text: 'Сломался ящик' })
  await assert.rejects(addFolder(sql, { project: 'life/home', parent: a.id, title: 'x' }), /not a folder/)
  await assert.rejects(addEvent(sql, { thread: a.id, kind: 'guessed', text: 'x' }), /kind/)
  await assert.rejects(addEvent(sql, { thread: a.id, kind: 'found', text: 'x', status: 'maybe' }), /status/)
  await assert.rejects(setState(sql, a.id, 'archived'), /state/)
  await assert.rejects(addEvent(sql, { thread: yt.id, kind: 'found', text: 'x' }), /not a file/)
})

test('a fresh event lifts its folders in «Новые»; a branch is an event with a parent; state, next and summary move the card', async () => {
  const sql = await fresh()
  const old = await addFolder(sql, { project: 'life/home', title: 'Ванная', at: 100 })
  const box = await addFolder(sql, { project: 'life/home', title: 'Комод', at: 200 })
  const a = await addThread(sql, { project: 'life/home', parent: old.id, title: 'Плитка', text: 'Выбрать плитку', at: 300 })
  assert.deepEqual((await children(sql, { project: 'life/home' })).map((n) => n.title), ['Ванная', 'Комод'])
  const e1 = await addEvent(sql, { thread: a.id, kind: 'decided', text: 'Берём белую', at: 400 })
  await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Письмо мастеру', parent: e1.id, parties: ['Мастер Педро'], at: 500 })
  await setState(sql, a.id, 'waiting', 'Ждём мастера')
  await setNext(sql, a.id, { step: 'Позвонить мастеру', entry: 'cron-42' })
  await setSummary(sql, a.id, 'Плитка выбрана. Ждём мастера.')
  assert.equal((await getNode(sql, old.id)).last_event >= 500, true)
  const t = await getNode(sql, a.id)
  assert.equal(t.state, 'waiting')
  assert.equal(t.next_entry, 'cron-42')
  assert.ok(t.updated_at > 500)
  assert.equal((await getNode(sql, box.id)).last_event, 200)
})

test('a step moves planned → active → done with what came back and the result (Roma 3624)', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'social/instagram', title: 'Монтаж', text: 'Нужен монтаж' })
  const step = await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Монтаж серии у Анны', status: 'planned', task: 'Пять роликов по 30 секунд', entry: 'cron-7' })
  await setStep(sql, step.id, 'active', { got: 'Черновик первого ролика' })
  await setStep(sql, step.id, 'done', { result: 'Все пять готовы' })
  const e = (await listEvents(sql, a.id)).find((x) => x.id === step.id)
  assert.deepEqual([e.status, e.task, e.got, e.result, e.entry], ['done', 'Пять роликов по 30 секунд', 'Черновик первого ролика', 'Все пять готовы', 'cron-7'])
  await assert.rejects(setStep(sql, step.id, 'later'), /status/)
})

test('a node keeps no date of its own — the calendar entries hold the time (Roma 3602)', async () => {
  const sql = await fresh()
  for (const table of ['tg_nodes', 'tg_thread_events']) {
    const cols = (await sql(`PRAGMA table_info(${table})`, [])).map((c) => c.name)
    assert.ok(!cols.some((c) => /due|remind|when|next_at|fire/.test(c)), cols.join(','))
  }
})

test('the three numbers: records under a level, files with a task that is on, tasks firing today — by the calendar\'s own rule', async () => {
  const sql = await fresh()
  const now = new Date(2026, 11, 4, 12, 0)
  const plan = { repeatsPaused: false, schedules: [
    { id: 'today', time: '18:00', repeat: 'once', start: '2026-12-04', enabled: true },
    { id: 'friday', time: '10:00', repeat: 'once', start: '2026-12-05', enabled: true },
    { id: 'off', time: '09:00', repeat: 'daily', start: '2026-12-01', enabled: false },
  ] }
  const checks = entryChecks(plan, now)
  const f = await addFolder(sql, { project: 'social/instagram', title: 'Reels' })
  const a = await addThread(sql, { project: 'social/instagram', parent: f.id, title: 'A', text: 'a' })
  const b = await addThread(sql, { project: 'social/instagram', parent: f.id, title: 'B', text: 'b' })
  await addThread(sql, { project: 'social/instagram', title: 'C', text: 'c' })
  await setNext(sql, a.id, { step: 'x', entry: 'today' })
  await addEvent(sql, { thread: b.id, kind: 'sent', text: 'y', status: 'planned', entry: 'friday' })
  await setNext(sql, b.id, { step: 'z', entry: 'off' })
  assert.deepEqual(await numbersOf(sql, await filesUnder(sql, { folder: f.id }), checks), { records: 2, withTasks: 2, today: 1 })
  assert.deepEqual(await numbersOf(sql, await filesUnder(sql, { project: 'social/instagram' }), checks), { records: 3, withTasks: 2, today: 1 })
  assert.deepEqual(await numbersOf(sql, await filesUnder(sql, { projects: ['social/youtube'] }), checks), { records: 0, withTasks: 0, today: 0 })
  assert.deepEqual(fileNumbers(await getNode(sql, b.id), await listEvents(sql, b.id), checks), { records: 2, withTasks: 1, today: 0 })
})

test('marks: `:` between parts; negative — a «/» or an empty part is refused, a spoiled mark parses to nothing', () => {
  assert.equal(markOf('social', 'instagram', 'abc123def456'), 'tg:social:instagram:abc123def456')
  assert.equal(threadMark('social/instagram', 'abc123def456'), 'tg:social:instagram:abc123def456')
  assert.throws(() => markOf('social/instagram', 'abc123def456'), /\//)
  assert.throws(() => threadMark('social/instagram', 'ab/cd'), /\//)
  assert.throws(() => threadMark('social', 'abc123def456'), /group/)
  assert.deepEqual(parseMark('tg:social:instagram:abc123def456'), { kind: 'node', project: 'social/instagram', id: 'abc123def456' })
  assert.deepEqual(parseMark('tg:social:instagram'), { kind: 'item', project: 'social/instagram' })
  assert.equal(parseMark('tg:social/instagram:x'), null)
  assert.equal(parseMark('skill:a:b'), null)
})

test('a node\'s graph: a file — its card, its anchor and fresh events, held by its folder; a folder — contained by the item', async () => {
  const sql = await fresh()
  const acc = await addFolder(sql, { project: 'business/fintech', title: 'Сделки' })
  const a = await addThread(sql, { project: 'business/fintech', parent: acc.id, title: 'Токенизация доли: сделка', text: 'Хочу токенизировать долю квартиры', parties: ['Юрист Иванов'] })
  await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Договор отправлен юристу', parties: ['Юрист Иванов', 'Платформа X'] })
  const jobs = await owed(sql)
  const folderJob = jobs.find((j) => j.thread.kind === 'folder')
  const fileJob = jobs.find((j) => j.thread.kind === 'file')
  const fg = threadGraph({ ...folderJob, place: place(folderJob.thread.project) })
  assert.equal(fg.entities[0].entity_name, `Folder ${acc.id}`)
  assert.equal(fg.relationships[0].src_id, 'Item business:fintech')
  const g = threadGraph({ ...fileJob, place: place(fileJob.thread.project) })
  const thread = g.entities.find((e) => e.entity_type === 'thread')
  assert.equal(thread.entity_name, `Thread ${a.id}`)
  assert.match(thread.description, /Social › fintech › Сделки/)
  assert.match(thread.description, /last: sent — Договор отправлен юристу/)
  assert.equal(g.chunks.length, 2)
  assert.ok(g.relationships.some((r) => r.src_id === `Folder ${acc.id}` && r.tgt_id === thread.entity_name))
  assert.ok(g.entities.some((e) => e.entity_name === 'Party Платформа X'))
  const sources = new Set(g.chunks.map((c) => c.source_id))
  assert.ok([...g.entities, ...g.relationships].every((x) => sources.has(x.source_id)))
  assert.ok(noSlash(g) && noSlash(fg))
  assert.equal(cardOf(fileJob.thread, { last: fileJob.last, place: 'P' }).startsWith('Токенизация доли: сделка · P · open'), true)
})

test('the mirror: one insert for everything owed; then nothing; a new event — the card again, the anchor with the same text', async () => {
  const sql = await fresh()
  const calls = []
  const learn = async (graph) => { calls.push(graph); return { ok: true } }
  const tree = skeletonGraph([{ slug: 'audience', title: { en: 'Voice', ru: 'Голос' }, groups: [{ slug: 'social', title: { en: 'Social', ru: 'Соцсети' }, line: { en: 'Your networks.' } }] }],
    () => [{ slug: 'instagram', title: { en: 'Instagram' } }])
  assert.ok(noSlash(tree))
  const reels = await addFolder(sql, { project: 'social/instagram', title: 'Reels' })
  const a = await addThread(sql, { project: 'social/instagram', parent: reels.id, title: 'Reels про тренировки', text: 'Серия коротких видео' })
  await addThread(sql, { project: 'social/instagram', title: 'Карусель отзывов', text: 'Отзывы клиентов в ленту' })
  const r1 = await flush({ sql, learn, placeOf: place, skeleton: tree })
  assert.deepEqual(r1, { threads: 3, events: 2, tree: true, cards: 0 })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].space, 'projects')
  assert.deepEqual(await owed(sql), [])
  assert.deepEqual(await flush({ sql, learn, placeOf: place, skeleton: tree }), { threads: 0, events: 0, tree: false, cards: 0 })
  assert.equal(calls.length, 1)
  await addEvent(sql, { thread: a.id, kind: 'found', text: 'Нашли музыку без авторских прав' })
  await flush({ sql, learn, placeOf: place, skeleton: tree })
  assert.equal(calls.length, 2)
  const anchorThen = calls[0].chunks.find((c) => c.file_path.endsWith(a.id))
  const anchorNow = calls[1].chunks.find((c) => c.source_id === anchorThen.source_id)
  assert.equal(anchorNow.content, anchorThen.content)
  assert.equal(calls[1].chunks.length, 2)
})

test('negative: the graph refuses — nothing is marked, everything stays owed for the next flush', async () => {
  const sql = await fresh()
  await addThread(sql, { project: 'life/home', title: 'Ванная', text: 'Плитка и мастер' })
  await assert.rejects(flush({ sql, learn: async () => { throw new Error('graph 503') }, placeOf: place }), /503/)
  const [job] = await owed(sql)
  assert.equal(job.fresh.length, 1)
})

test('find: files ranked by how many pieces name them, read from the database; folders and items are places; nothing close — no file', async () => {
  const sql = await fresh()
  const deals = await addFolder(sql, { project: 'business/fintech', title: 'Сделки' })
  const a = await addThread(sql, { project: 'business/fintech', parent: deals.id, title: 'STO: сделка по доле', text: 'Токенизация доли' })
  const b = await addThread(sql, { project: 'social/instagram', title: 'Пост про токенизацию', text: 'Карусель' })
  const asked = []
  const at = (mark, extra = {}) => ({ file_path: mark, origin: 'node', ...extra })
  const ask = async (body) => {
    asked.push(body)
    // the graph's real shape: the mark in `file_path`, `origin` — whose space answered (✗ 912-2: reading `origin` found nothing)
    return { ok: true, found: true, chunks: [at(threadMark('business/fintech', a.id)), at(threadMark('social/instagram', b.id)), at(threadMark('business/fintech', a.id)), at('tg:social:instagram'), at(threadMark('business/fintech', deals.id))],
      entities: [at(threadMark('social/instagram', b.id), { entity_type: 'thread' }), at(threadMark('life/home', 'zzzzzzzzzzzzzz'), { entity_type: 'thread' })] }
  }
  const r = await find({ sql, ask, text: 'напомни, на чём остановились со STO по квартире' })
  assert.deepEqual(r.candidates.map((c) => c.thread.id), [a.id, b.id])
  assert.deepEqual(r.places, ['social/instagram', `business/fintech/${deals.id}`])
  assert.equal(asked[0].threshold, 0.45)
  assert.equal(asked[0].space, 'projects')
  assert.ok(asked[0].ll_keywords.includes('sto'))
  assert.ok(!asked[0].ll_keywords.includes('напомни'))
  const only = await find({ sql, ask, text: 'STO', project: 'social/instagram' })
  assert.deepEqual(only.candidates.map((c) => c.thread.id), [b.id])
  const none = await find({ sql, ask: async () => ({ ok: true, found: false }), text: 'рецепт борща' })
  assert.deepEqual(none, { candidates: [], places: [], graph: 'ok' })
})

test('words: a bare abbreviation and a declined noun find their file the meaning missed (912-2 on the live graph)', async () => {
  const sql = await fresh()
  const deal = await addThread(sql, { project: 'business/fintech', title: 'Токенизация доли', text: 'Хочу токенизировать долю квартиры' })
  await addEvent(sql, { thread: deal.id, kind: 'decided', text: 'Решили запускать STO через лицензированную платформу' })
  const drawer = await addThread(sql, { project: 'life/home', title: 'Сломался ящик комода', text: 'Сколько стоит доставка нового комода на Тенерифе?' })
  await addThread(sql, { project: 'life/travel', title: 'Отпуск на Лансароте: отель', text: 'Отель у океана в мае' })
  const silent = async () => ({ ok: true, found: false })
  assert.deepEqual((await find({ sql, ask: silent, text: 'STO' })).candidates.map((c) => c.thread.id), [deal.id])
  assert.deepEqual((await find({ sql, ask: silent, text: 'где мы с комодом, что с доставкой на остров?' })).candidates.map((c) => c.thread.id), [drawer.id])
  assert.ok(near('комодом', 'комода') && near('доставкой', 'доставка') && !near('кот', 'кота') && !near('машина', 'малина'))
  // negative: one ordinary word is not enough — «сколько стоит билет в кино» shares only «стоит»/«сколько» with the drawer
  assert.deepEqual((await find({ sql, ask: silent, text: 'сколько стоит билет в кино' })).candidates, [])
  assert.deepEqual(strongWords('Что ответил юрист Иванов про modelo 100 и STO?'), ['иванов', 'modelo', '100', 'sto'])
})

test('993-13: find puts the live files first — a closed one only fills what the live ones leave, with its state; one read for all', async () => {
  const sql = await fresh()
  const old = await addThread(sql, { project: 'life/home', title: 'Ящик комода: ручка', text: 'Мастер прикрутил ручку к ящику комода' })
  const now = await addThread(sql, { project: 'life/home', title: 'Ящик комода сломался', text: 'Купить новый ящик комода' })
  await setState(sql, old.id, 'done', 'починили')
  const silent = async () => ({ ok: true, found: false })
  const reads = []
  const counted = async (text, params) => { reads.push(text); return sql(text, params) }
  const r = await find({ sql: counted, ask: silent, text: 'ящик комода' })
  assert.deepEqual(r.candidates.map((c) => [c.thread.id, c.thread.state]), [[now.id, 'open'], [old.id, 'done']], 'the live one first, the closed one after it')
  assert.equal(reads.filter((t) => /FROM tg_nodes WHERE id/.test(t)).length, 1, 'every node found is read in one query')
  assert.deepEqual((await find({ sql, ask: silent, text: 'ящик комода', limit: 1 })).candidates.map((c) => c.thread.id), [now.id], 'one place — the live one takes it')
  await setState(sql, now.id, 'cancelled', 'передумали')
  assert.deepEqual((await find({ sql, ask: silent, text: 'ящик комода', limit: 1 })).candidates.length, 1, 'negative: nothing live — the closed ones are still found')
})

test('the graph does not answer — the words alone answer, and the result says why', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'life/pets', title: 'Ветеринар для кота', text: 'Прививки и чипирование кота' })
  const r = await find({ sql, ask: async () => { throw new Error('graph 503') }, text: 'прививки и чипирование' })
  assert.deepEqual(r.candidates.map((c) => c.thread.id), [a.id])
  assert.match(r.graph, /503/)
})

test('keywords: content words of the person, no function words, numbers kept', () => {
  assert.deepEqual(keywords('Привет! Хочу продолжить работать над токенизацией активов, напомни на чём остановились'), ['токенизацией', 'активов'])
  assert.deepEqual(keywords('modelo 100 по налогам'), ['modelo', '100', 'налогам'])
})

test('912-3: a chat\'s brief for its agent — the pressed step first, the open and the last steps, never more than 600', async () => {
  const sql = await fresh()
  const chat = await addThread(sql, { project: 'social/instagram', title: 'Утренние тренировки', text: 'Хочу серию Reels', at: 1000 })
  await setSummary(sql, chat.id, 'Серия из пяти роликов у океана, монтаж у Анны.')
  await setNext(sql, chat.id, { step: 'Проверить монтаж и выбрать обложку' })
  const work = await addEvent(sql, { thread: chat.id, kind: 'sent', text: 'Монтаж серии у Анны', status: 'active', task: 'Пять роликов по 30 секунд', got: 'Готов 1 ролик из 5', at: 2000 })
  await addEvent(sql, { thread: chat.id, kind: 'found', text: 'Найдена музыка без авторских прав', result: 'Выбран второй трек', at: 1500 })
  const node = await getNode(sql, chat.id)
  const events = await listEvents(sql, chat.id)
  const plain = briefOf({ node, events, place: 'Соцсети › Instagram' })
  assert.match(plain, /^«Утренние тренировки» in Соцсети › Instagram · open/)
  assert.match(plain, /gist: Серия из пяти роликов/)
  assert.match(plain, /next: Проверить монтаж/)
  assert.match(plain, /open: active «Монтаж серии у Анны»/)
  assert.match(plain, /last: found «Найдена музыка без авторских прав»; said «Хочу серию Reels»/)
  assert.ok(plain.endsWith(`all of it: npm run projects -- brief ${chat.id}`))
  assert.ok(!plain.includes('the step they pressed'), 'negative: no press on a step — no step named')
  const pressed = briefOf({ node, events, place: 'Соцсети › Instagram', focus: work.id })
  assert.match(pressed, /the step they pressed: sent, active — «Монтаж серии у Анны» \(task: Пять роликов по 30 секунд; got: Готов 1 ролик из 5\)/)
  assert.ok(!/open: active «Монтаж/.test(pressed), 'the pressed step is not repeated among the open ones')
  assert.ok(!briefOf({ node, events, place: 'x', focus: 'nosuchstep000' }).includes('the step they pressed'), 'negative: an unknown step id names nothing')
  const long = briefOf({ node: { ...node, summary: 'ж'.repeat(5000) }, events: Array.from({ length: 50 }, (_, i) => ({ ...events[0], id: `e${i}`, text: 'слово '.repeat(60) })), place: 'p' })
  assert.ok(long.length <= BRIEF_MAX && long.endsWith(`brief ${chat.id}`), `${long.length}`)
})

test('912-4: a card as vectors — the title with its place, then each part after the title; the contract the core\'s hook reads', async () => {
  const sql = await fresh()
  const deals = await addFolder(sql, { project: 'business/fintech', title: 'Сделки' })
  const a = await addThread(sql, { project: 'business/fintech', parent: deals.id, title: 'Токенизация доли:  сделка', text: 'Хочу токенизировать\n10 % квартиры' })
  const only = cardTexts(await getNode(sql, a.id), { anchor: (await listEvents(sql, a.id))[0], last: (await listEvents(sql, a.id))[0], place: 'Бизнес › Финтех › Сделки' })
  assert.deepEqual(only, [[0, 'Токенизация доли: сделка\n(Бизнес › Финтех › Сделки)'], [1, 'Токенизация доли: сделка\nХочу токенизировать 10 % квартиры']])
  await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Договор отправлен юристу' })
  await setSummary(sql, a.id, 'Доля 10 %, юрист проверяет договор.')
  await setNext(sql, a.id, { step: 'Позвонить юристу в пятницу' })
  const events = await listEvents(sql, a.id)
  const all = cardTexts(await getNode(sql, a.id), { anchor: events.at(-1), last: events[0], place: 'P' })
  assert.deepEqual(all.map(([slot]) => slot), [0, 1, 2, 3, 4])
  assert.ok(all.every(([, t]) => t.split('\n')[0] === 'Токенизация доли: сделка'), 'every text\'s first line is the title')
  assert.equal(all[2][1], 'Токенизация доли: сделка\nДоговор отправлен юристу')
  assert.equal(vectorId(a.id, 3), `t-${a.id}-3`)
})

test('912-4: the flush puts every owed file\'s card into its own collection before the graph; a cleared gist is dropped', async () => {
  const sql = await fresh()
  const puts = []
  const drops = []
  const order = []
  const vectors = { put: async (r) => { puts.push(r); order.push('vector') }, drop: async (id) => { drops.push(id) } }
  const learn = async () => { order.push('graph') }
  const reels = await addFolder(sql, { project: 'social/instagram', title: 'Reels' })
  const a = await addThread(sql, { project: 'social/instagram', parent: reels.id, title: 'Утренние тренировки', text: 'Серия коротких видео' })
  await setSummary(sql, a.id, 'Пять роликов у океана')
  const r = await flush({ sql, learn, vectors, placeOf: place })
  assert.deepEqual(r, { threads: 2, events: 1, tree: false, cards: 1 })
  assert.deepEqual(order, ['vector', 'vector', 'vector', 'graph'], 'cheap first: the vectors, then one graph insert')
  assert.deepEqual(puts.map((p) => p.id), [vectorId(a.id, 0), vectorId(a.id, 1), vectorId(a.id, 3)])
  assert.ok(puts.every((p) => p.collection === CARDS && p.refTable === 'tg_nodes' && p.refId === a.id))
  assert.equal(puts[0].text, 'Утренние тренировки\n(Social › instagram › Reels)', 'the place carries the folders above the file')
  assert.ok(!puts.some((p) => p.refId === reels.id), 'a folder has no card to search')
  assert.deepEqual(drops, [vectorId(a.id, 4)], 'no next step — its slot is dropped')
  puts.length = 0; drops.length = 0
  await setSummary(sql, a.id, '')
  await flush({ sql, learn, vectors, placeOf: place })
  assert.deepEqual(puts.map((p) => p.id), [vectorId(a.id, 0), vectorId(a.id, 1)])
  assert.deepEqual(drops, [vectorId(a.id, 3), vectorId(a.id, 4)], 'a gist cleared — its vector goes')
})

test('912-4 negative: the vector store refuses — no graph insert, nothing marked, the card stays owed; no data layer — no vectors at all', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'life/home', title: 'Ванная', text: 'Плитка и мастер' })
  let graphCalls = 0
  const learn = async () => { graphCalls++ }
  await assert.rejects(flush({ sql, learn, vectors: { put: async () => { throw new Error('vectors 503') }, drop: async () => {} }, placeOf: place }), /503/)
  assert.equal(graphCalls, 0)
  assert.deepEqual((await owed(sql)).map((j) => j.thread.id), [a.id])
  const r = await flush({ sql, learn, vectors: null, placeOf: place })
  assert.deepEqual(r, { threads: 1, events: 1, tree: false, cards: 0 })
  assert.equal(graphCalls, 1)
})

test('T-B4d: the links speak the person\'s language when the element speaks it; else the first it speaks', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const dir = mkdtempSync(join(tmpdir(), 'lang-'))
  const env = { SERVICE_DATA_DIR: dir, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'en,ru,es' }
  assert.equal(linkLang(env), 'en', 'negative: no person.json yet — the first language, as before')
  mkdirSync(join(dir, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'channel', 'telegram', 'person.json'), JSON.stringify({ lang: 'ru', source: 'agent' }))
  assert.equal(linkLang(env), 'ru', 'the person is Russian and the element speaks Russian')
  assert.equal(linkLang(env, 'es'), 'es', '--lang wins')
  assert.equal(linkLang({ ...env, NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'en,es' }), 'en', 'negative: an element that does not speak it — its first')
  writeFileSync(join(dir, 'channel', 'telegram', 'person.json'), JSON.stringify({ lang: 'ru-RU' }))
  assert.equal(linkLang(env), 'ru', 'a regional tag counts by its language')
})

// core step 993-5-7 (Roma 3357, 3362): the secretary answers as talk — a bold «who speaks» line, the words escaped, one button, nothing deleted
test('993-5-7: a voiced message — «📋 Секретарь · <matter>» bold, the answer escaped below; without a voice the old plain message', () => {
  const site = 'https://shop.example.com'
  const into = [{ label: '💬 В дело', href: '/ru/tg/projects/home/living/mxpdvinxf903a71f' }]
  const v = messageWithButtons({ chat: '42', text: 'Если стенка цела — чини сам. <шурупы 3,5×16> & клей', site, buttons: into, voice: '📋 Секретарь · Ремонт выдвижного ящика' })
  assert.equal(v.parse_mode, 'HTML')
  assert.equal(v.text, '<b>📋 Секретарь · Ремонт выдвижного ящика</b>\nЕсли стенка цела — чини сам. &lt;шурупы 3,5×16&gt; &amp; клей')
  assert.deepEqual(v.reply_markup.inline_keyboard, [[{ text: '💬 В дело', web_app: { url: `${site}/ru/tg/projects/home/living/mxpdvinxf903a71f` } }]])
  const plain = messageWithButtons({ chat: '42', text: 'a <b>', site, buttons: into })
  assert.equal(plain.text, 'a <b>', 'negative: no voice — the words go as they are, no HTML')
  assert.equal(plain.parse_mode, undefined)
  assert.ok(messageWithButtons({ chat: '42', text: 'я'.repeat(5000), site, buttons: into, voice: 'x' }).text.length <= 4096, 'a long answer still fits one message')
  // core step 993-6 (Roma 3399): two rows — the card's buttons side by side, the two other models under them
  const rows = messageWithButtons({ chat: '42', text: 'ok', site, max: 4, buttons: [{ label: '💬 В Проекты', href: '/a' }, { label: '📄 В артефакты', href: '/b' }, { label: '⬆️ Sonnet', href: '/a?up=sonnet-medium', row: 2 }, { label: '⬆️ Opus', href: '/a?up=opus-high', row: 2 }] })
  assert.deepEqual(rows.reply_markup.inline_keyboard.map((r) => r.map((b) => b.text)), [['💬 В Проекты', '📄 В артефакты'], ['⬆️ Sonnet', '⬆️ Opus']])
})

test('993-5-7: the reply command — the executor (role matter) sends the voiced message, never a card, and deletes nothing', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../scripts/projects.mjs', import.meta.url), 'utf8')
  // 993-9: the face's answer with a place question takes this branch too — the secretary is still the one with the voice line
  const i = src.indexOf("if (!other && files.length === 1 && (secretary || one('place-ask') || day.lines.length || day.asks.length)) {")
  assert.ok(i > 0)
  assert.match(src, /const secretary = roleOf\(env\) === 'matter'/)
  const branch = src.slice(i, src.indexOf('process.exit(0)', i))
  assert.match(branch, /const voice = secretary \?/)
  assert.match(branch, /feedButtons\(\{ lang: LANG, chatHref: buttons\[0\]\.href, artifacts: await listArtifacts\(sql, files\[0\]\), model: run\.model \?\? null \}\)/)
  assert.match(branch, /sendWithButtons\(env, \{ chat, text: said, buttons: into, voice, max: 4 \}\)/)
  assert.match(branch, /const kind = one\('place-ask'\) \|\| note\?\.place \|\| waits/, '993-9: the place question — 993-10: the router\'s note asks it too; 993-15: in its own message (answer-keys.test.mjs); 1006-1: and a next step\'s place nobody has shown yet')
  assert.match(branch, /const note = secretary \? takeNote\(env\.SERVICE_DATA_DIR, files\[0\]\) : null/, '993-10: the note is taken once, by the secretary\'s answer')
  assert.match(branch, /const timed = note\?\.time && node \? await heardTime\(node, note\.time, note\.place\) : null/, '993-10 item 11: the time heard in the matter\'s own chat is set before the words go; 1006-1: with the place heard beside it')
  assert.ok(branch.indexOf('await daySaid()') > branch.indexOf('await heardTime('), '1009: what the day says of that hour goes with this answer, never with the next one')
  assert.match(branch, /shapeAnswer\(\{ lang: LANG, text: under\(text\), buttons: into, note, asked: ask, told: timed\?\.line \?\? null \}\)/, '993-10: code shapes the answer; 1009: with what the day says under it')
  assert.doesNotMatch(branch, /leaveOneCard|sendCard/, 'negative: no card, no deletion')
  assert.ok(i < src.indexOf('const card = await matterCard(files[0]'), 'it stands before the card')
})

test('912-4: the answer with buttons — one web_app button a row into the Mini App; a chat the bot never admitted gets nothing', async () => {
  const body = messageWithButtons({ chat: '42', text: 'Вы про сделку или про пост?', site: 'https://shop.example.com',
    buttons: [{ label: '💬 Токенизация доли: сделка', href: '/ru/tg/projects/business/fintech/abc123def4567' }, { label: '💬 Пост', href: '/ru/tg/projects/social/instagram/def456abc7890' }, { label: 'x', href: '/a' }, { label: 'y', href: '/b' }] })
  assert.equal(body.chat_id, '42')
  assert.equal(body.reply_markup.inline_keyboard.length, 3, 'at most three')
  // 914: the reminders of one minute — one message with a button per file, at most eight
  const ten = Array.from({ length: 10 }, (_, i) => ({ label: `💬 Дело ${i + 1}`, href: `/ru/tg/projects/home/renovation/f${i}` }))
  const minute = messageWithButtons({ chat: '42', text: '⏰ Пора вспомнить о делах:', site: 'https://shop.example.com', buttons: ten, max: 8 })
  assert.equal(minute.reply_markup.inline_keyboard.length, 8)
  assert.deepEqual(minute.reply_markup.inline_keyboard.map((row) => row.length), Array(8).fill(1), 'one button a row')
  assert.deepEqual(body.reply_markup.inline_keyboard[0], [{ text: '💬 Токенизация доли: сделка', web_app: { url: 'https://shop.example.com/ru/tg/projects/business/fintech/abc123def4567' } }])
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const dir = join(mkdtempSync(join(tmpdir(), 'tg-')), 'shop')
  mkdirSync(join(dir, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(dir, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:abc\n')
  writeFileSync(join(dir, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  writeFileSync(join(dir, 'domain.json'), JSON.stringify({ url: 'https://shop.example.com' }))
  const calls = []
  const fake = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { json: async () => ({ ok: true, result: { message_id: 7 } }) } }
  const env = { SERVICE_DATA_DIR: dir }
  const one = [{ label: '💬 Сделка', href: '/ru/tg/projects/business/fintech/abc123def4567' }]
  const stranger = await sendWithButtons(env, { chat: '99', text: 'hi', buttons: one }, fake)
  assert.equal(stranger.ok, false)
  assert.match(stranger.detail, /not one this bot admitted/)
  assert.equal(calls.length, 0, 'negative: nothing reaches Telegram for a chat the bot never admitted')
  assert.equal((await sendWithButtons(env, { chat: '42', text: '  ', buttons: one }, fake)).ok, false, 'never a bare button')
  const sent = await sendWithButtons(env, { chat: '42', text: 'Продолжаю сделку', buttons: one }, fake)
  assert.deepEqual(sent, { ok: true, messageId: 7, detail: 'message 7' })
  // 968-A4: the answer is kept in the chat of the one file it opens, once per Telegram message; two files → general
  const talk = await fresh()
  assert.deepEqual(await keepReply(talk, { files: ['abc123def4567'], chat: '42', messageId: 7, text: 'Продолжаю сделку' }), { chat: 'abc123def4567', stored: true })
  assert.deepEqual(await keepReply(talk, { files: ['abc123def4567'], chat: '42', messageId: 7, text: 'Продолжаю сделку' }), { chat: 'abc123def4567', stored: false }, 'one Telegram message is kept once')
  assert.equal((await keepReply(talk, { files: ['abc123def4567', 'fff000aaa1112'], chat: '42', messageId: 8, text: 'Оба' })).chat, 'general')
  const kept = (await loadChat(talk, 'abc123def4567')).messages
  assert.deepEqual(kept.map((m) => [m.role, m.parts[0].text, m.metadata.author, m.metadata.via, m.metadata.tg?.msg]), [['assistant', 'Продолжаю сделку', 'agent', 'telegram', 7]])
  assert.match((await keepReply(talk, { files: ['no such/id'], chat: '42', messageId: 9, text: 'x' })).error, /chat id/, 'negative: a chat the store refuses keeps nothing and says why')
  assert.equal((await loadChat(talk, 'general')).messages.length, 1, 'only the two-file answer is in general')
  // 971-1: the answer keeps the model and effort of the session that wrote it; an unknown one is never kept
  const runs = await fresh()
  await keepReply(runs, { files: ['abc123def4567'], chat: '42', messageId: 21, text: 'С моделью', run: runModelOf({ FRACTERA_RUN_MODEL: 'Sonnet', FRACTERA_RUN_EFFORT: 'medium' }) })
  await keepReply(runs, { files: ['abc123def4567'], chat: '42', messageId: 22, text: 'Без модели', run: runModelOf({ FRACTERA_RUN_MODEL: 'gpt-4', FRACTERA_RUN_EFFORT: 'turbo' }) })
  const ran = (await loadChat(runs, 'abc123def4567')).messages
  assert.deepEqual([ran[0].metadata.model, ran[0].metadata.effort], ['sonnet', 'medium'])
  assert.equal('model' in ran[1].metadata || 'effort' in ran[1].metadata, false, 'negative: an unknown model or effort is never kept')
  assert.equal(calls[0].url, 'https://api.telegram.org/bot123:abc/sendMessage')
  assert.equal(calls[0].body.reply_markup.inline_keyboard[0][0].web_app.url, 'https://shop.example.com/ru/tg/projects/business/fintech/abc123def4567')
  const sub = { SERVICE_DATA_DIR: join(dir, '..', 'nodomain'), NODE_DOMAIN_FILE: join(dir, 'node-domain.json') }
  writeFileSync(sub.NODE_DOMAIN_FILE, JSON.stringify({ zone: 'node.example.com' }))
  mkdirSync(join(sub.SERVICE_DATA_DIR, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(sub.SERVICE_DATA_DIR, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=1:x\n')
  writeFileSync(join(sub.SERVICE_DATA_DIR, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  await sendWithButtons(sub, { chat: '42', text: 'ok', buttons: one }, fake)
  assert.equal(calls.at(-1).body.reply_markup.inline_keyboard[0][0].web_app.url, 'https://nodomain.node.example.com/ru/tg/projects/business/fintech/abc123def4567', 'no own domain — the subdomain in the node\'s zone')
})
