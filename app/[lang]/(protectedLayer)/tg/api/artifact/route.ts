// @api a picture of an artifact or a photo or video of a step of the Mini App's Projects, shown only to the element's administrator and the architect
import { NextRequest, NextResponse } from "next/server"
import { dataServiceReady, dataFetch } from "@/lib/fractera/data-service"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { artifactMedia, stepMedia } from "../../_libs/threads"

// THE PICTURES OF AN ARTIFACT (node step 912-7; Roma, Telegram 3614: «в комплекте ты сделаешь Марк Даун артефакт с возможностью установки
// изображения»). GET ?media=<the storage's id> → the picture. An artifact's picture is the person's own data (a photo of a broken drawer, a
// scan): it lives in this element's storage with the storage's default visibility — the only one the element's own key reads back
// (measured 912-7: `private` is unreadable even by its owner) — and it is shown HERE only: the door is locked like every door of the
// Mini App (the admin role and the architect), it serves only a picture an artifact holds (`tg_artifact_media`), and the element's open
// route `/api/media/<id>/file` refuses exactly these. Kept by the person's browser only (private), never by a shared cache.
// 916 (Roma, Telegram 3994): a step's photo or video (`tg_event_media`) the same way; a video is served by byte ranges — the phone's
// WebView (iOS above all) plays only what answers `Range` with 206.
export const dynamic = "force-dynamic"

const MEDIA_ID = /^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/
const PICTURE = /^image\/(png|jpeg|webp|gif)$/
const VIDEO = /^video\/(mp4|quicktime|webm)$/

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return new NextResponse(null, { status: who, headers: { "Cache-Control": "no-store" } })
  const media = req.nextUrl.searchParams.get("media") ?? ""
  if (!MEDIA_ID.test(media)) return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } })
  try {
    const step = (await artifactMedia(media)) ? null : await stepMedia(media)
    if (!step && !(await artifactMedia(media))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
    if (!dataServiceReady()) return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
    const range = step?.startsWith("video/") ? req.headers.get("range") : null
    const res = await dataFetch(`/media/${encodeURIComponent(media)}/file`, range ? { headers: { Range: range } } : undefined)
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    const allowed = PICTURE.test(type) || (Boolean(step) && VIDEO.test(type))
    if (!res.ok || !allowed) return new NextResponse(null, { status: res.ok ? 415 : res.status, headers: { "Cache-Control": "no-store" } })
    const headers: Record<string, string> = { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }
    for (const h of ["content-range", "accept-ranges", "content-length"]) { const v = res.headers.get(h); if (v) headers[h] = v }
    return new NextResponse(res.body, { status: res.status, headers })
  } catch (err) {
    console.error("[tg] an artifact's picture is not read:", err)
    return new NextResponse(null, { status: 502, headers: { "Cache-Control": "no-store" } })
  }
}
