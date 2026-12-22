// The listeners' note (core step 993-10; npm run test:chat): what the router read beside a matter's words waits for the matter's one
// answer, and code shapes that answer — never the executor. Item 11: the same in the matter's own chat, end to end — the node's `note`, the
// executor's one `reply`, a real SQLite file and a real calendar, Telegram stubbed in the child. No network, no model.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { ymd } from '../cron/occurs.mjs'
import { plainOf } from '../projects/args.mjs'
import { armCheck } from '../projects/birth.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables, getNode, listEvents } from '../projects/threads.mjs'
import { attrsOfArgs, cleanAttrs, keepNote, NOTE_MAX_AGE_MS, noteOfArgs, remindLine, shapeAnswer, takeNote, timeOfArgs } from './attrs.mjs'

const CHAT = 'mxpdvinxf903a71f'
const word = (o) => `--attrs=${JSON.stringify(o)}`

test('the router\'s one word is read; anything malformed is nothing', () => {
  assert.deepEqual(attrsOfArgs(['m1', 'Купил шуруповёрт', '--kind', 'talk', word({ place: '  строительный   магазин ', timed: false })]), { place: 'строительный магазин', timed: false })
  assert.deepEqual(attrsOfArgs([word({ displeased: true })]), { displeased: true })
  assert.equal(attrsOfArgs(['--attrs={not json']), null, 'negative: broken JSON is no note')
  assert.equal(attrsOfArgs([word({ place: '', displeased: false })]), null, 'negative: nothing read — no note')
  assert.equal(attrsOfArgs(['m1', 'words']), null, 'negative: no word — no note')
  assert.equal(cleanAttrs({ place: 'x'.repeat(200) }).place.length, 60, 'a place is a few words, cut')
})

test('the word never joins the person\'s words (the template\'s own plainOf)', () => {
  const rest = ['m1', 'Купил шуруповёрт', '--kind', 'talk', '--msg', '171', word({ place: 'строительный магазин', timed: false })]
  assert.deepEqual(plainOf(rest), ['m1', 'Купил шуруповёрт'])
})

test('the note is kept for the matter and taken ONCE; a stale one is dropped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'attrs-'))
  assert.equal(keepNote(dir, CHAT, { place: 'строительный магазин', timed: false }, { at: 1000, msg: 171 }), true)
  const file = join(dir, 'matters', 'attrs', `${CHAT}.json`)
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).msg, 171)
  assert.deepEqual(takeNote(dir, CHAT, { now: 2000 }), { place: 'строительный магазин', timed: false })
  assert.equal(existsSync(file), false, 'taken once')
  assert.equal(takeNote(dir, CHAT, { now: 2000 }), null, 'negative: a second answer gets nothing')
  keepNote(dir, CHAT, { displeased: true }, { at: 0 })
  assert.equal(takeNote(dir, CHAT, { now: NOTE_MAX_AGE_MS + 1 }), null, 'negative: a stale note is never shown under a later answer')
  assert.equal(existsSync(file), false, 'and it is gone')
  writeFileSync(file, '{broken')
  assert.equal(takeNote(dir, CHAT), null, 'negative: a broken note is nothing')
  assert.equal(keepNote(dir, '../etc', { displeased: true }), false, 'negative: a foreign path is refused')
  assert.equal(keepNote(dir, CHAT, { place: '' }), false, 'negative: nothing to keep')
})

const BUTTONS = [{ label: '💬 В Проекты', href: '/ru/tg/p/x' }, { label: '⬆️ Sonnet', href: '/ru/tg/p/x?up=sonnet-medium', row: 2 }, { label: '⬆️ Opus', href: '/ru/tg/p/x?up=opus-high', row: 2 }]
const ASK = { line: '📍 Запомнить «строительный магазин» среди ваших мест?', buttons: [{ label: '📍 Да, я ещё здесь', href: '/ru/tg/place/a?via=here', row: -3 }, { label: '🗺 Уже уехал, отмечу на карте', href: '/ru/tg/place/a?via=map', row: -2 }, { label: 'Не запоминать', href: '/ru/tg/place/a?via=no', row: -1 }] }

