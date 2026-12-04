// Samples of the Mini App's threads and their graph mirror (node step 912-2; npm run test:projects): a real SQLite in memory, the
// graph's doors faked — what is written, what is mirrored, what a query returns. Exit code 1 on any miss (node:test).
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addEvent, addThread, ensureTables, getThread, listEvents, listThreads, owed, projectOf, setNext, setState, setSummary, tabsOf } from './threads.mjs'
import { cardOf, find, flush, keywords, markOf, parseMark, skeletonGraph, threadGraph, threadMark } from './mirror.mjs'
import { near, strongWords } from './words.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); await ensureTables(sql); return sql }
const place = (p) => `Social › ${p.split('/')[1]}`
const noSlash = (g) => [...g.chunks, ...g.entities, ...g.relationships].every((x) => !String(x.file_path).includes('/'))

test('a thread is born open under <group>/<item>, with its first event and its tags', async () => {
  const sql = await fresh()
  const r = await addThread(sql, { project: 'social/instagram', title: 'Токенизация: пост', text: 'Пост про токенизацию', facets: ['Reels', ' reels ', 'Лента'], parties: ['Юрист Иванов'] })
  const t = await getThread(sql, r.id)
  assert.equal(t.state, 'open')
  assert.deepEqual(t.facets, ['Reels', 'Лента'])
  const [e] = await listEvents(sql, r.id)
  assert.equal(e.kind, 'said')
  assert.deepEqual(e.parties, ['Юрист Иванов'])
  assert.equal(t.mirrored_at, null)
})

test('negative: a place that is not <group>/<item>, an unknown kind or state, a parent of another thread', async () => {
  const sql = await fresh()
  assert.equal(projectOf('social'), null)
  assert.equal(projectOf('social/instagram/reels'), null)
  await assert.rejects(addThread(sql, { project: '../core', title: 'x' }), /project/)
  const a = await addThread(sql, { project: 'life/home', title: 'Ящик комода', text: 'Сломался ящик' })
  const b = await addThread(sql, { project: 'life/home', title: 'Ванная', text: 'Плитка' })
  await assert.rejects(addEvent(sql, { thread: a.id, kind: 'guessed', text: 'x' }), /kind/)
  await assert.rejects(setState(sql, a.id, 'archived'), /state/)
  await assert.rejects(addEvent(sql, { thread: a.id, kind: 'found', text: 'x', parent: b.event }), /parent/)
})

test('a branch is an event with a parent; the newest event is on top; state, next and summary move the card', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'life/home', title: 'Ящик комода', text: 'Сломался ящик, где починить?', at: 1000 })
  const e1 = await addEvent(sql, { thread: a.id, kind: 'decided', text: 'Купить новый комод', at: 2000 })
  const e2 = await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Письмо магазину А о доставке на Тенерифе', parent: e1.id, parties: ['Магазин А'], at: 3000 })
  await setState(sql, a.id, 'waiting', 'Ждём ответа магазинов')
  await setNext(sql, a.id, { step: 'Спросить через два дня', entry: 'cron-42' })
  await setSummary(sql, a.id, 'Ремонт не одобрен, покупаем новый. Ждём цену доставки.')
  const events = await listEvents(sql, a.id)
  assert.equal(events[0].kind, 'decided')
  assert.equal(events.find((e) => e.id === e2.id).parent, e1.id)
  const t = await getThread(sql, a.id)
  assert.equal(t.state, 'waiting')
  assert.equal(t.next_step, 'Спросить через два дня')
  assert.equal(t.next_entry, 'cron-42')
  assert.ok(t.updated_at > 3000)
})

test('a thread keeps no date of its own — the calendar entry holds the time (Roma 3602)', async () => {
  const sql = await fresh()
  const cols = (await sql('PRAGMA table_info(tg_threads)', [])).map((c) => c.name)
  assert.ok(cols.includes('next_entry'))
  assert.ok(!cols.some((c) => /due|remind|when|next_at/.test(c)), cols.join(','))
})

test('the list of an item: freshest first, filtered by a tag; the tabs are the tags present', async () => {
  const sql = await fresh()
  await addThread(sql, { project: 'social/instagram', title: 'Утренние тренировки', facets: ['Reels'], at: 100 })
  await addThread(sql, { project: 'social/instagram', title: 'Отзывы клиентов', facets: ['Лента'], at: 200 })
  await addThread(sql, { project: 'social/youtube', title: 'Обзор камеры', at: 300 })
  const list = await listThreads(sql, { project: 'social/instagram' })
  assert.deepEqual(list.map((t) => t.title), ['Отзывы клиентов', 'Утренние тренировки'])
  assert.deepEqual(tabsOf(list), ['Лента', 'Reels'])
  assert.deepEqual((await listThreads(sql, { project: 'social/instagram', facet: 'reels' })).map((t) => t.title), ['Утренние тренировки'])
})

