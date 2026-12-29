// @part tg-chat-message — a kept message of a talk as the chat tool draws it (node steps 968-A2, 968-B4, 993-11): its text, its files at their part's address, its keys, its
// card, its quote, who spoke and when. Three screens read a talk: a matter's own, «План» of a day (core step 1006-4) and the mail of a day (1015), so the drawing of one
// message lives here, once. No screen's words in it — they come as `ui`.

import type { ChatAttachment, ChatCard, ChatMessage, ChatQuote, ChatSmall } from "@/_tools/chat/types/chat"
import { settledOf, smallCard } from "@/lib/chat/small-card.mjs"
import { theClock } from "@/lib/clock-window.mjs"

type Part = { type: string; text?: string; url?: string; mediaType?: string; filename?: string; data?: { rows?: { label: string; href: string }[][] } & Partial<ChatCard> & Partial<ChatQuote> }
export type StoredMessage = { id: string; role: string; parts: Part[]; metadata?: { at?: number; author?: string; model?: string; effort?: string; sender?: string; review?: string; matter?: string; ask?: string; note?: boolean; below?: boolean; href?: string; past?: ChatSmall; small?: ChatSmall; settled?: unknown; draft?: { state: string; hash?: string }; build?: { state?: string } } }
/** How a matter shows itself on a small card: its title, its drawn cover, without one the sign of its section (`facesOf`, lib/projects/matter-card.mjs). */
export type MatterFace = { title: string; picture: string | null; sign: string }
/** The words it needs: who wrote (the store's closed list of authors) and whose voice an agent spoke with. */
export type ChatMessageWords = { who: Record<string, string>; voice: Record<string, string> }

/** The Telegram plugin's words for a message with no caption (telegram 0.0.7, server.ts 799–885) — the same list as the core's writer. */
const PLACEHOLDER = /^\((?:photo|video|video note|voice message|document: [^)\n]*|audio: [^)\n]*|sticker[^)\n]*)\)$/
/** 993-11-3: a build's states while it works — its card moves, the talk follows it */
export const AT_WORK = ["building", "waits"]
const KIND = (mediaType = ""): "image" | "video" | "audio" | "document" =>
  mediaType.startsWith("image/") ? "image" : mediaType.startsWith("video/") ? "video" : mediaType.startsWith("audio/") ? "audio" : "document"

/** Who wrote it, in the person's words — the store's closed list of authors (968-A2). */
function whoOf(author: string | undefined, who: ChatMessageWords["who"]): string {
  if (!author) return ""
  if (author.startsWith("person:")) return who.you
  if (author.startsWith("party:")) return who.party.replace("{name}", author.slice("party:".length))
  return who[author] ?? author
}

/** 989-3 (the owner of the node, 2026-12-19, Telegram 2962–2963): who spoke an agent's message — its voice from the store's closed list,
 *  the same words as its first line in Telegram; an agent's reply kept before the voices reads as the HQ's (the store's default). */
function voiceOf(m: StoredMessage, voice: ChatMessageWords["voice"]): string {
  if (m.role !== "assistant") return ""
  const sender = m.metadata?.sender ?? ""
  const kind = sender.startsWith("matter:") ? "matter" : sender
  if (kind && kind in voice) return voice[kind]
  return m.metadata?.author === "agent" ? voice.hq : ""
}

/** Core step 1016 (Roma, 2026-12-26, Telegram 4778, 4779): a message whose question was dealt with stands as the small card of its matter; the store may say the card itself (`small` — the chat of a day). */
function smallOf(m: StoredMessage, lang: string, face: MatterFace | null): ChatSmall | null {
  const settled = settledOf(m.metadata?.settled)
  return m.metadata?.small ?? (settled ? smallCard({ title: "", ...face, at: settled.at, to: settled.to }, { lang }) : null)
}

/** A kept `UIMessage` → the chat tool's message: its text parts, its files at their part's address, who and when. `face` — the matter of this talk, for its small cards. */
export function toChatMessage(m: StoredMessage, lang: string, ui: ChatMessageWords, face: MatterFace | null = null): ChatMessage {
  const files: ChatAttachment[] = m.parts.flatMap((p, idx) => p.type !== "file" ? [] : [{
    kind: KIND(p.mediaType),
    url: p.url?.startsWith("storage:") ? `/${lang}/tg/api/chat/file?message=${encodeURIComponent(m.id)}&idx=${idx}` : p.url,
    mediaType: p.mediaType,
    name: p.filename,
  }])
  const at = m.metadata?.at
  const said = m.parts.filter((p) => p.type === "text" && p.text).map((p) => p.text).join("\n")
  const keys = m.parts.find((p) => p.type === "data-buttons")?.data?.rows ?? []
  const card = (m.parts.find((p) => p.type === "data-card")?.data ?? null) as ChatCard | null
  // 993-11-3: while the build works its card says everything — the order's words come back with its end (the builder's answer)
  const quiet = Boolean(card) && AT_WORK.includes(m.metadata?.build?.state ?? "")
  const clock = theClock(), when = typeof at === "number" ? at : at ? Date.parse(String(at)) : null
  return {
    id: m.id,
    // the person on the right; every other voice — the agent, a party relayed by it (Вася), the clock — on the left (the mock r2)
    from: m.metadata?.author?.startsWith("person:") ? "user" : "assistant",
    text: quiet ? null : (files.length && PLACEHOLDER.test(said.trim()) ? "" : said) || null,
    who: voiceOf(m, ui.voice) || whoOf(m.metadata?.author, ui.who) || null,
    at: when ? clock.say(when, lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null,
    // 968-B4: the bubbles' day line and the time inside a bubble
    day: when ? clock.say(when, lang, { day: "numeric", month: "long" }) : null,
    time: when ? clock.hour(when, lang) : null,
    attachments: files,
    buttons: keys.length ? keys : undefined,
    card: card?.title ? card : null,
    // 1011-11: what happened rather than what was said — a thin line, with a way when it has one
    note: m.metadata?.note ? { href: m.metadata.href } : null,
    // 4384: the matter's card wears its words above the photo, as in the bot
    photoBelow: m.metadata?.below === true,
    quote: (m.parts.find((p) => p.type === "data-quote")?.data ?? null) as ChatQuote | null,
    small: smallOf(m, lang, face),
  }
}