test('code shapes the answer: «когда?» without a time; the place question is its OWN message (993-15, Roma 3524)', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'Шуруповёрт — правильное решение 🔧', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false }, asked: ASK })
  assert.equal(s.said, 'Шуруповёрт — правильное решение 🔧\n\n🕐 Когда это было?', 'the answer holds no place question')
  assert.deepEqual(s.buttons, BUTTONS, 'the answer keeps only its own rows')
  assert.deepEqual(s.ask, { text: '📍 Запомнить «строительный магазин» среди ваших мест?', buttons: ASK.buttons }, 'the second message: the question and its three windows')
  const timed = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: { place: 'заправка', timed: true }, asked: ASK })
  assert.ok(!timed.said.includes('Когда'), 'negative: a told time asks no «когда?»')
  const kept = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false }, asked: null })
  assert.equal(kept.said, 'Ок\n\n🕐 Когда это было?', 'a place kept already: only «когда?»')
  assert.deepEqual(kept.buttons, BUTTONS)
  assert.equal(kept.ask, null, 'negative: nothing asked — no second message')
})

test('code shapes the answer: displeasure — a short sorry and «⬆️ Подумать глубже» first; the person raises the model', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'ПВА схватывается за час.', buttons: BUTTONS, note: { displeased: true } })
  assert.equal(s.said, 'Прости, похоже, я ответил не то 🙏\n\nПВА схватывается за час.')
  assert.deepEqual(s.buttons[0], { label: '⬆️ Подумать глубже · Sonnet', href: '/ru/tg/p/x?up=sonnet-medium', row: -4 })
  assert.deepEqual(s.buttons.slice(1).map((b) => b.label), ['💬 В Проекты', '⬆️ Opus'])
  const top = shapeAnswer({ lang: 'ru', text: 'x', buttons: [BUTTONS[0], { label: '⬇️ Sonnet', href: '/s', row: 2 }], note: { displeased: true } })
  assert.equal(top.buttons.length, 2, 'already on the top model: the sorry, no new button')
  const own = shapeAnswer({ lang: 'ru', text: 'Извини, ты прав — вот петли.', buttons: BUTTONS, note: { displeased: true } })
  assert.equal(own.said, 'Извини, ты прав — вот петли.', 'the executor said sorry itself — no second sorry')
  assert.equal(own.buttons[0].label, '⬆️ Подумать глубже · Sonnet', 'the deeper rung still first')
  const both = shapeAnswer({ lang: 'ru', text: 'x', buttons: BUTTONS, note: { place: 'строительный магазин', timed: false, displeased: true }, asked: ASK })
  assert.equal(both.buttons[0].label, '⬆️ Подумать глубже · Sonnet', 'the deeper rung first in the answer')
  assert.ok(!both.buttons.some((b) => b.label.startsWith('📍')), 'no place window under the answer')
  assert.equal(both.ask.buttons.length, 3, 'the place question rides its own message')
})

test('no note — the answer is untouched (negative control)', () => {
  const s = shapeAnswer({ lang: 'ru', text: 'Ок', buttons: BUTTONS, note: null })
  assert.equal(s.said, 'Ок')
  assert.deepEqual(s.buttons, BUTTONS)
  assert.equal(s.ask, null)
})

test('993-10 item 7: the time ahead the router read — at on this machine\'s clock, wall on theirs; a day stays a day; anything else is no time', () => {
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00', wall: '2026-12-26 11:00' })]), { at: '2026-12-26 10:00', wall: '2026-12-26 11:00' })
  assert.deepEqual(timeOfArgs(['x', word({ place: 'Леруа', timed: true, at: '2026-12-23', wall: '2026-12-23' })]), { at: '2026-12-23', wall: '2026-12-23' })
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00' })]), { at: '2026-12-26 10:00', wall: '2026-12-26 10:00' }, 'no wall — the same clock')
  assert.deepEqual(timeOfArgs([word({ at: '2026-12-26 10:00', wall: 'в субботу' })]).wall, '2026-12-26 10:00', 'a broken wall falls back to at')
  for (const bad of [{ at: 'в субботу' }, { at: '2026-12-26T10:00:00Z' }, { at: 20261226 }, { place: 'Леруа', timed: true }, {}]) assert.equal(timeOfArgs([word(bad)]), null, JSON.stringify(bad))
  assert.equal(timeOfArgs(['--attrs={broken']), null)
  assert.equal(timeOfArgs(['--at', '2026-12-26 10:00']), null, 'only the router\'s one word counts')
  assert.equal(cleanAttrs({ at: '2026-12-26 10:00', wall: '2026-12-26 10:00' }), null, 'a time alone leaves no note for the answer: it acts at the hand-over')
})

