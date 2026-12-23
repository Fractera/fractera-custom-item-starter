"use client"
// @local — «Go to the chat» of this element's Telegram Mini App (node step 821; the owner, Telegram 434): inside Telegram the Mini App
// closes and the person is back in the chat with the element's agent. Outside Telegram (the core's preview, a browser) it is not drawn.
// 821: before closing, the section reaches the element's agent (the door `tg/api/context`, the core's hook `came-from`). 912-3 (Roma,
// Telegram 3570: «переход из каждой карточки в чат будет нести предустановленное сообщение»; 3650: «кнопка в чат все же должна
// существовать у каждого шага»): a step of a chat sends the chat's id and its own — the door writes their brief for the agent;
// `compact` is the button at the bottom of an opened step.

import { MessageCircle } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { tgPost } from "@/components/tg/tg-bridge.client"

type TelegramWindow = Window & { TelegramWebviewProxy?: unknown }

/** The section the person leaves for the chat: its titles and its address in the Mini App (node step 821, the owner's 434); `ask` —
 *  the question the bot writes under the path (852-7, a quiz node); `thread` / `event` — a chat of the Projects tree and its step (912-3). */
type Section = { path: string[]; href: string; ask?: string | null; thread?: string; event?: string }

/** Tell the element's door which section the person comes from (its agent hears it with their next words), then close the Mini App.
 *  A door that does not answer in two seconds never keeps the person: the chat opens anyway. */
export async function toTgChat(lang: string, section?: Section | null) {
  if (section) {
    await fetch(`/${lang}/tg/api/context`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(section), signal: AbortSignal.timeout(2_000) }).catch(() => null)
  }
  tgPost("web_app_close")
}

/** True only inside Telegram's WebView — measured after the screen is shown, so the server's page is the same for everybody. */
export function useInsideTelegram(): boolean {
  const [inside, setInside] = useState(false)
  useEffect(() => {
    const w = window as TelegramWindow
    setInside(Boolean(w.TelegramWebviewProxy) || (w.parent !== w && /tgWebApp/.test(sessionStorage.getItem("tg-launch") ?? "")))
  }, [])
  return inside
}

export function TgToChat({ label, hint, lang, section, compact = false }: { label: string; hint: string; lang: string; section?: Section | null; compact?: boolean }) {
  const inside = useInsideTelegram()
  if (!inside) return null
  if (compact) {
    return (
      <Button className="h-10 w-full rounded-lg" data-block="tg-to-chat-step" onClick={() => toTgChat(lang, section)}>
        <MessageCircle aria-hidden className="size-4" />{label}
      </Button>
    )
  }
  return (
    <div className="flex flex-col gap-1.5" data-block="tg-to-chat">
      <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" onClick={() => toTgChat(lang, section)}>
        <MessageCircle aria-hidden className="size-5" />{label}
      </Button>
      {hint ? <p data-block="qzrt4" className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground">{hint}</p> : null}
    </div>
  )
}
