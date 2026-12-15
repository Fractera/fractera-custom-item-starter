import { artifactPage, coverPicture } from '@/lib/artifacts/public'
import { widePng } from '@/lib/covers/wide.mjs'

// The cover of a public artifact's page, two to one (node step 975; Roma, Telegram 1536): its matter's drawn cover in a wider room — by
// functions, no model. A private artifact, or one whose matter has no drawing yet — 404: the page then simply has no cover.
// 🔒 `private, no-cache`: the artifact can be closed again, so no shared cache keeps its picture.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}
export async function GET(_req: Request, ctx: { params: Promise<{ lang: string; id: string }> }) {
  const page = await artifactPage((await ctx.params).id)
  const png = page?.open ? await coverPicture(page.artifact.id) : null
  if (!png) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(await widePng(png)), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, no-cache' } })
}
