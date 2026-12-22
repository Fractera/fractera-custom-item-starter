"use client"
// @local — what stands in the way of the agent, inside ONE matter's chat (core step 993-11-5; Roma, 2026-12-22, Telegram 3611: «сейчас у меня всплыл
// уведомление с предложением продолжить общение на новом аккаунте … живёт только в чате Telegram … в проектах, в чате проекта у нас тоже должны
// эти окна всплывать … как собственные модальные окна»; 21 Dec, 3507: «в случае обрыва подписки … позволяет её решить»). The same thing Telegram
// shows, in the same two parts: a message of the node at the end of the talk with «📲 Открыть», and its window — which comes up by itself once
// (`lib/tg-stands.mjs`), never under the fingers of a person who is writing. The message is live, never kept, and says Telegram's very words
// (`stop.said`): the thing is settled — here, in Telegram or at the computer — and it goes.
// The windows are the ones the home opens (tg-wait-window, tg-claude-stop); the sign-in to Claude is the core's own page inside this one's
// modal (`embed=1`), so the key and the account never pass this element's code; an older core — the page is left for it, as on the home.
// Asked every 15 s while the screen is visible (`tg/api/agent`, 30 ms) — the same door as the home's.

import { type MouseEvent, type ReactNode, useCallback, useEffect, useState } from "react"
import type { ChatMessage } from "@/_tools/chat/types/chat"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { lives, popsUp, standKey, standOf } from "@/lib/tg-stands.mjs"
import { type ClaudeStop, type ClaudeStopGot, TgClaudeStop } from "../../../_components/tg-claude-stop.client"
import type { TgClaudeStopUi } from "../../../_components/tg-claude-stop.i18n"
import type { TgWaitUi } from "../../../_components/tg-wait.i18n"
import { launch, TgWaitWindow, type WaitAsk } from "../../../_components/tg-wait-window.client"
import type { TreeUi } from "./ui.i18n"

export type StandWords = { wait: TgWaitUi; stop: TgClaudeStopUi }
type Got = { asks: WaitAsk[]; claude: ClaudeStopGot | null; since: string | null; embed: boolean }
type Answer = { ok?: boolean; viewer?: ClaudeStopGot["viewer"]; asks?: WaitAsk[]; agent?: { stop?: ClaudeStop | null; claude?: { at?: string | null } | null; signIn?: string | null; signInEmbed?: boolean; email?: string | null } }
/** The open window: which thing, whether it came up by itself; `signin` holds its own address — the account answers while it still says «done». */
type Win = { key: string; cameUp: boolean; url?: string } | null

const EVERY_MS = 15_000
const SEEN = "tg-stands-seen"
const seen = (): string[] => { try { return JSON.parse(sessionStorage.getItem(SEEN) ?? "[]") as string[] } catch { return [] } }
const remember = (key: string) => { try { sessionStorage.setItem(SEEN, JSON.stringify([...seen(), key].slice(-20))) } catch { /* a private window — it comes up again */ } }
/** The person is writing right now: a window never comes up under their fingers — the message stands in the talk, the window waits. */
const writing = () => { const f = document.activeElement; return f instanceof HTMLTextAreaElement && f.value.trim() !== "" }

