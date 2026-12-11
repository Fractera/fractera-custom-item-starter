"use client"
// @local — Telegram's «Назад» on every page of this element OUTSIDE its Mini App (core step 928; Roma, Telegram 4516: «очень многие окна
// имеют такую же кнопку влево которая должна возвращать предыдущую вкладку которая не работает … решить её можно только при помощи полного
// выключения Telegram»). Telegram keeps the back button across a whole-page navigation inside its WebView, so the site or an admin page
// opened from a Mini App screen inherited a visible button nobody heard. Here — only inside Telegram (this tab opened the Mini App, or
// Telegram's mobile bridge is present) and outside a page drawn as the Mini App, whose own bridge owns the button: a press goes back to
// the screen that opened the page, or to the Mini App's home when there is no screen behind. Renders nothing; outside Telegram it does
// nothing. 950-4 (core): «drawn as the Mini App» is the mark `data-tg-app` of a branch's layout — the Mini App `/tg` and the design
// studio `/design`, both mounting `components/tg/tg-bridge.client.tsx` (`lib/tg-back.test.mjs` holds it); the old test of the address
// `/tg` took the studio's button away and sent its Back into the browser's history (`about:blank` when the studio opened from a chat).
import { useEffect } from "react"
import { usePathname } from "next/navigation"

type Receiver = (type: string, data: unknown) => void
type TgWindow = Window & {
  TelegramWebviewProxy?: { postEvent: (type: string, data: string) => void }
  external?: { notify?: (data: string) => void }
  Telegram?: { WebView?: { receiveEvent?: Receiver } }
  TelegramGameProxy?: { receiveEvent?: Receiver }
  TelegramGameProxy_receiveEvent?: Receiver
}

function post(type: string, data: Record<string, unknown>) {
  const w = window as TgWindow
  try {
    if (w.TelegramWebviewProxy) return w.TelegramWebviewProxy.postEvent(type, JSON.stringify(data))
    if (w.external && typeof w.external.notify === "function") return w.external.notify(JSON.stringify({ eventType: type, eventData: data }))
    if (w.parent !== w) w.parent.postMessage(JSON.stringify({ eventType: type, eventData: data }), "*")
  } catch { /* not inside Telegram */ }
}

/** A page drawn as the Mini App — its layout carries `data-tg-app` and mounts the shared bridge, which owns Telegram's Back there. */
const ownBridge = () => Boolean(document.querySelector("[data-tg-app]"))

const insideTelegram = () => {
  const w = window as TgWindow
  try { return Boolean(w.TelegramWebviewProxy) || Boolean(sessionStorage.getItem("tg-init")) } catch { return Boolean(w.TelegramWebviewProxy) }
}

export function TgBackAnywhere({ lang }: { lang: string }) {
  const path = usePathname()
  useEffect(() => {
    const home = `/${lang}/tg`
    if (ownBridge() || !insideTelegram()) return
    const w = window as TgWindow
    const canBack = window.history.length > 1
    const onEvent: Receiver = (type) => {
      // a client route back into a page drawn as the Mini App — its own bridge answers there, never this one
      if (type !== "back_button_pressed" || ownBridge()) return
      if (canBack) window.history.back()
      else window.location.assign(home)
    }
    post("web_app_setup_back_button", { is_visible: true })
    const prev = { webView: w.Telegram?.WebView?.receiveEvent, game: w.TelegramGameProxy?.receiveEvent, flat: w.TelegramGameProxy_receiveEvent }
    w.Telegram = w.Telegram ?? {}
    w.Telegram.WebView = w.Telegram.WebView ?? {}
    w.Telegram.WebView.receiveEvent = onEvent
    w.TelegramGameProxy = { ...(w.TelegramGameProxy ?? {}), receiveEvent: onEvent }
    w.TelegramGameProxy_receiveEvent = onEvent
    const onMessage = (e: MessageEvent) => {
      try { const m = typeof e.data === "string" ? (JSON.parse(e.data) as { eventType?: string; eventData?: unknown }) : null; if (m?.eventType) onEvent(m.eventType, m.eventData) } catch { /* not ours */ }
    }
    window.addEventListener("message", onMessage)
    return () => {
      window.removeEventListener("message", onMessage)
      // leaving for a screen of the Mini App: its bridge's receivers come back as they were
      if (w.Telegram?.WebView) w.Telegram.WebView.receiveEvent = prev.webView
      if (w.TelegramGameProxy) w.TelegramGameProxy.receiveEvent = prev.game
      w.TelegramGameProxy_receiveEvent = prev.flat
    }
  }, [lang, path])
  return null
}
