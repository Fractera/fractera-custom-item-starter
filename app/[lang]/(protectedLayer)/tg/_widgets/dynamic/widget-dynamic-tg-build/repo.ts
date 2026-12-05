import "server-only"
import { readFileSync } from "node:fs"
import { join } from "node:path"

// The GitHub repository of this element for «Строительство» (core step 910-7; Roma, Telegram 3488: «Там же … кнопкой GitHub»). The core
// keeps the link in the element's OWN data — `$SERVICE_DATA_DIR/github/state.json`, written by its GitHub page and `npm run github:self`
// (on a server the folder is the element's by its ACL). Only the repository and the last push are read — the key next to it never.

export type Repo = { repo: string; pushedAt: string | null }

const REPO = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/

export function readRepo(): Repo | null {
  const dir = process.env.SERVICE_DATA_DIR?.trim()
  if (!dir) return null
  try {
    const s = JSON.parse(readFileSync(join(dir, "github", "state.json"), "utf8")) as { repo?: unknown; lastPushedAt?: unknown }
    const repo = typeof s.repo === "string" ? s.repo.trim() : ""
    if (!REPO.test(repo)) return null
    return { repo, pushedAt: typeof s.lastPushedAt === "string" ? s.lastPushedAt.slice(0, 10) : null }
  } catch {
    return null
  }
}
