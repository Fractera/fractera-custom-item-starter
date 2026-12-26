"use client"
// @part tg-outside — a page of somebody else (Google's, GitHub's) opened from the Mini App in the person's own browser, where they are signed in: inside Telegram by its own event (`web_app_open_link`,
// core.telegram.org/api/web-events), in an ordinary browser in a new tab. Only in answer to a press (core step 1015).
import { tgPost } from "./tg-bridge.client"

export function openOutside(url: string) {
  if (!/^https:\/\//.test(url)) return
  const w = window as Window & { TelegramWebviewProxy?: unknown }
  if (w.TelegramWebviewProxy || (w.parent !== w && /tgWebApp/.test(sessionStorage.getItem("tg-launch") ?? ""))) tgPost("web_app_open_link", { url })
  else window.open(url, "_blank", "noopener")
}
