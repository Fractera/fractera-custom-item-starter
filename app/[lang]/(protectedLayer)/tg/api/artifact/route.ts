// @api a picture of an artifact of the Mini App's Projects, shown only to the element's administrator and the architect
import { NextRequest, NextResponse } from "next/server"
import { dataServiceReady, dataFetch } from "@/lib/fractera/data-service"
import { adminOfMiniApp } from "../../_libs/admin-only"
import { artifactMedia } from "../../_libs/threads"

// THE PICTURES OF AN ARTIFACT (node step 912-7; Roma, Telegram 3614: «в комплекте ты сделаешь Марк Даун артефакт с возможностью установки
// изображения»). GET ?media=<the storage's id> → the picture. An artifact's picture is the person's own data (a photo of a broken drawer, a
// scan): it lives in this element's storage with the storage's default visibility — the only one the element's own key reads back
// (measured 912-7: `private` is unreadable even by its owner) — and it is shown HERE only: the door is locked like every door of the
// Mini App (the admin role and the architect), it serves only a picture an artifact holds (`tg_artifact_media`), and the element's open
// route `/api/media/<id>/file` refuses exactly these. Kept by the person's browser only (private), never by a shared cache.
export const dynamic = "force-dynamic"

const MEDIA_ID = /^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/
const PICTURE = /^image\/(png|jpeg|webp|gif)$/

export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return new NextResponse(null, { status: who, headers: { "Cache-Control": "no-store" } })
  const media = req.nextUrl.searchParams.get("media") ?? ""
  if (!MEDIA_ID.test(media)) return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } })
  try {
    if (!(await artifactMedia(media))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
    if (!dataServiceReady()) return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
    const res = await dataFetch(`/media/${encodeURIComponent(media)}/file`)
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    if (!res.ok || !PICTURE.test(type)) return new NextResponse(null, { status: res.ok ? 415 : res.status, headers: { "Cache-Control": "no-store" } })
    return new NextResponse(await res.arrayBuffer(), {
      headers: { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    })
  } catch (err) {
    console.error("[tg] an artifact's picture is not read:", err)
    return new NextResponse(null, { status: 502, headers: { "Cache-Control": "no-store" } })
  }
}
