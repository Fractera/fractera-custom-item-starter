import "server-only"
import { db } from "@/lib/db"
import { artifactPages, fileIdOf, filePageOf } from "@/lib/design/pages.mjs"
import { listArtifacts } from "@/lib/projects/artifacts.mjs"
import { getNode } from "@/lib/projects/threads.mjs"

// A PROJECT FILE'S DESIGN, NAMED BY THIS ELEMENT'S OWN TREE (core step 950-8). The core keeps a file's sets and, for each member, the id
// of the artifact its prototype became; the core never reads the projects store. This door's server reads it — `lib/db`, the same
// executor the Mini App's Projects use — and adds the file's title and page and each artifact's page; the rule is pure in
// `lib/design/pages.mjs`. Reading only: the studio never writes the tree. A tree that is not there yet (no Projects used) names nothing.

type Row = Record<string, unknown>
type FileNode = { id: string; kind: string; title: string; project: string }

const sql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

async function nodeOf(id: string): Promise<FileNode | null> {
  try {
    const n = (await getNode(sql, id)) as FileNode | null
    return n && n.kind === "file" ? n : null
  } catch {
    return null
  }
}

/** A set's answer of the core for `file:<id>` with the file (its title and page) and each member's artifact page. */
export async function withFilePages(lang: string, body: Row): Promise<Row> {
  const id = fileIdOf(body.target)
  if (!id) return body
  const node = await nodeOf(id)
  const arts = node ? ((await listArtifacts(sql, id).catch(() => [])) as Row[]) : []
  const pageOf = artifactPages(node, arts, lang)
  const members = (Array.isArray(body.members) ? body.members : []) as Row[]
  return { ...body, file: { id, title: node?.title ?? null, page: filePageOf(node, lang) }, members: members.map((m) => ({ ...m, page: pageOf(m.artifact) })) }
}

/** The core's list of targets with each file's title from the tree — the studio lists files by their names. */
export async function withFileTitles(lang: string, targets: unknown): Promise<Row[]> {
  const list = (Array.isArray(targets) ? targets : []) as Row[]
  const out: Row[] = []
  for (const t of list) {
    const id = fileIdOf(t.target)
    const node = id ? await nodeOf(id) : null
    out.push(id ? { ...t, title: node?.title ?? t.title ?? null, page: filePageOf(node, lang) } : t)
  }
  return out
}
