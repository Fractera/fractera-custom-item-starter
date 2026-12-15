import { artifactPath, publicArtifacts } from '@/lib/artifacts/public'
import { urlFor } from '@/lib/seo/alternates'
import { artifactPageUi } from '../_libs/artifact-page.i18n'

// The list of the public artifacts as Markdown, for a machine (node step 975): the title, the description and the address of each.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}
export async function GET(_req: Request, ctx: { params: Promise<{ lang: string }> }) {
  const { lang } = await ctx.params
  const ui = artifactPageUi(lang)
  const list = await publicArtifacts(lang)
  const lines = list.length ? list.map((a) => `- [${a.title}](${urlFor(lang, artifactPath(a.id))})${a.description ? ` — ${a.description}` : ''}`) : [ui.listEmpty]
  return new Response([`# ${ui.list}`, '', `> ${ui.listLead}`, '', ...lines].join('\n'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'private, no-cache' } })
}
