// 972-1: a matter's start is the person's choice — the retelling kept, the «— уточнить» button, the card's first button, and the agent's
// command end to end (Telegram stubbed in the child process: the body it would send is read back).
//   node lib/projects/choices.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { addFolder, addThread, ensureTables } from './threads.mjs'
import { sqlOnFile } from './store.mjs'
import { CHOICES, choiceButtonOf, choiceOpen, choiceRefusal, keepChoice, matterChoice } from './choices.mjs'
import { feedCardOf } from './feed-card.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async (file = ':memory:') => { const sql = sqlOnFile(new Database(file)); await ensureTables(sql); await ensureTables(sql); return sql }

test('the retelling is kept with its recommendation; asked again it is replaced; after the person chose it is refused', async () => {
  const sql = await fresh()
  const a = await addThread(sql, { project: 'life/home', title: 'Кашпо для монстеры', text: 'Подобрать кашпо' })
  assert.equal(await matterChoice(sql, a.id), null, 'no row before the birth answer')
  assert.deepEqual(await keepChoice(sql, { node: a.id, retold: 'Найду три кашпо · нужен размер горшка', recommend: 'work' }), { kept: true })
  let row = await matterChoice(sql, a.id)
  assert.equal(row.recommend, 'work')
  assert.equal(choiceOpen(row), true)
  await keepChoice(sql, { node: a.id, retold: 'Новый пересказ', recommend: 'talk' })
  row = await matterChoice(sql, a.id)
  assert.deepEqual([row.retold, row.recommend], ['Новый пересказ', 'talk'], 'asked again before a press — replaced')
  await sql('UPDATE tg_node_choices SET chosen = ?, chosen_at = ? WHERE node = ?', ['later', 1, a.id])   // the door's write (972-3)
  const k = await keepChoice(sql, { node: a.id, retold: 'Третий', recommend: 'work' })
  assert.equal(k.kept, false)
  assert.match(k.reason, /already chose «later»/)
  assert.equal((await matterChoice(sql, a.id)).retold, 'Новый пересказ', 'negative: the press stands, the words are not touched')
  assert.equal(choiceOpen(await matterChoice(sql, a.id)), false)
})

test('negative: no words, an unknown recommendation — refused before anything is written', async () => {
  assert.deepEqual(CHOICES, ['work', 'later', 'talk'])
  assert.match(choiceRefusal({ retold: '  ', recommend: 'work' }), /no retold words/)
  assert.match(choiceRefusal({ retold: 'x', recommend: 'plan' }), /work \| later \| talk/)
  const sql = await fresh()
  const a = await addThread(sql, { project: 'life/home', title: 'X', text: 'x' })
  assert.equal((await keepChoice(sql, { node: a.id, retold: 'x', recommend: 'soon' })).kept, false)
  assert.equal(await matterChoice(sql, a.id), null)
})

test('the button: «<section emoji> <title> — уточнить» into tg/choice/<id>; a long title is cut, the suffix survives Telegram\'s 60', () => {
  const b = choiceButtonOf({ lang: 'ru', section: 'life', title: 'Кашпо для монстеры', id: 'abc123def4567' })
  assert.deepEqual(b, { label: '❤️ Кашпо для монстеры — уточнить', href: '/ru/tg/choice/abc123def4567' })
  const long = choiceButtonOf({ lang: 'ru', section: 'business', title: 'Заказать в типографии буклеты для выставки в Лас-Пальмасе на январь', id: 'x' })
  assert.ok(long.label.length <= 60, `${long.label.length} ≤ 60`)
  assert.match(long.label, /^💼 Заказать.*… — уточнить$/)
  assert.equal(choiceButtonOf({ lang: 'en', section: null, title: 'Fix the car', id: 'y' }).label, '📁 Fix the car — clarify', 'no section — the folder; English')
})

test('the card: an open choice takes the first button\'s place; negative — without it «💬 В Проекты» stays', () => {
  const base = { lang: 'ru', section: 'life', levels: ['Жизнь', 'Дом'], created: 1765800000, steps: 1, gist: 'g', answer: 'a', chatHref: '/ru/tg/projects/home/f/abc', artifacts: [] }
  assert.deepEqual(feedCardOf(base).buttons, [{ label: '💬 В Проекты', href: '/ru/tg/projects/home/f/abc' }])
  const choice = choiceButtonOf({ lang: 'ru', section: 'life', title: 'Кашпо', id: 'abc' })
  assert.deepEqual(feedCardOf({ ...base, choice }).buttons, [choice])
  assert.deepEqual(feedCardOf({ ...base, choice, artifacts: [{ id: 'r1' }] }).buttons.map((b) => b.label), [choice.label, '📄 В артефакты'])
})

