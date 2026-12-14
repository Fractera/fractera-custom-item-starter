// THE CHAT STORE ON THE SERVER (node step 968-A3): the executor over this element's database (`lib/db`, the data element or the local
// file — the same two roads as every table) and the file of a chat's part, streamed from «Хранилище» with this element's own key. Used by
// the core's doors (`app/api/chat`, this element's own key) and the Mini App's (`tg/api/chat`, its admin).
// 🔒 A file is served only when the chat store holds it at that part's address — never any storage id a caller names (912-7: the open
// media route serves anyone with an id, so it refuses chat files too). Only pictures, video, voice and PDF, with nosniff: a stored
// HTML file is never served as a page.
import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { dataFetch, dataServiceReady } from "@/lib/fractera/data-service"
import { fileAt, isId } from "./store.mjs"

type Row = Record<string, unknown>

/** `sql(text, params) → rows` over the server's database — the executor `lib/chat/store.mjs` takes. */
export const chatSql = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  /^\s*(select|with|pragma)\b/i.test(text) ? ((await db.prepare(text).all(...params)) as Row[]) : (await db.prepare(text).run(...params), [])

const NO_STORE = { "Cache-Control": "no-store" }
const SERVED = /^(image\/(png|jpeg|webp|gif)|video\/(mp4|quicktime|webm)|audio\/(ogg|mpeg|mp4|webm|wav|x-m4a)|application\/pdf)$/

/** The file of a part — `?message=<id>&idx=<n>` — with Range passed through for video and voice. */
export async function chatFileResponse(params: URLSearchParams, range: string | null): Promise<NextResponse> {
  const message = params.get("message") ?? ""
  const idx = Number(params.get("idx"))
  if (!isId(message) || !Number.isSafeInteger(idx) || idx < 0) return new NextResponse(null, { status: 400, headers: NO_STORE })
  try {
    const file = (await fileAt(chatSql, message, idx)) as { storageId: string } | null
    if (!file) return new NextResponse(null, { status: 404, headers: NO_STORE })
    if (!dataServiceReady()) return new NextResponse(null, { status: 503, headers: NO_STORE })
    const res = await dataFetch(`/media/${encodeURIComponent(file.storageId)}/file`, range ? { headers: { Range: range } } : undefined)
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
    if (!res.ok || !SERVED.test(type)) return new NextResponse(null, { status: res.ok ? 415 : res.status, headers: NO_STORE })
    const headers: Record<string, string> = { "Content-Type": type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }
    for (const h of ["content-range", "accept-ranges", "content-length"]) { const v = res.headers.get(h); if (v) headers[h] = v }
    return new NextResponse(res.body, { status: res.status, headers })
  } catch (err) {
    console.error("[chat] a file of a chat is not read:", err)
    return new NextResponse(null, { status: 502, headers: NO_STORE })
  }
}
