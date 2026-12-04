// npm run tool:new -- <name> "<the task in one sentence>" [--artifact] [--part <tool id>]… [--new-anyway] — A NEW TOOL OF THIS ELEMENT, BORN
// WITH ITS CARD (node step 735 B2).
//
// The owner of the node, 2026-11-12: «Если подходящее инструментов не существуют, то они их создают». Before 735 a tool was born by
// hand and its card was learnt from three refusals of the guards (version, scope, parts). This command asks first — your map, the
// core's tools and your neighbours' (the same search as parts_find) — and refuses a name when a tool close to the task is already
// there (read it; take it with npm run tool:take, or pass --new-anyway). Then it writes `_tools/tool-<name>/` with a complete card
// (`tool.json`: id, entry, version 1.0.0, scope «any», parts [], the task in both languages) and an empty client entry that declares
// itself (`// @part tool-<name>`), and rebuilds both maps. Model-free: you build the interface, translate the card, commit.
// 912-7: `--artifact` bears an ARTIFACT kind — its card says `"artifact": true` and its entry takes the props every artifact tool takes
// (lib/artifacts/types.ts); the registry the artifact's screen draws by is generated from the cards. `--part <id>` names a tool this
// element already holds (taken with tool:take) as a part of the recipe. The names `artifact-…` belong to the kit's kinds (from the core)
// and are refused, so a kind of yours never collides with one a template release brings (Roma, Telegram 3614: «чтобы конфликта не было»).
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { findParts } from "../lib/parts/parts-find.mjs"
import { nodeTools } from "../lib/parts/node-tools.mjs"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const anyway = args.includes("--new-anyway")
const artifact = args.includes("--artifact")
const partIds = args.flatMap((a, i) => (a === "--part" && args[i + 1] ? [args[i + 1]] : []))
const [rawName, ...taskWords] = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--part")
const fail = (msg) => { console.log(`===TOOL_NEW_REFUSED=== ${msg}`); process.exit(1) }
const name = String(rawName ?? "").replace(/^tool-/, "")
const task = taskWords.join(" ").trim()
if (!/^[a-z0-9][a-z0-9-]*$/.test(name) || task.length < 10) fail('npm run tool:new -- <name in kebab-case> "<the task in one sentence>" [--artifact] [--part <tool id>]… [--new-anyway]')
if (name.startsWith("artifact-")) fail(`the names artifact-… belong to the kit's artifact kinds (from the core) — choose another name${artifact ? ", e.g. code-js or price-table" : ""}`)
const id = `tool-${name}`
const dir = join(ROOT, "_tools", id)
if (existsSync(dir)) fail(`_tools/${id} already exists`)

console.log(`Three questions before a new interface piece (skill use-tools):
  1. How a page's content looks (a hero, prices, questions)? → a section, not a tool.
  2. Bound to this page — reads its data, knows where it stands? → a widget (skill build-widget), not a tool.
  3. A task with its own interface, its material from outside? → a tool. You are bearing one: «${task}».`)

// The node's tools — the core's «any» ones and the neighbours' — read by the core's own index, the one parts_find of a build session uses
// (lib/parts/node-tools.mjs, 736); outside a node only your own map is asked, and that is said.
const { core, node } = await nodeTools(ROOT)
if (!core) console.log("  (the node's core is not known here — only this element's own map was asked; parts_find in your session asks the node)")
// 736 (D16, ✗ 2026-11-13 02:2x live): «tool:new -- image-crop» bore `tool-image-crop` beside the core's tool of the same id — the long task
// sentence diluted the search below its threshold. The same id in the node always refuses; the name alone is searched as well.
const clash = node.find((p) => p.id === id)
if (clash && !anyway) fail(`«${id}» is the id of a tool that already lives in ${clash.where?.owner === "core" ? "the core" : `the element «${clash.where?.owner}»`} — take it (npm run tool:take -- ${id}${clash.where?.owner && clash.where.owner !== "core" ? ` --from ${clash.where.owner}` : ""}), make a taken copy yours (npm run tool:own), or give your new tool another name`)
const seen = new Map()
for (const q of [name.replace(/-/g, " "), `${name.replace(/-/g, " ")} ${task}`])
  for (const p of (await findParts(ROOT, { query: q, kinds: ["tool"], node })).parts) if (!seen.has(p.id)) seen.set(p.id, p)
