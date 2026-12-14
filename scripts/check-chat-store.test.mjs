// check-chat-store.test — the guard proven by breaking (node step 968-A1): every planted file is refused or let pass exactly as the
// law says, each in a fresh git tree of its own (untracked, as a fresh change adds it). A guard that always passes fails here.

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const GUARD = join(dirname(fileURLToPath(import.meta.url)), 'check-chat-store.mjs')
// [the planted files { path: text }, refused?, the file the refusal must name]
const TABLES = readFileSync(join(dirname(GUARD), '..', 'lib', 'chat', 'tables.mjs'), 'utf8')
const one = (path, text, refused) => [{ [path]: text }, refused, path]
const CASES = [
  one('lib/feature/log.mjs', "await db.exec(`INSERT INTO chat_messages (id) VALUES ('m1')`)", true),
  one('lib/chat/store.mjs', "await db.exec(`INSERT OR IGNORE INTO chat_messages (id) VALUES ('m1')`)", false),
  one('scripts/fix.sql', 'UPDATE chat_chats SET title = 1;', true),
  one('app/api/x/route.ts', 'await db.exec(`DELETE FROM "chat_files" WHERE 1`)', true),
  one('lib/db/extra.ts', 'export const T = `CREATE TABLE IF NOT EXISTS chat_messages (id TEXT)`', true),
  one('lib/support/schema.ts', 'export const T = `CREATE TABLE IF NOT EXISTS support_messages (id TEXT)`', true),
  one('lib/db/index.ts', 'const SCHEMA = `CREATE TABLE IF NOT EXISTS tgdesk_messages (id INTEGER)`', true),
  one('lib/other/copy.ts', 'const S = `CREATE TABLE IF NOT EXISTS tgdesk_messages (id INTEGER)`', true),
  one('lib/db/notes.ts', 'export const T = `CREATE TABLE IF NOT EXISTS notes (id TEXT)`', false),
  one('lib/feature/peek.test.mjs', "await db.exec(`DELETE FROM chat_files`)", true),
  // the shape (968-A2): the real declaration passes; a lost column, a broken text or a schema that never runs them is refused
  [{ 'lib/chat/tables.mjs': TABLES, 'lib/db/index.ts': 'const SCHEMA = `${CHAT_TABLES}`' }, false, 'lib/chat/tables.mjs'],
  one('lib/chat/tables.mjs', TABLES.replace(/\n\s*parts\s+TEXT NOT NULL,/, ''), true),
  one('lib/chat/tables.mjs', 'export const CHAT_TABLES = `CREATE TABLE chat_chats (`', true),
  [{ 'lib/chat/tables.mjs': TABLES, 'lib/db/index.ts': 'const SCHEMA = `${THREAD_TABLES}`' }, true, 'lib/db/index.ts'],
]

let failed = 0
for (const [planted, refused, file] of CASES) {
  const root = mkdtempSync(join(tmpdir(), 'chat-store-'))
  try {
    execFileSync('git', ['init', '-q'], { cwd: root })
    for (const [path, text] of Object.entries(planted)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), text + '\n')
    }
    const r = spawnSync(process.execPath, [GUARD, '--root', root], { encoding: 'utf8' })
    const ok = refused ? r.status !== 0 && r.stderr.includes(file) : r.status === 0
    if (!ok) { failed++; console.error(`  ✗ ${file}: expected ${refused ? 'refused, naming the file' : 'let pass'}, got RC=${r.status} ${(r.stderr || r.stdout).trim().split('\n')[0]}`) }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
if (failed) { console.error(`===CHAT_STORE_TEST_FAILED=== ${failed} of ${CASES.length}`); process.exit(1) }
console.log(`===CHAT_STORE_TEST_OK=== ${CASES.length} planted cases: ${CASES.filter((c) => c[1]).length} refused by name, ${CASES.filter((c) => !c[1]).length} let pass`)
