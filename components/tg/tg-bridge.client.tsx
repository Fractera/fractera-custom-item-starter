"use client"
// @part tg-bridge — the Telegram side of every branch that opens inside this element's Mini App (node step 778; core step 950-4: the
// Mini App `/tg` and the design studio `/design` mount the same bridge): tells Telegram the screen is loaded, expands it and paints
// Telegram's own header and background with the page. 821: Telegram's day theme becomes the element's tokens (`data-tg-theme`,
// styles/globals.css; 1004 — its night never does), and Telegram's own Back button walks back — where each screen opens from (`lib/tg-back.mjs`). Renders nothing.

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"
import { backVisible, feedOf, parentOf, standsOn } from "@/lib/tg-back.mjs"

type TelegramWindow = Window & {
  TelegramWebviewProxy?: { postEvent: (type: string, data: string) => void }
  external?: { notify?: (data: string) => void }
  Telegram?: { WebView?: { receiveEvent?: (type: string, data: unknown) => void } }
  TelegramGameProxy?: { receiveEvent?: (type: string, data: unknown) => void }
  TelegramGameProxy_receiveEvent?: (type: string, data: unknown) => void
  __tgEvents?: boolean
  __tgBack?: () => void
}

/** One event to the Telegram client (core.telegram.org/api/web-events): the mobile apps through `TelegramWebviewProxy`, Windows Phone
 *  through `external.notify`, the web and desktop clients through a message to the parent frame. Outside Telegram — nothing. */
export function tgPost(type: string, data: Record<string, unknown> = {}) {
  const w = window as TelegramWindow
  try {
    if (w.TelegramWebviewProxy) return w.TelegramWebviewProxy.postEvent(type, JSON.stringify(data))
    if (w.external && typeof w.external.notify === "function") return w.external.notify(JSON.stringify({ eventType: type, eventData: data }))
    if (w.parent !== w) w.parent.postMessage(JSON.stringify({ eventType: type, eventData: data }), "*")
  } catch { /* not inside Telegram */ }
}