// ── the agent's command end to end: a stubbed Telegram in the child, the body it would send written to a file ──
function bench() {
  const dir = mkdtempSync(join(tmpdir(), 'choice-'))
  const data = join(dir, 'data')
  mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  writeFileSync(join(data, 'domain.json'), JSON.stringify({ url: 'https://el.example.com' }))
  const sent = join(dir, 'sent.json')
  const stub = join(dir, 'stub.mjs')
  writeFileSync(stub, `import { writeFileSync } from 'node:fs'
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.telegram.org/')) throw new Error('no network in the test: ' + url)
  writeFileSync(${JSON.stringify(sent)}, String(init.body))
  return new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), { headers: { 'content-type': 'application/json' } })
}\n`)
  const env = { ...process.env, SERVICE_DATA_DIR: data, APP_DB_PATH: join(dir, 'app.db'), REMOTE_DATA_URL: '', ELEMENT_KEY: '', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }
  const run = (...args) => spawnSync(process.execPath, ['--import', stub, join(ROOT, 'scripts', 'projects.mjs'), 'reply', ...args], { env, encoding: 'utf8', timeout: 60_000 })
  return { dir, sent, env, run }
}

test('reply --choice: one message, a «— уточнить» button per new matter into its window, the retelling kept, the text without the flags\' words', async () => {
  const { sent, env, run } = bench()
  const sql = await fresh(env.APP_DB_PATH)
  const a = await addThread(sql, { project: 'home/kitchen', title: 'Купить хлеб и молоко', text: 'магазин' })
  const b = await addThread(sql, { project: 'marketing/print', title: 'Буклеты в типографии', text: 'типография' })
  const r = run('Два дела завёл.', '--chat', '42', '--open', a.id, '--choice', 'Составлю список · скажи магазин', '--recommend', 'later',
    '--open', b.id, '--choice', 'Найду типографию · нужен макет', '--recommend', 'work')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /===PROJECTS_REPLY=== sent with 2 button\(s\)/)
  const body = JSON.parse(readFileSync(sent, 'utf8'))
  assert.equal(body.text, 'Два дела завёл.', 'the words of --choice and --recommend never leak into the answer')
  assert.deepEqual(body.reply_markup.inline_keyboard, [
    [{ text: '❤️ Купить хлеб и молоко — уточнить', web_app: { url: `https://el.example.com/ru/tg/choice/${a.id}` } }],
    [{ text: '📣 Буклеты в типографии — уточнить', web_app: { url: `https://el.example.com/ru/tg/choice/${b.id}` } }],
  ])
  const kept = await fresh(env.APP_DB_PATH)
  assert.deepEqual([(await matterChoice(kept, a.id)).recommend, (await matterChoice(kept, b.id)).recommend], ['later', 'work'])
})

test('negative: reply without --choice sends today\'s buttons unchanged; a --gist never leaks into the text; mismatched pairs are refused', async () => {
  const { sent, env, run } = bench()
  const sql = await fresh(env.APP_DB_PATH)
  const a = await addThread(sql, { project: 'life/home', title: 'Ванная', text: 'плитка' })
  const f = await addFolder(sql, { project: 'life/home', title: 'Ремонт' })
  const r = run('Вот оба.', '--chat', '42', '--open', a.id, '--open', f.id, '--gist', 'Суть одной строкой')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const body = JSON.parse(readFileSync(sent, 'utf8'))
  assert.equal(body.text, 'Вот оба.')
  assert.deepEqual(body.reply_markup.inline_keyboard.map((row) => row[0].text), ['💬 Ванная', '📁 Ремонт'])
  assert.match(body.reply_markup.inline_keyboard[0][0].web_app.url, /\/ru\/tg\/projects\/life\/home\//)
  assert.equal(await matterChoice(await fresh(env.APP_DB_PATH), a.id), null, 'no choice row without --choice')

  const two = run('x', '--chat', '42', '--open', a.id, '--open', f.id, '--choice', 'один', '--recommend', 'work')
  assert.equal(two.status, 2)
  assert.match(two.stdout, /one --choice and one --recommend for every --open/)
  const folder = run('x', '--chat', '42', '--open', f.id, '--choice', 'папка', '--recommend', 'work')
  assert.equal(folder.status, 2)
  assert.match(folder.stdout, /no file of the tree/)
  const bad = run('x', '--chat', '42', '--open', a.id, '--choice', 'да', '--recommend', 'tomorrow')
  assert.equal(bad.status, 2)
  assert.match(bad.stdout, /--choice 1: --recommend is one of work \| later \| talk/)
})
