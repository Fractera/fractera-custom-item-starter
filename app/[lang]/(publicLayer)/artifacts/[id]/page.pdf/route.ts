import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { artifactPage, artifactPath } from '@/lib/artifacts/public'
import { pdfFileName, pdfKeep } from '@/lib/artifacts/pdf.mjs'
import { coreUrlOf } from '@/lib/neighbour.mjs'
import { ownId } from '@/lib/own-id'
import { artifactPageUi } from '../../_libs/artifact-page.i18n'

// THE PDF OF A PUBLIC ARTIFACT (node step 976; Roma, Telegram 1538: «скачать PDF, PDF должен возвращать PDF страницу с дизайном»; 1551:
// «формате A4 то есть по сути копия широкой версии»). This element has no browser; the node's printer (`/api/node/print`, its own key)
// prints THIS page — A4 sheets with its wide version and its design — and the sheet is kept beside the element's data until the words or
// the picture of the artifact change (`pdfKeep`). A private artifact — 404, as everything of it; no search engine keeps the sheet.
// 🔒 No segment config, so the handler runs on every request: the sheet's only keeper is its file (`pdfKeep`), and a failure (501 before
// the printer, 503 when it is busy) is never kept. ✗ paid in 976: `revalidate = 300` kept the first 501 after a core build for five
// minutes. Not `force-dynamic` — a GET handler with no config is already dynamic, and the guard keeps the public layer free of that word.

const said = (status: number, words: string) => new Response(words, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

export async function GET(_req: Request, ctx: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await ctx.params
  const page = await artifactPage(id)
  if (!page?.open) return new Response('Not found', { status: 404 })
  const a = page.artifact
  const home = a.lang ?? lang
  const ui = artifactPageUi(home)
  const dir = process.env.SERVICE_DATA_DIR ? join(process.env.SERVICE_DATA_DIR, 'artifact-pdf') : null
  const file = pdfKeep(a)
  let pdf = dir ? await readFile(join(dir, file)).catch(() => null) : null
  if (!pdf) {
    const core = coreUrlOf(process.env)
    const key = process.env.SETTINGS_SECRET?.trim()
    const from = ownId()
    if (!core || !key || !from) return said(503, ui.pdfFailed)
    const r = await fetch(`${core}/api/node/print`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key },
      body: JSON.stringify({ from, path: `/${home}${artifactPath(a.id)}` }), signal: AbortSignal.timeout(150_000),
    }).catch(() => null)
    // a node before the printer has no such door: said so, never a blank file
    if (r?.status === 404) return said(501, ui.pdfOld)
    if (!r?.ok || !(r.headers.get('content-type') ?? '').startsWith('application/pdf')) {
      console.error(`[artifacts] the PDF of ${a.id} was not printed: the core answered ${r?.status ?? 'nothing'}`)
      return said(503, ui.pdfFailed)
    }
    pdf = Buffer.from(await r.arrayBuffer())
    if (dir) {
      try {
        await mkdir(dir, { recursive: true })
        await writeFile(join(dir, file), pdf)
        // the older sheets of this artifact leave with the new one
        for (const old of await readdir(dir)) if (old.startsWith(`${a.id}-`) && old !== file) await rm(join(dir, old), { force: true })
      } catch (err) { console.error(`[artifacts] the PDF of ${a.id} is served but not kept:`, err) }
    }
  }
  const name = pdfFileName(a)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${name.ascii}"; filename*=UTF-8''${name.utf8}`, 'Cache-Control': 'private, no-cache', 'X-Robots-Tag': 'noindex' },
  })
}
