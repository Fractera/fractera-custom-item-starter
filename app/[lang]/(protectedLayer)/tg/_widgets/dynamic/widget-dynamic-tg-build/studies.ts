import "server-only"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { elementRoot } from "@/lib/page-tree"

// The studies of this element for the tab «Реверс-инжиниринг» of «Строительство» (core step 910-7; Roma, Telegram 3488): the folders of
// its own `study/` (out of git, made by the study pass — skill `product-clone`). The same discipline as the core's door
// `/api/node/studies`: nothing of the studied product is shown — the site's name, the date of the folder and the counts of REA's
// ledger, never a record, a captured page or a script (the agent's own `notes.md` stays the agent's). Read at render, nothing kept.

export type Study = { folder: string; site: string; date: string | null; total: number; verified: number; open: number }

/** The newest studies first; a big list stops at `MAX` (the person reads the newest; the rest are in the core's panel). */
const MAX = 30

function ledger(file: string): { total: number; verified: number; open: number } {
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>
    const n = (raw.normalized_result ?? raw) as { summary?: Record<string, unknown>; obligations?: unknown }
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0)
    const total = num(n.summary?.total) || (Array.isArray(n.obligations) ? n.obligations.length : 0)
    return { total, verified: num(n.summary?.verified), open: num(n.summary?.required_open) }
  } catch {
    return { total: 0, verified: 0, open: 0 }
  }
}

export function readStudies(): Study[] {
  const root = join(elementRoot(), "study")
  let folders: string[] = []
  try {
    folders = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith(".")).map((d) => d.name)
  } catch {
    return []
  }
  return folders.sort().reverse().slice(0, MAX).map((folder) => {
    const m = /^(\d{4}-\d{2}-\d{2})-(.+)$/.exec(folder)
    return { folder, site: m ? m[2] : folder, date: m ? m[1] : null, ...ledger(join(root, folder, "ledger.json")) }
  })
}