test('item 11: the ears\' whole word — the time rides NESTED beside the rest; the old shapes stay as they were', () => {
  assert.deepEqual(noteOfArgs([word({ place: 'Леруа', timed: true, at: '2026-12-26 10:00', wall: '2026-12-26 11:00' })]), { place: 'Леруа', timed: true, time: { at: '2026-12-26 10:00', wall: '2026-12-26 11:00' } })
  assert.deepEqual(noteOfArgs([word({ at: '2026-12-26', wall: '2026-12-26' })]), { time: { at: '2026-12-26', wall: '2026-12-26' } }, 'a time alone is a note here')
  assert.deepEqual(noteOfArgs([word({ displeased: true })]), { displeased: true })
  for (const rest of [[word({})], ['m1', 'words'], ['--attrs={broken']]) assert.equal(noteOfArgs(rest), null, 'negative: nothing heard')
  const dir = mkdtempSync(join(tmpdir(), 'attrs-'))
  const time = { at: '2026-12-26 10:00', wall: '2026-12-26 11:00' }
  assert.equal(keepNote(dir, CHAT, { time }, { at: 500_000, said: ' Напомни  в субботу ', since: 499_000 }), true)
  assert.deepEqual(takeNote(dir, CHAT, { now: 500_001 }), { time: { ...time, said: 'Напомни в субботу', since: 499_000 } })
  keepNote(dir, CHAT, { displeased: true, time }, { at: 500_000 })
  assert.deepEqual(takeNote(dir, CHAT, { now: 500_001 }), { displeased: true, time: { ...time, said: '', since: 380_000 } }, 'no moment of the words — two minutes before the note')
  keepNote(dir, CHAT, { time }, { at: 0 })
  assert.equal(takeNote(dir, CHAT, { now: NOTE_MAX_AGE_MS + 1 }), null, 'negative: a stale time is dropped')
  assert.equal(keepNote(dir, CHAT, { time: { at: 'в субботу' } }), false, 'negative: a broken time is nothing to keep')
})

test('item 11: the line under the answer — the minute in the person\'s words, only when code set one', () => {
  assert.equal(remindLine('ru', '2026-12-26 11:00'), '⏰ Напомню: сб, 26 декабря, 11:00')
  assert.match(remindLine('en', '2026-12-26 11:00'), /^⏰ I will remind you: Sat,? 26 December, 11:00$/)
  assert.equal(shapeAnswer({ lang: 'ru', text: 'Хорошо.', buttons: BUTTONS, note: null, told: '⏰ Напомню: сб, 26 декабря, 11:00' }).said, 'Хорошо.\n\n⏰ Напомню: сб, 26 декабря, 11:00')
  assert.equal(shapeAnswer({ lang: 'ru', text: 'Хорошо.', buttons: BUTTONS, note: null }).said, 'Хорошо.', 'negative: nothing set — nothing said')
})

// ── item 11 end to end ──
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const DAY_MS = 86_400_000
const day = (n) => ymd(new Date(Date.now() + n * DAY_MS))

