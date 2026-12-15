import { dataUrl as nodeDataUrl, isRemoteData } from "@/lib/microservices/urls"
// @api stream one stored media file to the visitor
import { storeHeaders } from "@/lib/fractera/data-service"
import { chatSql } from "@/lib/chat/server"
import { withoutMetadata } from "@/lib/artifacts/picture.mjs"
import { isChatFile } from "@/lib/chat/store.mjs"
import { mediaAccess } from "@/lib/projects/artifacts.mjs"
import { isCoverMedia } from "@/lib/projects/covers.mjs"
import { NextRequest, NextResponse } from "next/server"

const DATA_URL    = nodeDataUrl() ?? ""
// 🔒 ИМЯ КЛЮЧА — DATA_SECRET (найдено на живом сайте 2026-08-13). Здесь стояло
// DATA_API_KEY: такой переменной в окружении сервера нет, ключ получался пустым,
// и прокси пересылал в слой данных COOKIE ПОСЕТИТЕЛЯ. У анонимного гостя сессии
// нет — картинка отвечала 401, а оптимизатор поверх неё 400. То есть ни одно
// изображение из хранилища никогда не было видно публике; не всплывало это лишь
// потому, что показывали статические файлы из public/.
// Оба имени приняты: старое могло попасть в чьё-то окружение.
// 654-6: the store key is this element's own ELEMENT_KEY (`storeHeaders`, lib/fractera/store-key.mjs): the storage gives it its own
// files and the node's public ones, never a private file through a page; a visitor's cookie is never passed to a store.

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  // 912-7: a picture of an artifact of the Mini App's Projects is the person's own data — shown only by the Mini App's locked door
  // (`tg/api/artifact`), never by this open route, whoever holds its id. 968-G1a-1: the picture of an artifact whose page the person
  // opened to everybody IS on that public page — served here while it is open, refused again once it is closed, so no shared cache keeps
  // it (`private`, five minutes). A database that does not answer refuses too (never fail open).
  let open = false
  try {
    const held = await mediaAccess(chatSql, id)
    // 968-A3: a file of a conversation is the person's too — only the chat's locked doors (`tg/api/chat/file`, `api/chat/file`) show it.
    // 971-4: so is a matter's drawn cover — its card, its snippet and the Mini App's locked doors show it.
    if (held === "private" || (held === null && ((await isChatFile(chatSql, id)) || (await isCoverMedia(chatSql, id))))) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } })
    open = held === "public"
  } catch {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } })
  }

  const headers: Record<string, string> = storeHeaders()

  try {
    const res = await fetch(`${DATA_URL}/media/${id}/file`, { headers })
    if (!res.ok) return new NextResponse(null, { status: res.status })

    const contentType = res.headers.get("content-type") ?? "application/octet-stream"
    const stored = await res.arrayBuffer()
    // 968-G1a-1: a public artifact's picture goes out without what a camera wrote into it — the place above all
    const buffer = open ? new Uint8Array(await withoutMetadata(stored, contentType)) : stored
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": open ? "private, max-age=300" : "public, max-age=31536000, immutable",
      },
    })
  } catch (e) {
    return new NextResponse(null, { status: 502 })
  }
}
