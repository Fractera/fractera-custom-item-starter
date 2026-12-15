import { artifactPage, coverPicture } from '@/lib/artifacts/public'
import { snippetResponse } from '@/lib/snippet/page-snippet'

// What a messenger shows under a link to a public artifact (node step 968-G1a-1; Roma, Telegram 1295: «красивой с снимок например в ленте
// Telegram который хочется открыть»): its title and description on the left, its own first picture on the right. A private one — 404.
// 🔒 `private, no-cache`: the artifact can be closed again, so no shared cache keeps its words.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}
export async function GET(_req: Request, ctx: { params: Promise<{ lang: string; id: string }> }) {
  const page = await artifactPage((await ctx.params).id)
  if (!page?.open) return new Response('Not found', { status: 404 })
  const a = page.artifact
  return snippetResponse(a.title, a.description, { picture: await coverPicture(a.body), cacheControl: 'private, no-cache' })
}
