// @api The core finds a matter or proposes one in these Projects
import { NextRequest, NextResponse } from "next/server"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { needNodeKey, nodeCaller, NO_STORE } from "@/lib/node-key"
import { db } from "@/lib/db"
import { accountMoved } from "@/lib/browser/moved.mjs"
import { browserDoors } from "@/lib/browser/neighbour"
import { graphFor } from "@/lib/projects/store.mjs"
import { readItems, treeDir } from "@/app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs"
import { personLang } from "@/lib/cron/telegram"
import { handle } from "./hq.mjs"

// DOOR hq — made by `npm run door:add` (node step 548-16). The other elements of the node call it on the machine's loopback
// (http://127.0.0.1:<port>/api/hq) with the header X-Node-Key — their code through `neighbourFetch` (lib/neighbour.mjs); the gate
// of proxy.ts lets the loopback through, the key decides here and names the caller (818-7). The work is `handle()` in ./hq.mjs —
// this file only checks the key and turns JSON in and out.
export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  const caller = nodeCaller(req.headers.get("x-node-key"))
  if (!caller) return needNodeKey()
  let input: unknown
  try { input = await req.json() } catch {
    return NextResponse.json({ error: "bad_request", reason: "the body must be JSON" }, { status: 400, headers: NO_STORE })
  }
  // 974-3: this element's tables, its graph (find by meaning) and the map of its Projects — the groups and their items, as lines
  const sql = async (text: string, params: unknown[] = []): Promise<Record<string, unknown>[]> =>
    /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Record<string, unknown>[]) : (await db.prepare(text).run(...params), [])
  const map = () => {
    const root = process.cwd()
    const lang = personLang() === "ru" ? "ru" : "en"
    const catalog = JSON.parse(readFileSync(join(root, "app", "[lang]", "(protectedLayer)", "tg", "_data", "projects.json"), "utf8")) as { sections?: { slug: string; groups?: { slug: string }[] }[] }
    const out: Record<string, Array<[string, string]>> = {}
    for (const section of catalog.sections ?? []) for (const g of section.groups ?? []) {
      out[g.slug] = (readItems(treeDir(root), section.slug, g.slug) as { slug: string; title: Record<string, string> }[]).map((it) => [it.slug, it.title[lang] ?? it.title.en])
    }
    return out
  }
  const { status, body } = await handle(input, caller, { sql, ask: graphFor(process.env).ask, map, moved: () => accountMoved(browserDoors) })
  return NextResponse.json(body, { status, headers: NO_STORE })
}