export function useMatterStands({ lang, ui, words, dialogUi }: { lang: string; ui: TreeUi["chat"]; words: StandWords; dialogUi: AppDialogUi }): {
  message: ChatMessage | null; windows: ReactNode; onOpen: (e: MouseEvent) => void
} {
  const [got, setGot] = useState<Got | null>(null)
  const [win, setWin] = useState<Win>(null)
  const load = useCallback(async () => {
    const b = (await fetch(`/${lang}/tg/api/agent`, { cache: "no-store" }).then((r) => r.json()).catch(() => null)) as Answer | null
    if (!b?.ok) return
    const stop = b.agent?.stop ?? null
    setGot({ asks: b.asks ?? [], embed: b.agent?.signInEmbed === true, since: b.agent?.claude?.at ?? null, claude: stop ? { stop, signIn: b.agent?.signIn ?? null, email: b.agent?.email ?? null, viewer: b.viewer ?? null } : null })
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

  const state = { stop: got?.claude?.stop ?? null, asks: got?.asks ?? [] }
  const stand = standOf(state)
  const key = stand ? standKey(stand) : null
  // at every answer of the door: a new thing comes up by itself once; an open window goes when its own thing is settled (the sign-in lives until
  // the person closes it)
  useEffect(() => {
    if (!got) return
    if (stand && key && popsUp(stand, seen()) && !writing()) { remember(key); setWin({ key, cameUp: true }) }
    else setWin((w) => (w && w.key !== "signin" && !lives(state, w.key) ? null : w))
  }, [got]) // eslint-disable-line react-hooks/exhaustive-deps

  const askOf = (k: string | null | undefined) => (k ? state.asks.find((a) => standKey({ kind: "ask", id: a.id }) === k) ?? null : null)
  const claude = got?.claude ?? null
  const onOpen = useCallback((e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest?.("a[data-chat-key]") as HTMLAnchorElement | null
    const asked = link ? new URL(link.href).searchParams.get("stand") : null
    if (!asked) return
    e.preventDefault()
    setWin({ key: asked, cameUp: false })
  }, [])
  const close = useCallback(() => setWin(null), [])
  const signedIn = useCallback(() => { setWin(null); void load() }, [load])

  return {
    onOpen,
    message: key ? messageOf({ key, ask: askOf(key), claude, since: got?.since ?? null, ui, stop: words.stop, lang }) : null,
    windows: (
      <>
        <TgWaitWindow ask={askOf(win?.key)} cameUp={win?.cameUp} dialogUi={dialogUi} lang={lang} note={null} onClose={close} reload={() => void load()} ui={words.wait} />
        <AppDialog focusInside={!win?.cameUp} onOpenChange={(o) => { if (!o) close() }} open={Boolean(claude) && win?.key.startsWith("stop:") === true} size="sm" title={ui.stands.account} ui={dialogUi}>
          {claude ? <TgClaudeStop got={claude} onSignIn={(url) => { if (got?.embed && launch()) setWin({ key: "signin", cameUp: false, url }); else window.location.assign(`${url}${window.location.hash}`) }} ui={words.stop} /> : null}
        </AppDialog>
        {win?.url ? <SignInWindow dialogUi={dialogUi} onClose={signedIn} title={words.stop.signIn} url={win.url} /> : null}
      </>
    ),
  }
}

/** The node's own message at the end of the talk — the words Telegram's message says, its one button opens the window in place. */
function messageOf({ key, ask, claude, since, ui, stop, lang }: { key: string; ask: WaitAsk | null; claude: ClaudeStopGot | null; since: string | null; ui: TreeUi["chat"]; stop: TgClaudeStopUi; lang: string }): ChatMessage | null {
  const made = (text: string, iso: string | null, label: string, own: boolean): ChatMessage => {
    const at = iso ? new Date(iso) : null
    return {
      id: `stand:${key}`, from: "assistant", text, who: own ? ui.voice.hq : ui.voice.node,
      time: at ? new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(at) : null,
      day: at ? new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(at) : null,
      buttons: [[{ label, href: `${window.location.pathname}?stand=${encodeURIComponent(key)}` }]],
    }
  }
  if (ask) return made([ask.text, ask.why].filter(Boolean).join("\n\n"), ask.at, ui.stands.open, !ask.node)
  if (!claude) return null
  const s = claude.stop
  const limit = s.kind === "five" || s.kind === "week"
  const why = limit ? (s.kind === "five" ? stop.five : stop.week).replace("{sub}", s.login === "node" ? stop.subNode : stop.subOwn) : s.kind === "none" ? stop.noneWhy : stop.inactiveWhy
  return made(s.said ?? `⏸ ${limit ? stop.out : s.kind === "none" ? stop.none : stop.inactive}\n\n${why}`, since, ui.stands.openPlan, false)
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
  // Telegram's launch as the bridge keeps it: the person's signature and their theme's colours, so the page is painted as this window
  const [hash] = useState(() => {
    const h = new URLSearchParams()
    try { const theme = new URLSearchParams(sessionStorage.getItem("tg-launch") ?? "").get("tgWebAppThemeParams"); if (theme) h.set("tgWebAppThemeParams", theme) } catch { /* no launch kept */ }
    h.set("tgWebAppData", launch())
    return h.toString()
  })
  return (
    <AppDialog bodyClassName="p-0" onOpenChange={(o) => { if (!o) onClose() }} open title={title} ui={dialogUi}>
      <iframe className="block h-[68dvh] w-full rounded-b-lg border-0" data-block="tg-stand-signin" src={`${url}&embed=1#${hash}`} title={title} />
    </AppDialog>
  )
}
