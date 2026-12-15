import { artifactPage, machineText } from '@/lib/artifacts/public'

// A public artifact as Markdown, for a machine (node step 968-G1a-1). A private one answers 404, as if there were none.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}
export async function GET(_req: Request, ctx: { params: Promise<{ lang: string; id: string }> }) {
  const { id, lang } = await ctx.params
  const page = await artifactPage(id)
  if (!page?.open) return new Response('Not found', { status: 404 })
  return new Response(machineText(page.artifact, page.artifact.lang ?? lang), { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'private, no-cache' } })
}
