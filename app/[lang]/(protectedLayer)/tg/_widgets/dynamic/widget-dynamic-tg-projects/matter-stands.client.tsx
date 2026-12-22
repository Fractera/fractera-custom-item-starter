"use client"
// @local — what stands in the way of the agent, inside ONE matter's chat (core step 993-11-5; Roma, 2026-12-22, Telegram 3611: «сейчас у меня всплыл
// уведомление с предложением продолжить общение на новом аккаунте … живёт только в чате Telegram … в проектах, в чате проекта у нас тоже должны
// эти окна всплывать … как собственные модальные окна»; 21 Dec, 3507: «в случае обрыва подписки … позволяет её решить»). The same thing Telegram
// shows, in the same two parts: a message of the node at the end of the talk with «📲 Открыть», and its window — which comes up by itself once
// (`lib/tg-stands.mjs`). The message is live, never kept: the thing is settled — here, in Telegram or at the computer — and it goes.
// The windows are the ones the home opens (tg-wait-window, tg-claude-stop); the sign-in to Claude is the core's own page inside this one's
// modal (`embed=1`), so the key and the account never pass this element's code; an older core — the page is left for it, as on the home.
// Asked every 15 s while the screen is visible (`tg/api/agent`, 30 ms) — the same door as the home's.

import { type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import type { ChatMessage } from "@/_tools/chat/types/chat"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { popsUp, standKey, standOf } from "@/lib/tg-stands.mjs"
import { type ClaudeStop, type ClaudeStopGot, TgClaudeStop } from "../../../_components/tg-claude-stop.client"
import type { TgClaudeStopUi } from "../../../_components/tg-claude-stop.i18n"
import type { TgWaitUi } from "../../../_components/tg-wait.i18n"
import { launch, TgWaitWindow, type WaitAsk } from "../../../_components/tg-wait-window.client"
import type { TreeUi } from "./ui.i18n"

export type StandWords = { wait: TgWaitUi; stop: TgClaudeStopUi }
type Got = { asks: WaitAsk[]; claude: ClaudeStopGot | null; embed: boolean }
type Answer = { ok?: boolean; viewer?: ClaudeStopGot["viewer"]; asks?: WaitAsk[]; agent?: { stop?: ClaudeStop | null; signIn?: string | null; signInEmbed?: boolean; email?: string | null } }

const EVERY_MS = 15_000
const SEEN = "tg-stands-seen"
const seen = (): string[] => { try { return JSON.parse(sessionStorage.getItem(SEEN) ?? "[]") as string[] } catch { return [] } }
const remember = (key: string) => { try { sessionStorage.setItem(SEEN, JSON.stringify([...seen(), key].slice(-20))) } catch { /* a private window — it comes up again */ } }

export function useMatterStands({ lang, ui, words, dialogUi }: { lang: string; ui: TreeUi["chat"]; words: StandWords; dialogUi: AppDialogUi }): {
  message: ChatMessage | null; windows: ReactNode; onOpen: (e: MouseEvent) => void
} {
  const [got, setGot] = useState<Got | null>(null)
  const [win, setWin] = useState<string | null>(null)
  const load = useCallback(async () => {
    const b = (await fetch(`/${lang}/tg/api/agent`, { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as Answer | null
    if (!b?.ok) return
    const stop = b.agent?.stop ?? null
    setGot({ asks: b.asks ?? [], embed: b.agent?.signInEmbed === true, claude: stop ? { stop, signIn: b.agent?.signIn ?? null, email: b.agent?.email ?? null, viewer: b.viewer ?? null } : null })
  }, [lang])
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let off = false
    const tick = async () => {
      if (document.visibilityState === "visible") await load()
      if (!off) timer = setTimeout(tick, EVERY_MS)
    }
    void tick()
    return () => { off = true; if (timer) clearTimeout(timer) }
  }, [load])

  const stand = got ? standOf({ stop: got.claude?.stop ?? null, asks: got.asks }) : null
  const key = stand ? standKey(stand) : null
  // it comes up by itself once; settled — its window goes with it (the sign-in window lives until the person closes it)
  const last = useRef<string | null>(null)
  useEffect(() => {
    if (key === last.current) return
    last.current = key
    if (stand && key && popsUp(stand, seen())) { remember(key); setWin(key) } else if (!key) setWin((w) => (w === "signin" ? w : null))
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  const ask = stand?.kind === "ask" ? got?.asks.find((a) => a.id === stand.id) ?? null : null
  const claude = stand?.kind === "stop" ? got?.claude ?? null : null
  const onOpen = useCallback((e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest?.("a[data-chat-key]") as HTMLAnchorElement | null
    const asked = link ? new URL(link.href).searchParams.get("stand") : null
    if (!asked) return
    e.preventDefault()
    setWin(asked)
  }, [])
  const close = useCallback(() => setWin(null), [])
  const signedIn = useCallback(() => { setWin(null); void load() }, [load])

  return {
    onOpen,
    message: key ? messageOf({ key, ask, claude, ui, stop: words.stop, lang }) : null,
    windows: (
      <>
        <TgWaitWindow ask={win && win === key ? ask : null} dialogUi={dialogUi} lang={lang} note={null} onClose={close} reload={() => void load()} ui={words.wait} />
        <AppDialog onOpenChange={(o) => { if (!o) close() }} open={Boolean(claude) && win === key} size="sm" title={ui.stands.account} ui={dialogUi}>
          {claude ? <TgClaudeStop got={claude} onSignIn={(url) => { if (got?.embed && launch()) setWin("signin"); else window.location.assign(`${url}${window.location.hash}`) }} ui={words.stop} /> : null}
        </AppDialog>
        {win === "signin" && got?.claude?.signIn ? <SignInWindow dialogUi={dialogUi} onClose={signedIn} title={words.stop.signIn} url={got.claude.signIn} /> : null}
      </>
    ),
  }
}

/** The node's own message at the end of the talk — the words Telegram's message says, its one button opens the window in place. */
function messageOf({ key, ask, claude, ui, stop, lang }: { key: string; ask: WaitAsk | null; claude: ClaudeStopGot | null; ui: TreeUi["chat"]; stop: TgClaudeStopUi; lang: string }): ChatMessage | null {
  const time = (at: Date) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(at)
  const made = (text: string, at: Date | null, label: string, own: boolean): ChatMessage => ({
    id: `stand:${key}`, from: "assistant", text, who: own ? ui.voice.hq : ui.voice.node, time: at ? time(at) : null,
    day: at ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(at) : null,
    buttons: [[{ label, href: `${window.location.pathname}?stand=${encodeURIComponent(key)}` }]],
  })
  if (ask) return made([ask.text, ask.why].filter(Boolean).join("\n\n"), new Date(ask.at), ui.stands.open, !ask.node)
  if (!claude) return null
  const s = claude.stop
  const limit = s.kind === "five" || s.kind === "week"
  const why = limit ? (s.kind === "five" ? stop.five : stop.week).replace("{sub}", s.login === "node" ? stop.subNode : stop.subOwn) : s.kind === "none" ? stop.noneWhy : stop.inactiveWhy
  const until = limit && s.until ? ui.stands.resets.replace("{time}", new Intl.DateTimeFormat(lang, { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(s.until))) : null
  return made([`⏸ ${limit ? stop.out : s.kind === "none" ? stop.none : stop.inactive}`, [why, until].filter(Boolean).join("\n")].join("\n\n"), new Date(), ui.stands.openPlan, false)
}

/** The core's sign-in page inside this element's own window: signed by this element's bot's launch, it says when it is done. */
function SignInWindow({ url, title, dialogUi, onClose }: { url: string; title: string; dialogUi: AppDialogUi; onClose: () => void }) {
  useEffect(() => {
    const origin = new URL(url).origin
    const on = (e: MessageEvent) => {
      if (e.origin !== origin || typeof e.data !== "string") return
      let said: { eventType?: string; eventData?: Record<string, unknown> } | null = null
      try { said = JSON.parse(e.data) } catch { return }
      if (said?.eventType === "web_app_close") onClose()
      else if (said?.eventType === "web_app_open_link") tgPost("web_app_open_link", said.eventData ?? {})
    }
    window.addEventListener("message", on)
    return () => window.removeEventListener("message", on)
  }, [url, onClose])
  return (
    <AppDialog onOpenChange={(o) => { if (!o) onClose() }} open title={title} ui={dialogUi}>
      <iframe className="h-[68dvh] w-full rounded-xl border-0" data-block="tg-stand-signin" src={`${url}&embed=1#tgWebAppData=${encodeURIComponent(launch())}`} title={title} />
    </AppDialog>
  )
}
