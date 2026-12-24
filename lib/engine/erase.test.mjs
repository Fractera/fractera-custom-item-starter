// A matter erased whole (core step 1011-12; Roma, 2026-12-24, Telegram 4370): only by words, only by their «да», not one row of it left anywhere, another matter untouched, the power off at every write.
//   node lib/engine/erase.test.mjs
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { readSchedule, saveSchedule } from '../cron/pen.mjs'
import { saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { ensureTables } from '../projects/threads.mjs'
import { write } from './desk-door.mjs'
import { ERASE_FOR, eraseHeard, eraseMatter, sureIn, sweep, wantsErase } from './erase.mjs'
import { finishOwed, OF_MATTER } from './hand.mjs'
import { said } from './loop.mjs'

const Database = createRequire(import.meta.url)('better-sqlite3'), dirs = [], NOW = new Date(2031, 5, 9, 9), at = Math.floor(NOW / 1000), MINE = 'mine00000001', OTHER = 'other0000001'
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
class PowerOff extends Error {}

/** Two matters alike, each with a row in every table that names a matter, its entries, its talk, its lines in the chat of a day. */
async function world() {
  const dir = mkdtempSync(join(tmpdir(), 'erase-test-')); dirs.push(dir); mkdirSync(join(dir, 'svc'), { recursive: true })
  writeFileSync(join(dir, 'svc', 'domain.json'), '{}')
  const db = new Database(':memory:'), plain = sqlOnFile(db), w = { dir, db, plain, off: 0, writes: 0 }
  w.sql = async (text, params) => { if (!/^\s*(select|with|pragma|create)\b/i.test(text) && ++w.writes === w.off) throw new PowerOff('the power is off'); return plain(text, params) }
  await ensureTables(plain); await ensureChatTables(plain)
  const put = (t, row) => plain(`INSERT INTO ${t} (${Object.keys(row).join(', ')}) VALUES (${Object.keys(row).map(() => '?').join(', ')})`, Object.values(row))
  for (const [m, title] of [[MINE, 'Кулинарный мастер-класс'], [OTHER, 'Презентация Фрактеры']]) {
    await put('tg_nodes', { id: m, project: 'self/learning', kind: 'file', title, state: 'open', created_at: at, updated_at: at, last_event: at })
    for (const t of w.tables = plain && db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'tg\\_%' ESCAPE '\\'").all().map((r) => r.name)) {
      const cols = db.prepare(`PRAGMA table_info(${t})`).all(), by = cols.find((c) => ['matter', 'thread', 'node', 'file'].includes(c.name))
      if (!by || t === 'tg_nodes') continue
      await put(t, Object.fromEntries(cols.filter((c) => c === by || (c.notnull && c.dflt_value === null) || c.pk || c.name === 'media').map((c) => [c.name, c === by ? m : c.type === 'INTEGER' || c.type === 'REAL' ? 1 : `${t}-${m}`])))
    }
    await plain("UPDATE tg_facts SET kind = 'said', state = 'done' WHERE matter = ?", [m]); await plain("UPDATE tg_questions SET kind = 'when', state = 'answered' WHERE matter = ?", [m]); await plain("UPDATE tg_events SET state = 'done' WHERE matter = ?", [m])
    await put('tg_artifact_media', { media: `picture-${m}`, artifact: `tg_artifacts-${m}` }); await put('tg_artifact_pages', { artifact: `tg_artifacts-${m}`, updated_at: at }); await put('tg_artifact_articles', { artifact: `tg_artifacts-${m}`, updated_at: at })
    await put('tg_facts', { id: `keep-${m.length}${title.length}`, kind: 'keep', at, state: 'done', deeds: JSON.stringify({ rows: [{ matter: m, title }] }) })
    await put('tg_facts', { id: `shown-${title.length}`, kind: 'shown', at, state: 'done', deeds: JSON.stringify({ sets: [{ table: 'questions', id: 'q', set: { about: { said: title } } }] }) })
    await put('tg_day_asks', { id: `ask-${title.length}`, kind: 'leave', key: m, day: 1, data: JSON.stringify({ file: m }), at })
    const line = (chat, id, more = {}, parts = [{ type: 'text', text: title }]) => saveMessage(plain, chat, { id, role: 'assistant', parts, metadata: { at: NOW.getTime(), via: 'node', author: 'node', ...more } })
    await line(m, `talk-${m}`); await line(m, `card-${m}`, { card: true, tg: { chat: 77, msg: m === MINE ? 501 : 502 } }); await line(m, `photo-${m}`, {}, [{ type: 'file', mediaType: 'image/png', url: `storage:file-${m}`, filename: 'a.png' }])
    await line('day-2031-06-09', `said-in-day-${m}`, { matter: m }); await line('day-2031-06-09', `took-tg_questions-${m}`)
    await put('tg_facts', { id: `new:words-of-${m}`, kind: 'new', matter: m, at, state: 'done' }); await saveMessage(plain, 'day-2031-06-09', { id: `words-of-${m}`, role: 'user', parts: [{ type: 'text', text: title }], metadata: { at: NOW.getTime(), via: 'miniapp', author: 'person:77' } })
  }
  saveSchedule(dir, { repeatsPaused: false, schedules: [MINE, OTHER].flatMap((m) => [1, 2].map((n) => ({ id: `entry-${n}-${m}`, event: 'node-notice', name: 'x', thread: m, start: '2031-06-14', time: '12:00', repeat: 'once', enabled: true }))) })
  /** Everything the element keeps, as text. */
  w.all = () => JSON.stringify([...db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%'").all().map(({ name }) => [name, db.prepare(`SELECT * FROM ${name}`).all()]), ['calendar', readSchedule(dir).schedules]])
  w.of = (m) => { const out = []; for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%'").all()) for (const r of db.prepare(`SELECT * FROM ${name}`).all()) if (JSON.stringify(r).includes(m)) out.push(`${name}: ${JSON.stringify(r).slice(0, 160)}`); for (const s of readSchedule(dir).schedules) if (JSON.stringify(s).includes(m)) out.push(`calendar: ${s.id}`); return out }
  w.debt = async () => (await plain("SELECT key, value FROM tg_mirror WHERE key LIKE 'erased:%'", [])).map((r) => JSON.parse(r.value))
  w.lines = async () => (await plain("SELECT text, author FROM chat_messages WHERE chat_id LIKE 'day-%' ORDER BY at, rowid", [])).map((m) => `${m.author.startsWith('person') ? 'я: ' : ''}${m.text}`)
  return w
}
const hear = (w, id, text, more = {}) => eraseHeard(w.sql, w.dir, { id, text, now: NOW, ...more })
const OUT = { media: async () => true, vectors: async () => true, graph: async () => true, card: async () => true, busy: async () => false }

test('which words order it, and which only look alike', () => {
  for (const t of ['сотри это дело', 'Удали дело полностью', 'стереть', 'Уничтожить!', 'пожалуйста, удали этот проект насовсем', 'Полностью стереть', 'delete this matter', 'erase it for good']) assert.deepEqual(wantsErase(t), { named: null }, t)
  for (const [t, named] of [['Сотри дело Кулинарный мастер-класс', 'Кулинарный мастер-класс'], ['удали дело про барбекю навсегда', 'барбекю'], ['Удалить полностью дело «Гараж».', 'Гараж'], ['delete the matter Garage', 'Garage']]) assert.deepEqual(wantsErase(t), { named }, t)
  for (const t of ['удали молоко из списка', 'сотри встречу в пятницу', 'удали всё, что было вчера вечером, и начни заново', 'дело сделано', 'Стоп', 'надо стереть бельё', 'купить стиральный порошок', '']) assert.equal(wantsErase(t), null, t)
  for (const t of ['да', 'Да.', 'да, стирай полностью'.replace('стирай', 'сотри'), 'да, удали', 'ага', 'yes, delete it']) assert.equal(sureIn(t), true, t)
  for (const t of ['нет', 'не надо', 'Оставь', 'no', 'передумал']) assert.equal(sureIn(t), false, t)
  for (const t of ['да, но перенеси на пятницу', 'давай в пятницу', 'данные пришли', 'завтра', 'нетто 5 кг']) assert.equal(sureIn(t), null, t)
})

test('every table that names a matter is in the hand\'s list', async () => {
  const w = await world(), named = w.tables.filter((t) => t !== 'tg_nodes' && w.db.prepare(`PRAGMA table_info(${t})`).all().some((c) => ['matter', 'thread', 'node', 'file'].includes(c.name)))
  assert.deepEqual([named.filter((t) => t !== 'tg_artifacts' && !OF_MATTER[t]), Object.keys(OF_MATTER).filter((t) => !named.includes(t))], [[], []])
})

test('🔒 it asks once, by words, with what goes; without their «да» nothing goes: another answer, a late one, a «да» to nobody', async () => {
  const w = await world(), before = w.all()
  assert.equal(await hear(w, 'a0', 'да'), null, '«да» to no question is anybody\'s')
  assert.equal(w.all(), before)
  const r = await hear(w, 'a1', 'Сотри дело про мастер-класс кулинарный')
  assert.deepEqual([r.erase, r.matter], ['asks', MINE])
  assert.match(r.text, /^\*\*Стереть дело «Кулинарный мастер-класс» насовсем\?\*\* Уйдёт и всё, что в нём: 1 событие, 2 записи календаря, 3 сообщения, 1 артефакт, 4 файла\. Вернуть будет нельзя\./)
  assert.deepEqual((await w.plain("SELECT buttons, entry FROM tg_questions WHERE kind = 'erase'", [])), [{ buttons: '[]', entry: null }], 'no button and no hour of the calendar')
  assert.equal(await hear(w, 'a2', 'перенеси на субботу'), null, 'other words go their own way')
  assert.equal(await hear(w, 'a3', 'да', { now: new Date(+NOW + (ERASE_FOR + 5) * 1000) }), null, 'a «да» after a quarter of an hour is of something else')
  assert.equal((await hear(w, 'a4', 'нет')).erase, 'kept')
  assert.equal(await hear(w, 'a5', 'да'), null, 'what was kept is asked again first')
  assert.equal((await w.plain('SELECT id FROM tg_nodes', [])).length, 2)
})

test('🔒 their «да»: not one row, entry, line or file\'s row of it; the other matter as it was; the debts are paid outside and then forgotten', async () => {
  const w = await world(), rows = () => w.of(OTHER).filter((x) => !x.includes('"kind":"keep"')), other = rows() // what followed from a fact of no matter is read by nobody once it is done
  await hear(w, 'a1', 'сотри это дело', { matter: MINE })
  const r = await hear(w, 'a2', 'Да, сотри', { matter: MINE })
  assert.deepEqual([r.erase, r.text], ['done', 'Готово, дело стёрто. От него ничего не осталось.'])
  assert.deepEqual(w.of(MINE).filter((x) => !x.startsWith('tg_mirror')), []); assert.deepEqual(w.of('мастер-класс'), [], 'its name stands nowhere either'); assert.deepEqual(rows(), other)
  const [d] = await w.debt(), gone = []
  assert.deepEqual([d.media.sort(), d.cards], [[`file-${MINE}`, `picture-${MINE}`, `tg_event_media-${MINE}`, `tg_node_covers-${MINE}`], [[77, 501]]])
  // a store that is silent keeps its part of the debt, and only its part
  assert.equal(await sweep(w.sql, w.dir, { ...OUT, media: async (id) => { if (id.startsWith('file')) throw new Error('away'); gone.push(id); return true }, graph: async () => { throw new Error('graph 404') } }, NOW), 1)
  assert.deepEqual([gone.length, (await w.debt())[0].media, (await w.debt())[0].cards, (await w.debt())[0].vectors, (await w.debt())[0].graph], [3, [`file-${MINE}`], [], true, undefined])
  assert.equal(await sweep(w.sql, w.dir, { ...OUT, media: async () => assert.fail('asked again too early') }, NOW), 1)
  assert.equal(await sweep(w.sql, w.dir, OUT, new Date(+NOW + 3_600_000)), 0)
  assert.deepEqual([w.of(MINE), rows()], [[], other])
})

test('a run that was at work writes a line after the erasing: nothing is paid until it is over, and the line goes too', async () => {
  const w = await world(); await eraseMatter(w.sql, w.dir, MINE, { id: 'x', now: NOW })
  await saveMessage(w.plain, MINE, { id: 'late-line', role: 'assistant', parts: [{ type: 'text', text: 'Сделал' }], metadata: { at: 1, via: 'node', author: 'agent' } })
  assert.equal(await sweep(w.sql, w.dir, { ...OUT, busy: async () => true }, NOW), 1); assert.equal((await w.debt())[0].media.length, 4)
  assert.equal(await sweep(w.sql, w.dir, OUT, NOW), 0); assert.deepEqual(w.of(MINE), [])
})

test('🔒 the power off at every write: the next turn of the minute ends it, always the same', async () => {
  const whole = await world(); await eraseMatter(whole.sql, whole.dir, MINE, { id: 'x', now: NOW }); const still = (w) => w.all().replace(/"(?:at|created_at)":\d+/g, '').replace(/"tries":1/g, '"tries":0').replace(/"why":"the power is off"/g, '"why":null'), end = still(whole), n = whole.writes
  assert.ok(n > 20)
  for (let k = 1; k <= n; k += 1) {
    const w = await world(); w.off = k
    await eraseMatter(w.sql, w.dir, MINE, { id: 'x', now: NOW }).catch((e) => { if (!(e instanceof PowerOff)) throw e })
    if (k === 1) { assert.ok(w.of(MINE).length > 20, 'stopped before the fact was kept: nothing happened'); continue }
    await finishOwed(w.sql, w.dir)
    assert.equal(still(w), end, `the power off at write ${k} of ${n}`)
  }
})

test('in the chat of a day: by its name while another matter is asked about, and the answer; no trace of the words that named it; two alike are asked about', async () => {
  const w = await world(), door = (text, i) => write({ sql: w.sql, dir: w.dir, env: { SERVICE_DATA_DIR: join(w.dir, 'svc') }, lang: 'ru', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, person: { who: '77', alone: true }, now: new Date(+NOW + i * 1000) }, { text })
  await w.plain("INSERT INTO tg_questions (id, matter, kind, text, state, show_at, shown, live, created_at) VALUES ('when0000001', ?, 'when', 'Когда?', 'open', 1, ?, 1, 1)", [OTHER, at])
  await saveMessage(w.plain, 'day-2031-06-09', { id: 'ask-when0000001', role: 'assistant', parts: [{ type: 'text', text: 'Когда?' }], metadata: { at: +NOW, via: 'node', author: 'node', matter: OTHER } })
  assert.equal((await door('сотри дело кулинарный мастер-класс', 1)).erase, 'asks')
  assert.equal((await door('да', 2)).erase, 'done')
  const lines = await w.lines()
  assert.deepEqual([lines.slice(-2), lines.filter((l) => /мастер-класс/i.test(l))], [['я: да', 'Готово, дело стёрто. От него ничего не осталось.'], []])
  assert.equal((await w.plain("SELECT state FROM tg_questions WHERE id = 'when0000001'", []))[0].state, 'open', 'the other question stands where it stood')
  await w.plain("INSERT INTO tg_nodes (id, project, kind, title, state, created_at, updated_at, last_event) VALUES ('second000001', 'a/b', 'file', 'Презентация Лагрикса', 'done', 1, 1, 1)", [])
  assert.match((await hear(w, 'b1', 'сотри дело презентация')).text, /^Таких дел несколько: «Презентация Фрактеры», «Презентация Лагрикса»\./)
  assert.match((await hear(w, 'b2', 'сотри дело про полёт на Луну')).text, /^Дела «полёт на Луну» я не нашёл/)
  assert.equal((await hear(w, 'b3', 'сотри дело Презентация Лагрикса')).matter, 'second000001', 'a closed one is erased too')
})

test('said to a matter itself (its chat, the bot): the words never reach a head', async () => {
  const w = await world(), r = await said(w.sql, w.dir, { id: 's1', matter: MINE, text: 'Уничтожить', now: NOW, live: true })
  assert.equal(r.erase, 'asks'); assert.equal((await said(w.sql, w.dir, { id: 's2', matter: MINE, text: 'да', now: NOW, live: true })).erase, 'done')
  assert.deepEqual(w.of(MINE).filter((x) => !x.startsWith('tg_mirror')), [])
})
