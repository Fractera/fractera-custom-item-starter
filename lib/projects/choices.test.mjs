// 972: a matter PROPOSED, not born — the draft kept, the «— уточнить» button, and the agent's `reply --open <proposal>` end to end
// (Telegram stubbed in the child process: the body it would send is read back). Negatives: a refused proposal, a decided one, today's
// replies unchanged.
//   node lib/projects/choices.test.mjs
import { confirmClock } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { addFolder, addThread, ensureTables, getNode } from './threads.mjs'
import { sqlOnFile } from './store.mjs'
import { CHOICES, RECOMMENDS, bindFile, choiceButtonOf, choiceOf, chooseDraft, proposalRefusal, proposeMatter, recentDrafts } from './choices.mjs'
import { limit } from '../../scripts/proof-limit.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const fresh = async (file = ':memory:') => { const sql = sqlOnFile(new Database(file)); await ensureTables(sql); await ensureTables(sql); return sql }
const BOOKLETS = { project: 'marketing/print', title: 'Буклеты в типографии', text: 'Заехать в типографию заказать буклеты', retold: 'Набросаю текст и макет · нужен тираж', recommend: 'work' }

test('a proposal is a draft: nothing in Projects; the press is kept once; the file it bore is bound once', async () => {
  const sql = await fresh()
  const p = await proposeMatter(sql, BOOKLETS)
  assert.ok(p.id)
  assert.equal(await getNode(sql, p.id), null, 'no node — the matter is not born')
  assert.deepEqual(await choiceOf(sql, p.id), { id: p.id, project: 'marketing/print', title: 'Буклеты в типографии', retold: 'Набросаю текст и макет · нужен тираж', recommend: 'work', chosen: null, file: null })
  await bindFile(sql, p.id, 'filea')
  await bindFile(sql, p.id, 'fileb')
  assert.equal((await choiceOf(sql, p.id)).file, 'filea', 'the first birth stands — a retry never binds a second file')
  assert.deepEqual(await chooseDraft(sql, { id: p.id, chosen: 'later' }), { ok: true })
  assert.deepEqual(await chooseDraft(sql, { id: p.id, chosen: 'work' }), { ok: false, code: 'chosen', chosen: 'later' })
  assert.deepEqual(await chooseDraft(sql, { id: 'nosuchdraft1', chosen: 'work' }), { ok: false, code: 'no-draft' })
  assert.deepEqual((await recentDrafts(sql, 5)).map((d) => [d.title, d.chosen, d.file]), [['Буклеты в типографии', 'later', 'filea']])
})

test('negative: a proposal without its place, title, trouble, retelling or a recommendation the agent may give — refused, nothing kept', async () => {
  assert.deepEqual(CHOICES, ['work', 'later', 'talk', 'drop'])
  assert.deepEqual(RECOMMENDS, ['work', 'later', 'talk'])
  assert.match(proposalRefusal({ ...BOOKLETS, project: 'marketing' }), /<group>\/<item>/)
  assert.match(proposalRefusal({ ...BOOKLETS, title: ' ' }), /no title/)
  assert.match(proposalRefusal({ ...BOOKLETS, text: '' }), /no --text/)
  assert.match(proposalRefusal({ ...BOOKLETS, retold: '' }), /no --choice/)
  assert.match(proposalRefusal({ ...BOOKLETS, recommend: 'drop' }), /work \| later \| talk/, 'the agent never recommends to drop')
  const sql = await fresh()
  assert.ok((await proposeMatter(sql, { ...BOOKLETS, recommend: 'soon' })).error)
  assert.equal((await recentDrafts(sql)).length, 0)
})

test('the button: «<section emoji> <title> — уточнить» into tg/choice/<proposal>; a long title is cut, the suffix survives Telegram\'s 60', () => {
  assert.deepEqual(choiceButtonOf({ lang: 'ru', section: 'audience', title: 'Буклеты в типографии', id: 'abc123def4567' }),
    { label: '📣 Буклеты в типографии — уточнить', href: '/ru/tg/choice/abc123def4567' })
  const long = choiceButtonOf({ lang: 'ru', section: 'business', title: 'Заказать в типографии буклеты для выставки в Лас-Пальмасе на январь', id: 'x' })
  assert.ok(long.label.length <= 60, `${long.label.length} ≤ 60`)
  assert.match(long.label, /^💼 Заказать.*… — уточнить$/)
  assert.equal(choiceButtonOf({ lang: 'en', section: null, title: 'Fix the car', id: 'y' }).label, '📁 Fix the car — clarify')
})