/** Any CSS colour (oklch tokens included) → `#rrggbb` through a 1×1 canvas; transparent → null. Telegram takes only hex RGB. */
function hexOf(css: string): string | null {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = "#000"
  ctx.fillStyle = css
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  if (a === 0) return null
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`
}

/** A surface of Telegram's theme is light: every one it names; its page's colour must be named. */
function isDay(theme: Record<string, unknown>): boolean {
  if (typeof theme.bg_color !== "string") return false
  return [theme.bg_color, theme.secondary_bg_color, theme.section_bg_color].filter((v) => v !== undefined).every((v) => {
    if (typeof v !== "string" || !/^#[0-9a-f]{6}$/i.test(v)) return false
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b >= 0.5
  })
}

/** Telegram's DAY theme → `--tg-theme-<name>` on <html> and the mark `data-tg-theme`; the element's tokens follow it (globals.css). A night
 *  one is not taken at all (core step 1004; Roma, 2026-12-23: «Не нужно использовать ночную тему»): the Mini App keeps its own day colours. */
function applyTheme(theme: unknown) {
  if (!theme || typeof theme !== "object" || !isDay(theme as Record<string, unknown>)) return
  const root = document.documentElement
  for (const [k, v] of Object.entries(theme)) if (typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v)) root.style.setProperty(`--tg-theme-${k.replace(/_/g, "-")}`, v)
  root.setAttribute("data-tg-theme", "")
}

/** Telegram's launch parameters (the hash of the first address: tgWebAppThemeParams …) outlive the Mini App's own navigation. */
function launchTheme(): unknown {
  const hash = window.location.hash.slice(1)
  if (hash.includes("tgWebApp")) sessionStorage.setItem("tg-launch", hash)
  const theme = new URLSearchParams(sessionStorage.getItem("tg-launch") ?? "").get("tgWebAppThemeParams")
  try { return theme ? JSON.parse(theme) : null } catch { return null }
}

/** Events from Telegram, listened to once per Mini App: the mobile apps call `Telegram.WebView.receiveEvent`, the web clients post. */
function listenOnce() {
  const w = window as TelegramWindow
  if (w.__tgEvents) return
  w.__tgEvents = true
  const on = (type: string, data: unknown) => {
    if (type === "back_button_pressed") w.__tgBack?.()
    if (type === "theme_changed") applyTheme((data as { theme_params?: unknown } | null)?.theme_params)
    // 917: every event of Telegram for the Mini App's islands (the location's answers above all — `tg-location.client.ts`)
    window.dispatchEvent(new CustomEvent("tg-event", { detail: { type, data } }))
  }
  // 840-4 (the owner, Telegram 942: «кнопка назад она не кликабельно»): Telegram's clients deliver an event through any of three names —
  // `Telegram.WebView.receiveEvent`, `TelegramGameProxy.receiveEvent`, `TelegramGameProxy_receiveEvent` (the official telegram-web-app.js
  // answers all three); listening on one left the Back button dead on the clients that call another.
  w.Telegram = w.Telegram ?? {}
  w.Telegram.WebView = w.Telegram.WebView ?? {}
  const prev = w.Telegram.WebView.receiveEvent
  const receive = (type: string, data: unknown) => { on(type, data); prev?.(type, data) }
  w.Telegram.WebView.receiveEvent = receive
  w.TelegramGameProxy = { ...(w.TelegramGameProxy ?? {}), receiveEvent: receive }
  w.TelegramGameProxy_receiveEvent = receive
  window.addEventListener("message", (e) => {
    try { const m = JSON.parse(String(e.data)); if (m && typeof m.eventType === "string") on(m.eventType, m.eventData) } catch { /* not Telegram's */ }
  })
}

const NONE: Record<string, string> = {}

/** `home` — the branch's own home; `under` — `{ <screen>: <the screen it opens from> }` from the menu's `rows` (the Mini App's layout
 *  builds it, so the menu never ships to the browser); `top` — where Back leads from `home` itself (the studio → «Строительство»). */
export function TgBridge({ home, under = NONE, top = null }: { home: string; under?: Record<string, string>; top?: string | null }) {
  const path = usePathname()
  const router = useRouter()
  useEffect(() => {
    const w = window as TelegramWindow
    const back = () => { const here = window.location.pathname; router.push(feedOf(here) ?? parentOf(here, home, under, top)) }
    w.__tgBack = back
    // 950-4: leaving the branch takes the handler away — a public page's Back belongs to `tg-back-anywhere`, never to a stale bridge
    return () => { if (w.__tgBack === back) delete w.__tgBack }
  }, [router, home, under, top])
  useEffect(() => {
    tgPost("web_app_ready")
    tgPost("web_app_expand")
    applyTheme(launchTheme())
    listenOnce()
    const paint = () => {
      const app = document.querySelector<HTMLElement>("[data-tg-app]")
      const color = app ? hexOf(getComputedStyle(app).backgroundColor) : null
      if (!color) return
      tgPost("web_app_set_header_color", { color })
      tgPost("web_app_set_background_color", { color })
    }
    paint()
    // Telegram's theme changes <html>: Telegram's header follows the page.
    const watch = new MutationObserver(paint)
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-tg-theme"] })
    return () => watch.disconnect()
  }, [])
  // 821: Telegram's own Back button — on every screen but the branch's home, and there too when the home opens from elsewhere (`top`).
  useEffect(() => { standsOn(path); tgPost("web_app_setup_back_button", { is_visible: backVisible(path, home, top) }) }, [path, home, top])
  // 893-9: the signed launch is kept for this tab — the core's key form checks it with this element's bot (`tg-wait.client.tsx`)
  useEffect(() => { try { const d = new URLSearchParams(window.location.hash.slice(1)).get("tgWebAppData"); if (d) sessionStorage.setItem("tg-init", d) } catch { /* no storage */ } }, [])
  return null
}
