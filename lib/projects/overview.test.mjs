// Samples of the projects in one call (node step 993-13; the owner of the node, Telegram 3519; npm run test:projects): a real SQLite in
// memory, a fixture tree — every item's matters counted by state, the live ones newest first, the items with none only counted; and the
// negative controls — a folder is never a matter, a closed matter is never live, a matter of an item the catalog dropped is not lost.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import { addFolder, addThread, ensureTables, setNext, setState } from './threads.mjs'
import { CLOSED_STATES, LIVE_STATES, isClosed, overviewOf } from './overview.mjs'
import { sqlOnFile } from './store.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async () => { const sql = sqlOnFile(new Database(':memory:')); await ensureTables(sql); return sql }
const ITEMS = [
  { project: 'life/home', place: 'Жизнь › Дом › Квартира' },
  { project: 'life/car', place: 'Жизнь › Машина › Тойота' },
  { project: 'business/fintech', place: 'Бизнес › Финтех › Токены' },
  { project: 'social/instagram', place: 'Аудитория › Соцсети › Instagram' },
  { project: 'life/home', place: 'a second line of the same item is ignored' },
]

test('993-13: the whole tree in one call — each item\'s matters by state, the live ones newest first, the empty items only counted', async () => {
  const sql = await fresh()
  const drawer = await addThread(sql, { project: 'life/home', title: 'Сломался ящик комода', text: 'Купить новый' })
  const tap = await addThread(sql, { project: 'life/home', title: 'Течёт кран', text: 'Вызвать мастера' })
  const done = await addThread(sql, { project: 'life/home', title: 'Петли для шкафа', text: 'Куплены' })
  const reels = await addFolder(sql, { project: 'life/home', title: 'Ремонт ванной' })
  const tile = await addThread(sql, { project: 'life/home', parent: reels.id, title: 'Плитка', text: 'Выбрать плитку' })
  const policy = await addThread(sql, { project: 'life/car', title: 'Страховка', text: 'Продлить полис' })
  const deal = await addThread(sql, { project: 'business/fintech', title: 'STO по гаражу', text: 'Отменили' })
  await setState(sql, done.id, 'done', 'куплены')
  await setState(sql, policy.id, 'done', 'продлён')
  await setState(sql, deal.id, 'cancelled', 'передумали')
  await setState(sql, drawer.id, 'waiting', 'ждём ответ магазина')
  await setNext(sql, tap.id, { step: 'Мастер придёт в четверг' })
  for (const [id, at] of [[tile.id, 2_000_000_000], [drawer.id, 1_900_000_000], [tap.id, 1_800_000_000]]) await sql('UPDATE tg_nodes SET last_event = ? WHERE id = ?', [at, id])
  const o = await overviewOf(sql, ITEMS)
  assert.deepEqual(o.totals, { all: 6, open: 2, waiting: 1, done: 2, cancelled: 1 })
  assert.deepEqual(o.items.map((i) => [i.project, i.place, i.counts.all]), [['life/home', 'Жизнь › Дом › Квартира', 4], ['life/car', 'Жизнь › Машина › Тойота', 1], ['business/fintech', 'Бизнес › Финтех › Токены', 1]])
  assert.deepEqual(o.items[0].counts, { all: 4, open: 2, waiting: 1, done: 1, cancelled: 0 })
  assert.deepEqual(o.items[0].live.map((m) => [m.title, m.state]), [['Плитка', 'open'], ['Сломался ящик комода', 'waiting'], ['Течёт кран', 'open']], 'the newest first; a file inside a folder is a matter of its item')
  assert.equal(o.items[0].live.find((m) => m.id === tap.id).next, 'Мастер придёт в четверг')
  assert.deepEqual(o.items[1].live, [], 'an item whose matters are all closed has no live one')
  assert.equal(o.empty, 1, 'Instagram holds no matter — counted, not listed')
  assert.equal(o.listed, 4)
})

test('993-13 negative: a folder is never a matter, a closed matter is never live, a matter of a dropped item keeps its own line', async () => {
  const sql = await fresh()
  await addFolder(sql, { project: 'life/home', title: 'Пустая папка' })
  const lost = await addThread(sql, { project: 'life/garden', title: 'Полив', text: 'Купить шланг' })
  const closed = await addThread(sql, { project: 'life/home', title: 'Старое дело', text: 'x' })
  await setState(sql, closed.id, 'done', 'сделано')
  const o = await overviewOf(sql, ITEMS)
  assert.deepEqual(o.totals, { all: 2, open: 1, waiting: 0, done: 1, cancelled: 0 }, 'the folder is not counted')
  assert.deepEqual(o.items.map((i) => [i.project, i.place, i.live.map((m) => m.id)]), [['life/home', 'Жизнь › Дом › Квартира', []], ['life/garden', 'life/garden', [lost.id]]])
  assert.ok(LIVE_STATES.every((s) => !isClosed(s)) && CLOSED_STATES.every(isClosed) && !isClosed('anything else'))
  const none = await overviewOf(await fresh(), ITEMS)
  assert.deepEqual([none.totals.all, none.items.length, none.empty], [0, 0, 4], 'an element with no matter yet — the counts, no line')
})
