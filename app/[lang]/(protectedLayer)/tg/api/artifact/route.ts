// @api an artifact of the Mini App's Projects and its pictures for the element's administrator and the architect; POST opens its page to everybody or closes it
import { NextRequest, NextResponse } from "next/server"
import { refreshArtifact } from "@/lib/artifacts/public"
import { dataServiceReady, dataFetch } from "@/lib/fractera/data-service"
import { isId } from "@/lib/projects/threads.mjs"
import { adminOfMiniApp, fromOwnPage } from "../../_libs/admin-only"
import { artifactMedia, cardPhoto, coverForArtifact, coverMedia, ownArtifact, publishArtifact, stepMedia } from "../../_libs/threads"

// THE PICTURES OF AN ARTIFACT (node step 912-7; Roma, Telegram 3614: «в комплекте ты сделаешь Марк Даун артефакт с возможностью установки
// изображения»). GET ?media=<the storage's id> → the picture. An artifact's picture is the person's own data (a photo of a broken drawer, a
// scan): it lives in this element's storage with the storage's default visibility — the only one the element's own key reads back
// (measured 912-7: `private` is unreadable even by its owner) — and it is shown HERE only: the door is locked like every door of the
// Mini App (the admin role and the architect), it serves only a picture an artifact holds (`tg_artifact_media`), and the element's open
// route `/api/media/<id>/file` refuses exactly these. Kept by the person's browser only (private), never by a shared cache.
// 916 (Roma, Telegram 3994): a step's photo or video (`tg_event_media`) the same way; a video is served by byte ranges — the phone's
// WebView (iOS above all) plays only what answers `Range` with 206. 971-6: a matter's drawn cover (`tg_node_covers`) the same way — its
// picture at the row's start in the list of matters; the open media route refuses it too. 975: `&wide=1` with a cover's id — the same drawing
// two to one, the cover of the artifact's article on its owner's screens.
// 968-G1a-1 (Roma, Telegram 1288: «кнопка сделать публичным»): GET ?id=<artifact> → the artifact with its body, for its private page on the
// site; POST { id, public } → its page opened to everybody or closed again. 🔒 A PUBLICATION IS THE PERSON'S PRESS: the POST answers only
// a page of this very site (its `Origin`), never a command line — the agent may offer it, it never does it — and the same check keeps a
// foreign site's form away (the Mini App's ticket is a SameSite=None cookie). After the press the page, its card and the maps are drawn
// anew at once, so a closed artifact is gone from them with the next visit.
export const dynamic = "force-dynamic"

const MEDIA_ID = /^[A-Za-z0-9][A-Za-z0-9-]{7,63}$/
const PICTURE = /^image\/(png|jpeg|webp|gif)$/
const VIDEO = /^video\/(mp4|quicktime|webm)$/

const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })


export async function GET(req: NextRequest) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return new NextResponse(null, { status: who, headers: { "Cache-Control": "no-store" } })
  const id = req.nextUrl.searchParams.get("id")
  if (id !== null) {
    if (!isId(id)) return json({ ok: false, error: "bad-id" }, 400)
    try {
      const artifact = await ownArtifact(id)
      return artifact ? json({ ok: true, artifact }) : json({ ok: false, error: "no-artifact" }, 404)
    } catch (err) {
      console.error("[tg] the artifact", id, "is not read:", err)
      return json({ ok: false, error: "no-data" }, 503)
    }
  }
  // 1011-11 (Roma, 2026-12-24, Telegram 4362): `?card=<matter>&v=<of its title and cover>` — the photo of the matter's own card, drawn by the very function that draws it for the bot
  const card = req.nextUrl.searchParams.get("card")
  if (card !== null) {
    if (!isId(card)) return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } })
    try {
      const png = await cardPhoto(card, req.nextUrl.pathname.split("/")[1] || "en")
      return png ? new NextResponse(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable" } }) : new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
    } catch (err) {
      console.error("[tg] the card of", card, "was not drawn:", err)
      return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
    }
  }
  const media = req.nextUrl.searchParams.get("media") ?? ""
  if (!MEDIA_ID.test(media)) return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } })
  try {
    const step = (await artifactMedia(media)) ? null : await stepMedia(media)
    if (!step && !(await artifactMedia(media)) && !(await coverMedia(media))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
    if (!dataServiceReady()) return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
    const range = step?.startsWith("video/") ? req.headers.get("range") : null
    const res = await dataFetch(`/media/${encodeURIComponent(media)}/file`, range ? { headers: { Range: range } } : undefined)
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    const allowed = PICTURE.test(type) || (Boolean(step) && VIDEO.test(type))
    if (!res.ok || !allowed) return new NextResponse(null, { status: res.ok ? 415 : res.status, headers: { "Cache-Control": "no-store" } })
    if (req.nextUrl.searchParams.has("wide") && (await coverMedia(media))) {
      const { widePng } = await import("@/lib/covers/wide.mjs")
      return new NextResponse(new Uint8Array(await widePng(Buffer.from(await res.arrayBuffer()))), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } })
    }
    const headers: Record<string, string> = { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }
    for (const h of ["content-range", "accept-ranges", "content-length"]) { const v = res.headers.get(h); if (v) headers[h] = v }
    return new NextResponse(res.body, { status: res.status, headers })
  } catch (err) {
    console.error("[tg] an artifact's picture is not read:", err)
    return new NextResponse(null, { status: 502, headers: { "Cache-Control": "no-store" } })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ lang: string }> }) {
  const who = await adminOfMiniApp(req)
  if (who !== 200) return json({ ok: false }, who)
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ ok: false, error: "json-only" }, 415)
  if (!fromOwnPage(req)) return json({ ok: false, error: "press-only" }, 403)
  const body = (await req.json().catch(() => null)) as { id?: unknown; public?: unknown } | null
  if (!isId(body?.id) || typeof body?.public !== "boolean") return json({ ok: false, error: "bad-body" }, 400)
  const id = body.id as string
  try {
    const artifact = await publishArtifact(id, body.public, (await params).lang)
    if (!artifact) return json({ ok: false, error: "no-artifact" }, 404)
    refreshArtifact(id)
    // 972-7: the link's picture — asked after the press, never holding its answer
    if (artifact.isPublic) void coverForArtifact(id).catch((err) => console.error("[tg] the cover for the artifact", id, "is not asked:", err))
    return json({ ok: true, isPublic: artifact.isPublic, lang: artifact.lang })
  } catch (err) {
    console.error("[tg] the artifact", id, "is not", body.public ? "opened:" : "closed:", err)
    return json({ ok: false, error: "failed" }, 500)
  }
}
