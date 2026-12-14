// check-chat-store.test — the guard proven by breaking (node step 968-A1): every planted file is refused or let pass exactly as the
// law says, each in a fresh git tree of its own (untracked, as a fresh change adds it). A guard that always passes fails here.

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const GUARD = join(dirname(fileURLToPath(import.meta.url)), 'check-chat-store.mjs')
// [the planted file, its text, refused?]
const CASES = [
  ['lib/feature/log.mjs', "await db.exec(`INSERT INTO chat_messages (id) VALUES ('m1')`)", true],
  ['lib/chat/store.mjs', "await db.exec(`INSERT OR IGNORE INTO chat_messages (id) VALUES ('m1')`)", false],
  ['scripts/fix.sql', 'UPDATE chat_chats SET title = 1;', true],
  ['app/api/x/route.ts', 'await db.exec(`DELETE FROM "chat_files" WHERE 1`)', true],
  ['lib/db/extra.ts', 'export const T = `CREATE TABLE IF NOT EXISTS chat_messages (id TEXT)`', true],
  ['lib/chat/tables.mjs', 'export const CHAT_TABLES = `CREATE TABLE IF NOT EXISTS chat_messages (id TEXT)`', false],
  ['lib/support/schema.ts', 'export const T = `CREATE TABLE IF NOT EXISTS support_messages (id TEXT)`', true],
  ['lib/db/index.ts', 'const SCHEMA = `CREATE TABLE IF NOT EXISTS tgdesk_messages (id INTEGER)`', false],
  ['lib/other/copy.ts', 'const S = `CREATE TABLE IF NOT EXISTS tgdesk_messages (id INTEGER)`', true],
  ['lib/db/notes.ts', 'export const T = `CREATE TABLE IF NOT EXISTS notes (id TEXT)`', false],
]

let failed = 0
for (const [file, text, refused] of CASES) {
  const root = mkdtempSync(join(tmpdir(), 'chat-store-'))
  try {
    execFileSync('git', ['init', '-q'], { cwd: root })
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text + '\n')
    const r = spawnSync(process.execPath, [GUARD, '--root', root], { encoding: 'utf8' })
    const ok = refused ? r.status !== 0 && r.stderr.includes(file) : r.status === 0
    if (!ok) { failed++; console.error(`  ✗ ${file}: expected ${refused ? 'refused, naming the file' : 'let pass'}, got RC=${r.status} ${(r.stderr || r.stdout).trim().split('\n')[0]}`) }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
if (failed) { console.error(`===CHAT_STORE_TEST_FAILED=== ${failed} of ${CASES.length}`); process.exit(1) }
console.log(`===CHAT_STORE_TEST_OK=== ${CASES.length} planted cases: ${CASES.filter((c) => c[2]).length} refused by name, ${CASES.filter((c) => !c[2]).length} let pass`)
