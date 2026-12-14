"use client"
// @local — the loader of ONE matter's chat for this screen (node step 968-B1; Roma 1151: «чат дела — его единственный источник
// правды», the mock round 2 approved in 1156). It reads the element's chat store through the Mini App's locked door `tg/api/chat`
// (968-A3), ten messages at a time, older ones on «Показать раньше», and hands them to the core's chat tool (`_tools/chat` 1.1.0, taken
// whole): pictures at the bubble's width, the person's bubble on the card colour (the mock's finding: `bg-secondary` melted into the
// Mini App's grey page). Read only: the law (CLAUDE.md §3) forbids a new path that pastes a matter's words into the face, so the input
// comes with the matter's executor (968-B3); until then the person writes through «Перейти в чат».
// 🔒 A file part's `storage:<id>` never reaches the browser: its picture is read at the part's address through `tg/api/chat/file`.

import { useCallback, useEffect, useState } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatAttachment, ChatMessage } from "@/_tools/chat/types/chat"
import { Button } from "@/components/ui/button"
import type { TreeUi } from "./ui.i18n"

type Part = { type: string; text?: string; url?: string; mediaType?: string; filename?: string }
type Stored = { id: string; role: string; parts: Part[]; metadata?: { at?: number; author?: string } }
type Page = { ok?: boolean; messages?: Stored[]; before?: boolean }
export type MatterChatState = "loading" | "empty" | "ready" | "failed"

const PAGE = 10
const KIND = (mediaType = ""): "image" | "video" | "audio" | "document" =>
  mediaType.startsWith("image/") ? "image" : mediaType.startsWith("video/") ? "video" : mediaType.startsWith("audio/") ? "audio" : "document"

/** Who wrote it, in the person's words — the store's closed list of authors (968-A2). */
function whoOf(author: string | undefined, who: TreeUi["chat"]["who"]): string {
  if (!author) return ""
  if (author.startsWith("person:")) return who.you
  if (author.startsWith("party:")) return who.party.replace("{name}", author.slice("party:".length))
  return (who as Record<string, string>)[author] ?? author
}

/** A kept `UIMessage` → the chat tool's message: its text parts, its files at their part's address, who and when. */
export function toChatMessage(m: Stored, lang: string, ui: TreeUi["chat"]): ChatMessage {
  const files: ChatAttachment[] = m.parts.flatMap((p, idx) => p.type !== "file" ? [] : [{
    kind: KIND(p.mediaType),
    url: p.url?.startsWith("storage:") ? `/${lang}/tg/api/chat/file?message=${encodeURIComponent(m.id)}&idx=${idx}` : p.url,
    mediaType: p.mediaType,
    name: p.filename,
  }])
  const at = m.metadata?.at
  return {
    id: m.id,
    from: m.role === "user" ? "user" : "assistant",
    text: m.parts.filter((p) => p.type === "text" && p.text).map((p) => p.text).join("\n") || null,
    who: whoOf(m.metadata?.author, ui.who) || null,
    at: at ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(at)) : null,
    attachments: files,
  }
}

export function TgMatterChat({ lang, chat, ui, onState }: {
  lang: string; chat: string; ui: TreeUi["chat"]; onState: (s: MatterChatState) => void
}) {
  const [rows, setRows] = useState<Stored[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)

  const page = useCallback(async (before?: string): Promise<Page | null> => {
    const q = new URLSearchParams({ chat, limit: String(PAGE) })
    if (before) q.set("before", before)
    const r = await fetch(`/${lang}/tg/api/chat?${q}`, { cache: "no-store" }).catch(() => null)
    if (!r) return null
    if (r.status === 404) return { ok: true, messages: [], before: false }
    return r.ok ? ((await r.json()) as Page) : null
  }, [lang, chat])

  useEffect(() => {
    let live = true
    onState("loading")
    void page().then((p) => {
      if (!live) return
      if (!p?.ok) { onState("failed"); return }
      const list = p.messages ?? []
      setRows(list)
      setMore(Boolean(p.before))
      onState(list.length ? "ready" : "empty")
    })
    return () => { live = false }
  }, [page, onState])

  const earlier = useCallback(async () => {
    if (!rows.length) return
    setBusy(true)
    const p = await page(rows[0].id)
    setBusy(false)
    if (!p?.ok) return
    setRows((now) => [...(p.messages ?? []).filter((m) => !now.some((n) => n.id === m.id)), ...now])
    setMore(Boolean(p.before))
  }, [rows, page])

  if (!rows.length) return null
  return (
    // the page scrolls, not a box inside it (the mock r1): ten messages read top to bottom, the newest last, «Шаги» under them
    <Chat
      messages={rows.map((m) => toChatMessage(m, lang, ui))}
      photos="large"
      top={more ? (
        <Button className="self-center" data-block="tg-matter-chat-earlier" disabled={busy} onClick={() => void earlier()} size="sm" type="button" variant="outline">
          {busy ? ui.loading : ui.earlier}
        </Button>
      ) : null}
      ui={ui}
      userClassName="group-[.is-user]:bg-[var(--tg-card)]"
    />
  )
}
