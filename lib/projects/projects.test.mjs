// Samples of the Mini App's tree below an item and its graph mirror (node step 912-2; npm run test:projects): a real SQLite in memory,
// the graph's doors faked — what is written, what is counted, what is mirrored, what a query returns. Exit code 1 on any miss.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { entryChecks } from '../cron/occurs.mjs'
import { addEvent, addFolder, addThread, BRIEF_MAX, briefOf, children, ensureTables, fileNumbers, filesUnder, getNode, listEvents, numbersOf, owed, pathOf, projectOf, setNext, setState, setStep, setSummary } from './threads.mjs'
import { cardOf, find, flush, keywords, markOf, parseMark, skeletonGraph, threadGraph, threadMark } from './mirror.mjs'
import { sqlOnFile } from './store.mjs'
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
  assert.deepEqual(r1, { threads: 3, events: 2, tree: true })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].space, 'projects')
  assert.deepEqual(await owed(sql), [])
  assert.deepEqual(await flush({ sql, learn, placeOf: place, skeleton: tree }), { threads: 0, events: 0, tree: false })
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
