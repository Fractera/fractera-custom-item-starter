// THE DOORS A SCRIPT USES FOR THE THREADS (node step 912-2): the SQL executor of `threads.mjs` and the graph's insert and query for
// `mirror.mjs` (912-4: and the vector store's put and drop for the cards), for code Next does not start — the agent's
// `scripts/projects.mjs`. The element's server has its own executor (`lib/db/index.ts`), graph client (`lib/fractera/knowledge.ts`) and
// vector client (`lib/fractera/vectors.ts`); both roads open the same stores with this element's own key.
// The database: the data element's door `/db/migrate` (REMOTE_DATA_URL, the element's own database file), or — on a computer without
// the node's data layer — the same local file the server opens (APP_DB_PATH, SERVICE_DATA_DIR/app.db, data/app.db).
// 🔒 No key and no value is ever printed; the headers come from the one resolver `store-key.mjs`.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { storeHeaders } from '../fractera/store-key.mjs'

/** `.env.local` of the element under the process environment (the process wins). */
export function elementEnv(root) {
  const out = {}
  try {
    for (const line of readFileSync(join(root, '.env.local'), 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)
      if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
    }
  } catch { /* no file — the process environment only */ }
  return { ...out, ...process.env }
}

function localPath(root, env) {
  if (env.APP_DB_PATH) return env.APP_DB_PATH
  const project = join(root, 'data', 'app.db')
  const own = env.SERVICE_DATA_DIR ? join(env.SERVICE_DATA_DIR, 'app.db') : null
  if (!own) return project
  if (!existsSync(own) && existsSync(project)) {
    try { mkdirSync(dirname(own), { recursive: true }); copyFileSync(project, own) } catch { /* the new file starts empty */ }
  }
  return own
}

/** `sql(text, params) → rows` on this element's database, and where it is (`data element` or the local file). */
export function sqlFor(root, env = elementEnv(root)) {
  const url = String(env.REMOTE_DATA_URL ?? '').trim().replace(/\/+$/, '')
  if (url) {
    const headers = storeHeaders(env)
    if (!Object.keys(headers).length) throw new Error('the data layer is set (REMOTE_DATA_URL) but this element holds no key: the node installer writes ELEMENT_KEY')
    const sql = async (text, params = []) => {
      const r = await fetch(`${url}/db/migrate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ sql: text, params }),
        signal: AbortSignal.timeout(30_000),
      })
      if (!r.ok) throw new Error(`data ${r.status}: ${(await r.text()).slice(0, 300)}`)
      return (await r.json())?.rows ?? []
    }
    return { sql, where: 'the data element' }
  }
  const Database = createRequire(import.meta.url)('better-sqlite3')
  const file = localPath(root, env)
  mkdirSync(dirname(file), { recursive: true })
  return { sql: sqlOnFile(new Database(file)), where: 'the local file' }
}

/** An executor over an open better-sqlite3 database (the local road and the tests). */
export function sqlOnFile(db) {
  return async (text, params = []) => {
    if (!params.length && /;\s*\S/.test(text.trim().replace(/;\s*$/, ''))) { db.exec(text); return [] }
    const stmt = db.prepare(text)
    return stmt.reader ? stmt.all(...params) : (stmt.run(...params), [])
  }
}

/** 912-4: the vector store's doors with this element's own key — `put(record)` (the same id replaces its text) and `drop(id)` — for the
 *  cards the core's per-message hook searches (`mirror.mjs`, «THE CARDS' VECTORS»). null — no data layer on this computer.
 *  @returns {{ put: (record: Record<string, string>) => Promise<unknown>, drop: (id: string) => Promise<unknown> } | null} */
export function vectorsFor(env) {
  const url = String(env.REMOTE_DATA_URL ?? '').trim().replace(/\/+$/, '')
  const headers = storeHeaders(env)
  if (!url || !Object.keys(headers).length) return null
  const door = async (path, init) => {
    const r = await fetch(`${url}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...headers }, signal: AbortSignal.timeout(15_000) })
    if (!r.ok) throw new Error(`vectors ${r.status} on ${path.split('/').slice(0, 2).join('/')}: ${(await r.text()).slice(0, 200)}`)
    return r.json()
  }
  return {
    put: (record) => door('/vectors', { method: 'POST', body: JSON.stringify(record) }),
    drop: (id) => door(`/vectors/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    search: async (collection, query, k = 12) => (await door('/vectors/search', { method: 'POST', body: JSON.stringify({ collection, query, k }) }))?.results ?? [],
  }
}

/** The graph's doors with this element's own key: `learn(graph)` — insert, `ask(body)` — query. */
export function graphFor(env) {
  const url = String(env.GRAPH_URL ?? '').trim().replace(/\/+$/, '')
  const headers = storeHeaders(env)
  const door = async (name, body) => {
    if (!url) throw new Error('GRAPH_URL is empty — the node installer writes the graph element\'s address')
    const r = await fetch(`${url}/api/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    })
    const text = await r.text()
    if (!r.ok) throw new Error(`graph ${r.status} on ${name}: ${text.slice(0, 300)}`)
    return JSON.parse(text)
  }
  // 1011-12: everything of these marks goes; a graph element older than this door says 404, and the debt waits (`lib/engine/erase.mjs`)
  return { learn: (graph) => door('graph-insert', graph), ask: (body) => door('graph-query', body), forget: (body) => door('graph-forget', body) }
}

/** 912-7: the storage's doors with this element's own key for an artifact's pictures — `put(bytes, name, type)` → the storage's id
 *  (the default visibility: only this element's key reads it back; `private` would be unreadable even by it — measured 912-7) and
 *  `drop(id)`; 971-4: `get(id)` → its bytes (a matter's cover for its card). null — no data layer on this computer.
 *  @returns {{ put: (bytes: Buffer, name: string, type: string) => Promise<string>, drop: (id: string) => Promise<boolean>, get: (id: string) => Promise<Buffer> } | null} */
export function storageFor(env) {
  const url = String(env.REMOTE_DATA_URL ?? '').trim().replace(/\/+$/, '')
  const headers = storeHeaders(env)
  if (!url || !Object.keys(headers).length) return null
  return {
    put: async (bytes, name, type) => {
      const form = new FormData()
      form.append('file', new Blob([bytes], { type }), name)
      const r = await fetch(`${url}/media/upload`, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(60_000) })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.item?.id) throw new Error(`storage ${r.status}: ${String(j?.error ?? 'no id').slice(0, 200)}`)
      return String(j.item.id)
    },
    drop: async (id) => {
      const r = await fetch(`${url}/media/${encodeURIComponent(id)}`, { method: 'DELETE', headers, signal: AbortSignal.timeout(15_000) })
      return r.ok || r.status === 404 // it is gone already
    },
    // 971-4: a matter's cover read back for its card — the bytes, or throws
    get: async (id) => {
      const r = await fetch(`${url}/media/${encodeURIComponent(id)}/file`, { headers, signal: AbortSignal.timeout(30_000) })
      if (!r.ok) throw new Error(`storage ${r.status} on ${String(id).slice(0, 40)}`)
      return Buffer.from(await r.arrayBuffer())
    },
  }
}
