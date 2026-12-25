// 1013-2: no island imports the list that knows every icon of lucide, and every icon an island names is known to the browser's list.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const files = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-co', '--exclude-standard', '*.client.tsx'], { encoding: 'utf8' }).split('\n').filter(Boolean)
const read = (f) => { try { return readFileSync(f, 'utf8') } catch { return '' } }
const HEAVY = /components\/tg\/tg-list["']|import \{[^}]*\bicons\b[^}]*\} from ["']lucide-react|import \* as \w+ from ["']lucide-react/

test('no island takes the whole icon set', () => {
  assert.ok(files.length > 30)
  assert.deepEqual(files.filter((f) => HEAVY.test(read(f))), [])
  for (const s of ['import { TgGroup } from "@/components/tg/tg-list"', 'import { X, icons } from "lucide-react"', "import * as L from 'lucide-react'"]) assert.ok(HEAVY.test(s), s)
  assert.ok(!HEAVY.test('import { TgGroup } from "@/components/tg/tg-list.client"'))
})
test('the browser\'s list knows every icon the islands name', () => {
  const known = new Set([...read('components/tg/tg-list.client.tsx').matchAll(/"([a-z0-9-]+)": [A-Z]/g)].map((m) => m[1]))
  assert.ok(known.size > 15)
  for (const f of files) {
    const s = read(f)
    if (!s.includes('tg-list.client"')) continue
    for (const m of s.matchAll(/\bicon(?:=|: ?)"([a-z0-9-]+)"|<TgIcon name=(?:"([a-z0-9-]+)"|\{[^}]*\? "([a-z0-9-]+)" : "([a-z0-9-]+)"\})/g)) for (const n of m.slice(1).filter(Boolean)) assert.ok(known.has(n), `${f}: ${n}`)
  }
})
