// The DESIGN artifact's pure rules (core step 950-5; Roma, Telegram 530: «Пользователь может работать просто над прототипами дизайн
// который будет применять во внешних инструментах … готовые дизайны будут храниться в двух маршрутах … дизайны проектов»). A project
// file's design is DATA — one artifact row of its file — and its body is Markdown in a fixed shape, so the element's store puts its
// pictures into storage exactly as for any artifact:
//
//   <the rules of DESIGN.md, as text>
//   ![Телефон](<picture>)  ![Компьютер](<picture>)
//   ```json tokens        — the design tokens (tokens.json)
//   ```html prototype     — the live prototype: one self-contained HTML page
//
// The prototype is drawn in a frame that can neither read the page that holds it nor send anything anywhere: a sandbox of scripts only
// (never `allow-same-origin` — the frame gets an opaque origin, no cookie, no storage, no `parent.document`) and a policy put first into
// its document that closes every connection. The package for outside tools is the same three parts as files.

export type { ArtifactProps, ArtifactView } from "@/_tools/artifact-markdown/types/artifact-markdown"

/** The frame's sandbox: scripts may run, nothing else — no same origin, no forms, no popups, no navigation of the page. */
export const FRAME_SANDBOX = "allow-scripts"
/** Put first into the prototype's document: no fetch, XHR, WebSocket or beacon, no form posts, no nested frames or workers. */
export const FRAME_CSP = "connect-src 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'"
/** The tokens a sandbox must never carry: each would hand the frame the page's origin or a way out of the frame. */
const ESCAPES = ["allow-same-origin", "allow-top-navigation", "allow-top-navigation-by-user-activation", "allow-popups-to-escape-sandbox", "allow-forms", "allow-modals"]

/** Why a sandbox string is unsafe for a prototype, or null. The tool's own constant passes; the test proves a wrong one is caught. */
export function sandboxProblem(sandbox: string): string | null {
  const tokens = String(sandbox).toLowerCase().split(/\s+/).filter(Boolean)
  const bad = tokens.filter((t) => ESCAPES.includes(t))
  if (bad.length) return `the frame would get ${bad.join(", ")}`
  return tokens.includes("allow-scripts") ? null : "the prototype's scripts would not run"
}

/** The prototype's document as the frame takes it: a doctype (standards mode) and the policy first, before any script of the page. */
export function frameDoc(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">`
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html)
  return doctype ? `${doctype[0]}${meta}${html.slice(doctype[0].length)}` : `<!doctype html>${meta}${html}`
}

export type Design = {
  /** the body without the two fences: the rules and the pictures, drawn by the Markdown part */
  rules: string
  /** the prototype's page, or null when the body has none */
  html: string | null
  /** the tokens as written, and parsed (null when absent or not JSON) */
  tokensText: string | null
  tokens: Record<string, unknown> | null
}

/** A fenced part: its fence, its info words and its text; the closing fence repeats the opening one. */
const FENCE = /^(`{3,}|~{3,})[ \t]*([^\n]*)\n([\s\S]*?)\n\1[ \t]*$/gm

/** The body split into its parts. The first ```html fence (named `prototype` or not) is the page, the first ```json fence named `tokens`
 *  are the tokens; a body without them is still drawn — its rules alone. */
export function designOf(body: string): Design {
  const text = String(body ?? "")
  let html: string | null = null
  let tokensText: string | null = null
  const cut: Array<[number, number]> = []
  for (const m of text.matchAll(FENCE)) {
    const info = m[2].trim().toLowerCase().split(/\s+/)
    if (html === null && info[0] === "html") { html = m[3]; cut.push([m.index, m.index + m[0].length]) }
    else if (tokensText === null && info[0] === "json" && info.includes("tokens")) { tokensText = m[3]; cut.push([m.index, m.index + m[0].length]) }
  }
  let rules = text
  for (const [from, to] of cut.sort((a, b) => b[0] - a[0])) rules = rules.slice(0, from) + rules.slice(to)
  let tokens: Record<string, unknown> | null = null
  if (tokensText !== null) {
    try {
      const v: unknown = JSON.parse(tokensText)
      tokens = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null
    } catch { tokens = null }
  }
  return { rules: rules.replace(/\n{3,}/g, "\n\n").trim(), html, tokensText, tokens }
}

/** The package for outside tools — the files a person takes to Figma, Canva or another builder. */
export function packageFiles(design: Design): Array<{ name: string; type: string; text: string }> {
  const out: Array<{ name: string; type: string; text: string }> = []
  if (design.html) out.push({ name: "prototype.html", type: "text/html", text: design.html })
  if (design.tokensText) out.push({ name: "tokens.json", type: "application/json", text: design.tokens ? `${JSON.stringify(design.tokens, null, 2)}\n` : design.tokensText })
  if (design.rules) out.push({ name: "DESIGN.md", type: "text/markdown", text: `${design.rules}\n` })
  return out
}

/** A fence long enough for the text it holds: one backtick more than the longest run inside (a prototype may show code itself). */
export function fenceFor(text: string): string {
  const longest = Math.max(2, ...Array.from(String(text).matchAll(/`+/g), (m) => m[0].length))
  return "`".repeat(longest + 1)
}

/** The body of a design artifact from its parts — the shape `designOf` reads back (the element's `prototype done --file` writes it). */
export function designBody(parts: { rules: string; pictures: Array<{ words: string; src: string }>; tokens: unknown; html: string }): string {
  const tokens = JSON.stringify(parts.tokens, null, 2)
  const t = fenceFor(tokens)
  const h = fenceFor(parts.html)
  const pictures = parts.pictures.map((p) => `![${p.words.replace(/[[\]]/g, "")}](${p.src})`).join("\n\n")
  return [parts.rules.trim(), pictures, `${t}json tokens\n${tokens}\n${t}`, `${h}html prototype\n${parts.html.trim()}\n${h}`].filter(Boolean).join("\n\n")
}
