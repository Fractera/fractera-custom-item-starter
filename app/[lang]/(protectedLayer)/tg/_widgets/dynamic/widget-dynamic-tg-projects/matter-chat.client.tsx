"use client"
// @local — the loader of ONE matter's chat for this screen (node step 968-B1; Roma 1151: «чат дела — его единственный источник
// правды», the mock round 2 approved in 1156). It reads the element's chat store through the Mini App's locked door `tg/api/chat`
// (968-A3), ten messages at a time, older ones on «Показать раньше», and hands them to the core's chat tool (`_tools/chat` 1.1.0, taken
// whole): pictures at the bubble's width, the person's bubble on the card colour (the mock's finding: `bg-secondary` melted into the
// Mini App's grey page). Read only: the law (CLAUDE.md §3) forbids a new path that pastes a matter's words into the face, so the input
// comes with the matter's executor (968-B3); until then the person writes through «Перейти в чат».
// 968-D2: the branches — the trunk's own talk with its tiles, a branch's own talk with its head and its sub-branches (matter-branches).
// 🔒 A file part's `storage:<id>` never reaches the browser: its picture is read at the part's address through `tg/api/chat/file`.
// 968-B4 (Roma 1209 and 1225, the mock round 3): the talk is a messenger — the chat tool 1.2.0 `look="bubbles"` at `size="large"` (18 px),
// both sides in bubbles with a tail, the time inside, a day line between days; the Mini App's own colours (`--chat-*`, globals.css). The
// Telegram plugin's words for a message with no caption («(photo)» …) are not shown beside its file — talk kept before the writer
// dropped them (core 968-B4-a) still holds them.

import { useCallback, useEffect, useState } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatAttachment, ChatMessage } from "@/_tools/chat/types/chat"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Button } from "@/components/ui/button"
import { TgBranchHead, TgBranchTiles, TgClosedNotice, useBranchHash, useBranchState, type Here, type Tile } from "./matter-branches.client"
import type { TreeUi } from "./ui.i18n"

type Part = { type: string; text?: string; url?: string; mediaType?: string; filename?: string }
type Stored = { id: string; role: string; parts: Part[]; metadata?: { at?: number; author?: string } }
type Page = { ok?: boolean; messages?: Stored[]; before?: boolean }
export type MatterChatState = "loading" | "empty" | "ready" | "failed"

const PAGE = 10
/** The Telegram plugin's words for a message with no caption (telegram 0.0.7, server.ts 799–885) — the same list as the core's writer. */
const PLACEHOLDER = /^\((?:photo|video|video note|voice message|document: [^)\n]*|audio: [^)\n]*|sticker[^)\n]*)\)$/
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
  const said = m.parts.filter((p) => p.type === "text" && p.text).map((p) => p.text).join("\n")
  const when = at ? new Date(at) : null
  return {
    id: m.id,
    // the person on the right; every other voice — the agent, a party relayed by it (Вася), the clock — on the left (the mock r2)
    from: m.metadata?.author?.startsWith("person:") ? "user" : "assistant",
    text: (files.length && PLACEHOLDER.test(said.trim()) ? "" : said) || null,
    who: whoOf(m.metadata?.author, ui.who) || null,
    at: when ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(when) : null,
    // 968-B4: the bubbles' day line and the time inside a bubble
    day: when ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(when) : null,
    time: when ? new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(when) : null,
    attachments: files,
  }
}

export function TgMatterChat({ lang, chat, matter, ui, dialogUi, onState }: {
  lang: string; chat: string; matter: string; ui: TreeUi["chat"]; dialogUi: AppDialogUi; onState: (s: MatterChatState) => void
}) {
  const branch = useBranchHash()
  const [rows, setRows] = useState<Stored[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tiles, setTiles] = useState<Tile[]>([])
  const [here, setHere] = useState<Here | null>(null)
  const [tick, setTick] = useState(0)

  // 968-D2: the trunk's own talk on the matter's level, a branch's own talk inside it (its sub-branches are tiles, never mixed in)
  const page = useCallback(async (before?: string): Promise<Page | null> => {
    const q = new URLSearchParams({ chat, limit: String(PAGE) })
    if (branch) q.set("branch", branch)
    else q.set("trunk", "1")
    if (before) q.set("before", before)
    const r = await fetch(`/${lang}/tg/api/chat?${q}`, { cache: "no-store" }).catch(() => null)
    if (!r) return null
    if (r.status === 404) return { ok: true, messages: [], before: false }
    return r.ok ? ((await r.json()) as Page) : null
  }, [lang, chat, branch])

  useEffect(() => {
    let live = true
    onState("loading")
    const q = new URLSearchParams({ chat, tiles: "1", parent: branch ?? "" })
    void Promise.all([
      page(),
      fetch(`/${lang}/tg/api/chat?${q}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Promise<{ tiles?: Tile[]; here?: Here | null } | null>,
    ]).then(([p, t]) => {
      if (!live) return
      if (!p?.ok) { onState("failed"); return }
      const list = p.messages ?? []
      setRows(list)
      setMore(Boolean(p.before))
      setTiles(t?.tiles ?? [])
      setHere(t?.here ?? null)
      onState(list.length || t?.tiles?.length || t?.here ? "ready" : "empty")
    })
    return () => { live = false }
  }, [page, onState, lang, chat, branch, tick])

  const earlier = useCallback(async () => {
    if (!rows.length) return
    setBusy(true)
    const p = await page(rows[0].id)
    setBusy(false)
    if (!p?.ok) return
    setRows((now) => [...(p.messages ?? []).filter((m) => !now.some((n) => n.id === m.id)), ...now])
    setMore(Boolean(p.before))
  }, [rows, page])

  const state = useBranchState({ lang, chat, ui: ui.branch, dialogUi, onDone: () => setTick((n) => n + 1) })
  if (!rows.length && !tiles.length && !here) return null
  return (
    <div className="flex flex-col gap-4" data-block="tg-matter-chat" data-tg-branch={branch ?? ""}>
      {here ? <TgBranchHead here={here} lang={lang} matter={matter} onClose={() => state.ask(here)} ui={ui.branch} /> : null}
      {here?.state === "closed" ? <TgClosedNotice busy={state.busy} here={here} lang={lang} onReopen={() => void state.reopen(here)} ui={ui.branch} /> : null}
      {state.error && here?.state === "closed" ? <p className="text-[length:var(--fs-small)] text-destructive" data-block="tg-branch-failed">{state.error}</p> : null}
      {/* the page scrolls, not a box inside it (the mock r1): ten messages read top to bottom, the newest last, the tiles under them */}
      <Chat
        bottom={<TgBranchTiles inside={Boolean(here)} lang={lang} tiles={tiles} ui={ui.branch} />}
        messages={rows.map((m) => toChatMessage(m, lang, ui))}
        photos="large"
        top={more ? (
          <Button className="self-center" data-block="tg-matter-chat-earlier" disabled={busy} onClick={() => void earlier()} size="sm" type="button" variant="outline">
            {busy ? ui.loading : ui.earlier}
          </Button>
        ) : null}
        look="bubbles"
        size="large"
        ui={ui}
      />
      {state.dialog}
    </div>
  )
}