async function matter() {
  const dir = mkdtempSync(join(tmpdir(), 'heard-'))
  const data = join(dir, 'data')
  const el = join(dir, 'el')
  mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  mkdirSync(join(el, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(el, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: [{ id: 'node-notice' }, { id: 'agent-task' }] }))
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  writeFileSync(join(data, 'domain.json'), JSON.stringify({ url: 'https://el.example.com' }))
  const sent = join(dir, 'sent.jsonl')
  const stub = join(dir, 'stub.mjs')
  writeFileSync(stub, `import { appendFileSync } from 'node:fs'
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.telegram.org/')) throw new Error('no network in the test: ' + url)
  appendFileSync(${JSON.stringify(sent)}, String(init.body) + '\\n')
  return new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), { headers: { 'content-type': 'application/json' } })
}\n`)
  const env = { ...process.env, SERVICE_DATA_DIR: data, APP_DB_PATH: join(dir, 'app.db'), ELEMENT_DIR: el, REMOTE_DATA_URL: '', ELEMENT_KEY: '', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en', FRACTERA_RUN_ROLE: 'matter' }
  // async, so the matters below run side by side: each has its own folder, database and calendar
  const run = (cmd, ...args) => new Promise((done) => execFile(process.execPath, ['--import', pathToFileURL(stub).href, join(ROOT, 'scripts', 'projects.mjs'), cmd, ...args],
    { env, encoding: 'utf8', timeout: 60_000 }, (e, stdout, stderr) => done({ status: e ? e.code ?? 1 : 0, out: stdout + stderr })))
  const sql = sqlOnFile(new Database(env.APP_DB_PATH))
  await ensureTables(sql)
  await ensureChatTables(sql)
  const { id } = await addThread(sql, { project: 'home/byt', title: 'Плитка в ванной', text: 'Найти плиточника' })
  const file = () => getNode(sql, id)
  // every message the child sent, without the secretary's voice line above the words
  const texts = () => readFileSync(sent, 'utf8').trim().split('\n').map((l) => JSON.parse(l).text.replace(/^<b>📋 Секретарь · Плитка в ванной<\/b>\n/, ''))
  await armCheck(sql, el, await file())
  return {
    id, run, file, texts,
    events: () => listEvents(sql, id),
    says: (text) => saveMessage(sql, id, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'miniapp', author: 'person:telegram-42', at: Date.now() } }),
    entries: () => JSON.parse(readFileSync(join(el, 'data', 'cron.json'), 'utf8')).schedules.filter((s) => s.thread === id),
    answer: async () => { const r = await run('reply', 'Хорошо, договорились.', '--chat', '42', '--open', id, '--gist', 'Договорились'); assert.equal(r.status, 0, r.out); return { out: r.out, text: texts().at(-1) } },
  }
}
const WORDS = 'Напомни в субботу в 11 позвонить плиточнику'