// ── the agent's command end to end: a stubbed Telegram in the child, the body it would send written to a file ──
function bench() {
  const dir = mkdtempSync(join(tmpdir(), 'choice-'))
  const data = join(dir, 'data')
  mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  confirmClock(data)
  writeFileSync(join(data, 'domain.json'), JSON.stringify({ url: 'https://el.example.com' }))
  const sent = join(dir, 'sent.json')
  const stub = join(dir, 'stub.mjs')
  writeFileSync(stub, `import { writeFileSync } from 'node:fs'
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith('https://api.telegram.org/')) throw new Error('no network in the test: ' + url)
  writeFileSync(${JSON.stringify(sent)}, String(init.body))
  return new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), { headers: { 'content-type': 'application/json' } })
}\n`)
  const env = { ...process.env, SERVICE_DATA_DIR: data, APP_DB_PATH: join(dir, 'app.db'), ELEMENT_DIR: join(dir, 'el'), REMOTE_DATA_URL: '', ELEMENT_KEY: '', NEXT_PUBLIC_SUPPORTED_LANGUAGES: 'ru,en' }
  const run = (cmd, ...args) => spawnSync(process.execPath, ['--import', pathToFileURL(stub).href, join(ROOT, 'scripts', 'projects.mjs'), cmd, ...args], { env, encoding: 'utf8', timeout: limit(60_000) })
  return { sent, env, run }
}

test('reply --open <proposal> ×2: ONE message, a «— уточнить» button per proposal into its window, no file born, the text clean', async () => {
  const { sent, env, run } = bench()
  const sql = await fresh(env.APP_DB_PATH)
  const a = await proposeMatter(sql, BOOKLETS)
  const b = await proposeMatter(sql, { ...BOOKLETS, project: 'car/fix', title: 'Что барахлит в машине', text: 'Посмотреть, что барахлит', recommend: 'talk' })
  const r = run('reply', 'Вижу список и два дела.', '--chat', '42', '--open', a.id, '--open', b.id, '--gist', 'Два дела на выбор')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /===PROJECTS_REPLY=== sent with 2 button\(s\)/)
  const body = JSON.parse(readFileSync(sent, 'utf8'))
  assert.equal(body.text, 'Вижу список и два дела.', 'the words of --gist never leak into the answer')
  assert.deepEqual(body.reply_markup.inline_keyboard, [
    [{ text: '📣 Буклеты в типографии — уточнить', web_app: { url: `https://el.example.com/ru/tg/choice/${a.id}` } }],
    [{ text: '❤️ Что барахлит в машине — уточнить', web_app: { url: `https://el.example.com/ru/tg/choice/${b.id}` } }],
  ])
  const after = await fresh(env.APP_DB_PATH)
  assert.equal((await after('SELECT COUNT(*) AS n FROM tg_nodes', []))[0].n, 0, 'no file is born by the answer')
})

test('negative: today\'s replies unchanged; a decided proposal is refused; `propose` of an item that does not exist is refused', async () => {
  const { sent, env, run } = bench()
  const sql = await fresh(env.APP_DB_PATH)
  const file = await addThread(sql, { project: 'home/byt', title: 'Ванная', text: 'плитка' })
  const folder = await addFolder(sql, { project: 'home/byt', title: 'Ремонт' })
  const r = run('reply', 'Вот оба.', '--chat', '42', '--open', file.id, '--open', folder.id)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const body = JSON.parse(readFileSync(sent, 'utf8'))
  assert.deepEqual(body.reply_markup.inline_keyboard.map((row) => row[0].text), ['💬 Ванная', '📁 Ремонт'])
  assert.match(body.reply_markup.inline_keyboard[0][0].web_app.url, /\/ru\/tg\/projects\/home\/byt\//)
  const d = await proposeMatter(sql, BOOKLETS)
  await chooseDraft(sql, { id: d.id, chosen: 'drop' })
  const again = run('reply', 'x', '--chat', '42', '--open', d.id)
  assert.equal(again.status, 2)
  assert.match(again.stdout, /was decided already \(drop\) — never offer it again/)
  const unknown = run('reply', 'x', '--chat', '42', '--open', 'zz404nothing')
  assert.equal(unknown.status, 2)
  assert.match(unknown.stdout, /no matter, folder, item, artifact or proposal/)
  const p = run('propose', 'marketing/no-such-item-972', 'Буклеты', '--text', 't', '--choice', 'c', '--recommend', 'work')
  assert.equal(p.status, 2)
  assert.match(p.stdout, /no item «no-such-item-972»/)
  assert.equal((await recentDrafts(await fresh(env.APP_DB_PATH))).length, 1, 'only the proposal made above')
})