test('marks: `:` between parts; negative — a «/» or an empty part is refused, a spoiled mark parses to nothing', () => {
  assert.equal(markOf('social', 'instagram', 'abc123def456'), 'tg:social:instagram:abc123def456')
  assert.equal(threadMark('social/instagram', 'abc123def456'), 'tg:social:instagram:abc123def456')
  assert.throws(() => markOf('social/instagram', 'abc123def456'), /\//)
  assert.throws(() => threadMark('social/instagram', 'ab/cd'), /\//)
  assert.throws(() => threadMark('social', 'abc123def456'), /group/)
  assert.deepEqual(parseMark('tg:social:instagram:abc123def456'), { kind: 'thread', project: 'social/instagram', id: 'abc123def456' })
  assert.deepEqual(parseMark('tg:social:instagram'), { kind: 'item', project: 'social/instagram' })
  assert.equal(parseMark('tg:social/instagram:x'), null)
  assert.equal(parseMark('skill:a:b'), null)
})

test('a thread\'s graph: the card is the Thread entity, the anchor and the fresh events are chunks, every source is a chunk of the call', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'business/fintech', title: 'Токенизация доли: сделка', text: 'Хочу токенизировать долю квартиры', parties: ['Юрист Иванов'] })
  await addEvent(sql, { thread: a.id, kind: 'sent', text: 'Договор отправлен юристу', parties: ['Юрист Иванов', 'Платформа X'] })
  const [job] = await owed(sql)
  const g = threadGraph({ ...job, place: place(job.thread.project) })
  const thread = g.entities.find((e) => e.entity_type === 'thread')
  assert.equal(thread.entity_name, `Thread ${a.id}`)
  assert.equal(thread.description, cardOf(job.thread, { last: job.last, place: place(job.thread.project) }))
  assert.match(thread.description, /last: sent — Договор отправлен юристу/)
  assert.equal(g.chunks.length, 2)
  assert.ok(g.entities.some((e) => e.entity_name === 'Party Платформа X'))
  assert.ok(g.relationships.some((r) => r.src_id === 'Item business:fintech' && r.tgt_id === thread.entity_name))
  const sources = new Set(g.chunks.map((c) => c.source_id))
  assert.ok([...g.entities, ...g.relationships].every((x) => sources.has(x.source_id)))
  assert.ok(noSlash(g))
})

test('the mirror: one insert for everything owed; done — nothing owed; a new event — the card again, the anchor with the same text', async () => {
  const sql = await fresh()
  const calls = []
  const learn = async (graph) => { calls.push(graph); return { ok: true } }
  const tree = skeletonGraph([{ slug: 'audience', title: { en: 'Voice', ru: 'Голос' }, groups: [{ slug: 'social', title: { en: 'Social', ru: 'Соцсети' }, line: { en: 'Your networks.' } }] }],
    () => [{ slug: 'instagram', title: { en: 'Instagram' } }])
  assert.ok(noSlash(tree))
  const a = await addThread(sql, { project: 'social/instagram', title: 'Reels про тренировки', text: 'Серия коротких видео' })
  await addThread(sql, { project: 'social/instagram', title: 'Карусель отзывов', text: 'Отзывы клиентов в ленту' })
  const r1 = await flush({ sql, learn, placeOf: place, skeleton: tree })
  assert.deepEqual(r1, { threads: 2, events: 2, tree: true })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].space, 'projects')
  assert.deepEqual(await owed(sql), [])
  const r2 = await flush({ sql, learn, placeOf: place, skeleton: tree })
  assert.deepEqual(r2, { threads: 0, events: 0, tree: false })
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

test('find: threads ranked by how many pieces name them, read from the database; places are hints; nothing close — no thread', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'business/fintech', title: 'STO: сделка по доле', text: 'Токенизация доли' })
  const b = await addThread(sql, { project: 'social/instagram', title: 'Пост про токенизацию', text: 'Карусель' })
  const asked = []
  const ask = async (body) => {
    asked.push(body)
    // the graph's real shape: the mark in `file_path`, `origin` — whose space answered (✗ 912-2: reading `origin` found nothing)
    const at = (mark, extra = {}) => ({ file_path: mark, origin: 'node', ...extra })
    return { ok: true, found: true, chunks: [at(threadMark('business/fintech', a.id)), at(threadMark('social/instagram', b.id)), at(threadMark('business/fintech', a.id)), at('tg:social:instagram')],
      entities: [at(threadMark('social/instagram', b.id), { entity_type: 'thread' }), at(threadMark('life/home', 'zzzzzzzzzzzzzz'), { entity_type: 'thread' })] }
  }
  const r = await find({ sql, ask, text: 'напомни, на чём остановились со STO по квартире' })
  assert.deepEqual(r.candidates.map((c) => c.thread.id), [a.id, b.id])
  assert.deepEqual(r.places, ['social/instagram'])
  assert.equal(asked[0].threshold, 0.45)
  assert.equal(asked[0].space, 'projects')
  assert.ok(asked[0].ll_keywords.includes('sto'))
  assert.ok(!asked[0].ll_keywords.includes('напомни'))
  const only = await find({ sql, ask, text: 'STO', project: 'social/instagram' })
  assert.deepEqual(only.candidates.map((c) => c.thread.id), [b.id])
  const none = await find({ sql, ask: async () => ({ ok: true, found: false }), text: 'рецепт борща' })
  assert.deepEqual(none, { candidates: [], places: [], graph: 'ok' })
})

test('words: a bare abbreviation and a declined noun find their thread the meaning missed (912-2 on the live graph)', async () => {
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