describe('item 11 end to end', { concurrency: 3 }, () => {
  test('item 11 end to end: the executor set nothing — code sets the time in their words and says it once; the check gives way', async () => {
    const m = await matter()
    assert.ok(Number.isInteger(m.entries()[0].check), 'before: only the check of the birth')
    await m.says(WORDS)
    const kept = await m.run('note', m.id, WORDS, word({ at: `${day(4)} 10:00`, wall: `${day(4)} 11:00` }))
    assert.equal(kept.status, 0, kept.out)
    assert.match(kept.out, /===PROJECTS_NOTE=== \w+ · heard: time/)
    const a = await m.answer()
    assert.equal(a.text, `Хорошо, договорились.\n\n${remindLine('ru', `${day(4)} 11:00`)}`, 'their clock in the words')
    assert.match(a.out, /their time set by code/)
    const [e, ...more] = m.entries()
    assert.deepEqual([e.start, e.time, e.event, e.message, more.length], [day(4), '10:00', 'node-notice', WORDS, 0], 'this machine\'s clock in the calendar, one entry')
    assert.deepEqual([(await m.file()).next_entry, (await m.file()).next_step], [e.id, WORDS])
    assert.equal((await m.answer()).text, 'Хорошо, договорились.', 'negative: the next answer says nothing — the note is taken once')
    assert.equal(m.entries().length, 1)
  })

  test('item 11 end to end, a day with no hour — the first check\'s hour', async () => {
    const m = await matter()
    await m.says('Вернись к этому во вторник')
    await m.run('note', m.id, 'Вернись к этому во вторник', word({ at: day(5), wall: day(5) }))
    assert.equal((await m.answer()).text, `Хорошо, договорились.\n\n${remindLine('ru', `${day(5)} 10:00`)}`)
    assert.deepEqual(m.entries().map((e) => [e.start, e.time]), [[day(5), '10:00']])
  })

  test('item 11 NEGATIVE: the executor named its own time in this run («за час до») — code leaves it and says nothing', async () => {
    const m = await matter()
    await m.says(WORDS)
    await m.run('note', m.id, WORDS, word({ at: `${day(4)} 11:00`, wall: `${day(4)} 11:00` }))
    assert.equal((await m.run('next', m.id, 'Позвонить плиточнику', '--at', `${day(4)} 10:00`)).status, 0)
    const a = await m.answer()
    assert.equal(a.text, 'Хорошо, договорились.')
    assert.match(a.out, /left alone: a time was set after them/)
    assert.deepEqual(m.entries().map((e) => [e.time, e.name]), [['10:00', 'Позвонить плиточнику']])
  })

  test('item 11: a time agreed BEFORE these words is never replaced — the new one stands beside it as a planned step', async () => {
    const m = await matter()
    assert.equal((await m.run('next', m.id, 'Позвонить плиточнику', '--at', `${day(2)} 10:00`)).status, 0)
    const agreed = (await m.file()).next_entry
    await new Promise((r) => setTimeout(r, 5))
    await m.says('В субботу в 11 заехать за клеем')
    await m.run('note', m.id, 'В субботу в 11 заехать за клеем', word({ at: `${day(4)} 11:00`, wall: `${day(4)} 11:00` }))
    assert.equal((await m.answer()).text, `Хорошо, договорились.\n\n${remindLine('ru', `${day(4)} 11:00`)}`)
    assert.equal((await m.file()).next_entry, agreed, 'the agreed next step stands')
    const beside = m.entries().find((e) => e.id !== agreed)
    assert.deepEqual([m.entries().length, beside.start, beside.message], [2, day(4), 'В субботу в 11 заехать за клеем'])
    assert.deepEqual((await m.events()).filter((e) => e.id === beside.step).map((e) => [e.status, e.entry]), [['planned', beside.id]])
  })

  test('item 11 NEGATIVE: quiet after their words, a closed matter, a minute behind — nothing is set, the answer goes as it is', async () => {
    const quiet = await matter()
    await quiet.says('В субботу в 11 я там сам буду, не напоминай')
    await quiet.run('note', quiet.id, 'В субботу в 11 я там сам буду, не напоминай', word({ at: `${day(4)} 11:00`, wall: `${day(4)} 11:00` }))
    assert.equal((await quiet.run('quiet', quiet.id)).status, 0)
    assert.equal((await quiet.answer()).text, 'Хорошо, договорились.')
    assert.equal(quiet.entries().filter((e) => e.enabled !== false).length, 0)
    const late = await matter()
    await late.says(WORDS)
    await late.run('note', late.id, WORDS, word({ at: `${day(-1)} 11:00`, wall: `${day(-1)} 11:00` }))
    const a = await late.answer()
    assert.equal(a.text, 'Хорошо, договорились.')
    assert.match(a.out, /left alone: .*already passed/)
    assert.ok(Number.isInteger(late.entries()[0].check), 'its check still stands')
    const closed = await matter()
    assert.equal((await closed.run('state', closed.id, 'done')).status, 0)
    assert.equal((await closed.run('note', closed.id, WORDS, word({ at: `${day(4)} 11:00` }))).status, 2, 'a closed matter hears nothing')
    assert.equal((await closed.run('note', closed.id, WORDS)).status, 2, 'nothing heard — nothing kept')
  })

  test('993-9: the kind of place of --place-ask never joins the answer\'s words', async () => {
    const m = await matter()
    const r = await m.run('reply', 'Отличный шуруповёрт.', '--chat', '42', '--open', m.id, '--gist', 'Куплен', '--place-ask', 'строительный магазин')
    assert.equal(r.status, 0, r.out)
    assert.deepEqual(m.texts(), ['Отличный шуруповёрт.', '📍 Запомнить «строительный магазин» среди ваших мест?'], 'the answer, then the question of its own')
  })
})
