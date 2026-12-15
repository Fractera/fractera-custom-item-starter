// THE CONTENTS OF AN ARTIFACT (node step 975) — the sections of its text and their parts, as the site's own contents take them. The list and
// the addresses come from the tool that draws the text (`headingsOf`), so a line of the contents always has its heading; a kind that is not
// text (a drawing, a table of its own) has none. Pure: the server's page and the owner's screens read the same.
import { headingsOf } from "@/_tools/artifact-markdown/types/artifact-markdown"
import type { TocItem } from "@/lib/content/page-items"

export function contentsOf(artifact: { tool: string; body: string }): TocItem[] {
  if (artifact.tool !== "artifact-markdown") return []
  const out: TocItem[] = []
  for (const h of headingsOf(artifact.body)) {
    if (h.level === 2) out.push({ id: h.id, text: h.text, children: [] })
    else out.at(-1)?.children?.push({ id: h.id, text: h.text })
  }
  return out
}
