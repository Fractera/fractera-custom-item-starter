// A MATTER ON A BENCH — for the tests that run the real command end to end (core steps 993-10 item 11, 1006-1): a throwaway element with a real
// SQLite file and a real calendar, one open matter, and `npm run projects` as a child whose Telegram is a stub that writes down what it was
// given. No network, no model. Each matter has its own folder, so tests run side by side.
import { confirmClock } from '../cron/test-person.mjs'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { saveMessage } from '../chat/store.mjs'
import { ensureChatTables } from '../chat/tables.mjs'
import { ymd } from '../cron/occurs.mjs'
import { armCheck } from '../projects/birth.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables, getNode, listEvents } from '../projects/threads.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const Database = createRequire(import.meta.url)('better-sqlite3')
const DAY_MS = 86_400_000
/** The day so many days from now, on this computer's clock. */
export const day = (n) => ymd(new Date(Date.now() + n * DAY_MS))

/** `tz` — the clock this person confirmed; the zone of the run when none is named. @param {{ tz?: string }} [who] */
export async function matter({ tz } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'heard-'))
  const data = join(dir, 'data')
  const el = join(dir, 'el')
  mkdirSync(join(data, 'channel', 'telegram'), { recursive: true })
  mkdirSync(join(el, 'OWN-SERVICE-PROPS'), { recursive: true })
  writeFileSync(join(el, 'OWN-SERVICE-PROPS', 'CRON.json'), JSON.stringify({ events: [{ id: 'node-notice' }, { id: 'agent-task' }] }))
  writeFileSync(join(data, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:test\n')
  writeFileSync(join(data, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
  confirmClock(data, tz)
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
    id, run, file, texts, sql, el,
    events: () => listEvents(sql, id),
    says: (text) => saveMessage(sql, id, { role: 'user', parts: [{ type: 'text', text }], metadata: { via: 'miniapp', author: 'person:telegram-42', at: Date.now() } }),
    entries: () => JSON.parse(readFileSync(join(el, 'data', 'cron.json'), 'utf8')).schedules.filter((s) => s.thread === id),
    answer: async () => { const r = await run('reply', 'Хорошо, договорились.', '--chat', '42', '--open', id, '--gist', 'Договорились'); assert.equal(r.status, 0, r.out); return { out: r.out, text: texts().at(-1) } },
  }
}