const found = [...seen.values()]
if (found.length && !anyway) {
  for (const p of found.slice(0, 3)) {
    const where = p.where?.owner === "self" ? "yours — it is in this repository" : `in ${p.where?.owner === "core" ? "the core" : `the element «${p.where?.owner}»`}: npm run tool:take -- ${p.toolId ?? p.id}${p.where?.owner && p.where.owner !== "core" ? ` --from ${p.where.owner}` : ""}`
    console.log(`  · ${p.toolId ?? p.id} v${p.version ?? "?"} — ${p.what?.en ?? ""} (${where})`)
  }
  fail(`a tool close to this task already exists (above) — take it, or make a taken copy yours (npm run tool:own); bear a new one only after reading them: --new-anyway${artifact ? ". An artifact kind may hold a found tool as its part: take it, then bear the kind with --part <its id> --new-anyway" : ""}`)
}

const words = name.replace(/-/g, " ")
const title = words.charAt(0).toUpperCase() + words.slice(1)
const entry = `client/${name}.client.tsx`
// --part: a tool this element already holds — its id and version from this element's own map (take it first)
const ownMap = (() => { try { return JSON.parse(readFileSync(join(ROOT, "lib", "parts", "PARTS.json"), "utf8")).parts ?? [] } catch { return [] } })()
const parts = partIds.map((p) => {
  const held = ownMap.find((x) => x.kind === "tool" && (x.id === p || x.id === `tool-${p.replace(/^tool-/, "")}`))
  if (!held) fail(`--part «${p}»: this element does not hold it — npm run tool:take -- ${p.replace(/^tool-/, "")} first, then npm run build:parts-map`)
  return { id: held.id, version: held.version }
})
const card = {
  id, entry, version: "1.0.0", parts, scope: "any", ...(artifact ? { artifact: true } : {}), needs: artifact ? ["browser"] : [], npmDeps: [], usedBy: [],
  en: { title, what: task, how: "Born by npm run tool:new — say here how a widget uses it (its props, its result) once it is built.", value: task },
  ru: { title, what: task, how: "Рождён командой npm run tool:new — напишите здесь, как виджет им пользуется (свойства, результат), когда он построен.", value: task },
  words: { en: [words, task], ru: [words, task] },
}
const pascal = name.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("")
mkdirSync(join(dir, "client"), { recursive: true })
writeFileSync(join(dir, "tool.json"), JSON.stringify(card, null, 2) + "\n")
const fn = /^[A-Z]/.test(pascal) ? pascal : `Tool${pascal}`
writeFileSync(join(dir, entry), artifact ? `"use client"
// @part ${id} — ${task.replace(/\n/g, " ")}
// Born by \`npm run tool:new -- ${name} --artifact\` (node steps 735, 912-7): an ARTIFACT kind — it draws a file's result from its row.
// Its props are the contract of every artifact tool (lib/artifacts/types.ts); \`artifact.body\` is in your own format (Markdown, JSON,
// code…), \`mediaUrl(id)\` gives a picture of your storage. shadcn components and typography only, every container with its data-block
// (skill use-tools). It is code: your element serves it after its next build — say so to the person and ask the build's yes first.
// Its card: ../tool.json — the task, the recipe (its parts), the version.

import type { ArtifactProps } from "@/lib/artifacts/types"

export default function ${fn}({ artifact }: ArtifactProps) {
  return <div data-block="${id}">{artifact.body}</div>
}
` : `"use client"
// @part ${id} — ${task.replace(/\n/g, " ")}
// Born by \`npm run tool:new\` (node step 735): its interface is yours to build — shadcn components and typography only, every container
// with its data-block, its words as a prop from the server (skill use-tools). Its card: ../tool.json — the task, the recipe, the version.

export default function ${fn}(): null {
  return null
}
`)
for (const s of ["build-tools-map.mjs", "build-parts-map.mjs"]) {
  try { execFileSync(process.execPath, [join(ROOT, "scripts", s)], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] }) } catch (e) {
    console.log(String(e.stdout || "") + String(e.stderr || ""))
    fail(`${s} did not pass after the birth — read it above; the folder _tools/${id} stays for you to fix`)
  }
}
console.log(`===TOOL_NEW_OK=== _tools/${id}/ — card tool.json (v1.0.0, scope any, parts [${parts.map((p) => p.id).join(", ")}]${artifact ? ", artifact" : ""}) and the empty entry ${entry}; maps rebuilt${artifact ? `; the registry of artifact kinds holds it — artifacts of it: npm run projects -- artifact <file> "<title>" --tool ${id} --body-file <path>, after the build` : ""}`)
console.log("Next: build its interface; its door if it calls a server (skill use-tools); write the card's en and ru texts in their languages; commit.")
