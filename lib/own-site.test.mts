// 922-1: the element on the zone's own name calls itself by the zone (fractera.ai, 2026-12-07). Run: node lib/own-site.test.mts
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { ownSiteUrl } from "./own-site.ts"

let failed = 0
const check = (name: string, ok: boolean) => { console.log(`${ok ? "ok  " : "FAIL"} ${name}`); if (!ok) failed++ }
const base = mkdtempSync(join(tmpdir(), "own-site-"))
const url = (id: string, domain: object | null) => {
  const dir = join(base, "services", id)
  mkdirSync(dir, { recursive: true })
  const file = join(base, `domain-${id}-${Math.random().toString(36).slice(2)}.json`)
  if (domain) writeFileSync(file, JSON.stringify(domain))
  process.env.SERVICE_DATA_DIR = dir
  process.env.NODE_DOMAIN_FILE = domain ? file : ""
  return ownSiteUrl()
}
try {
  check("apex root → the zone", url("root", { zone: "fractera.ai", apex: "root", service: "http://localhost:24680" }) === "https://fractera.ai")
  check("another element on that node → <id>.<zone> (negative control)", url("shop", { zone: "fractera.ai", apex: "root" }) === "https://shop.fractera.ai")
  check("a server's file before 922 (service = the id, no apex) → the zone", url("root", { zone: "fractera.ai", service: "root" }) === "https://fractera.ai")
  check("a home file before 922 (service = a URL, no apex) → <id>.<zone> as before", url("root", { zone: "x.com", service: "http://localhost:24680" }) === "https://root.x.com")
  check("apex null (the core holds the zone) → <id>.<zone>", url("root", { zone: "x.com", apex: null }) === "https://root.x.com")
  check("no own domain → null (the project's url stays)", url("root", null) === null)
} finally { rmSync(base, { recursive: true, force: true }) }
console.log(failed ? `===OWN_SITE_FAILED=== ${failed}` : "===OWN_SITE_OK===")
process.exit(failed ? 1 : 0)
