// @local — the first screen's one action (915-7): which door the person goes through now
"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { P } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import type { HelloCtaWords } from "./words"

// Roma, Telegram 3875: «если в подписку пользователь не вошёл то горит кнопка войти в подписку если же пользователь вошёл … перейдите в
// Telegram». The page is static and prints the sign-in button; this island asks this element's own agent doors — they answer only its
// administrator and the architect (`/api/agent-kit`, behind sign-in), so a guest keeps the sign-in button. Signed in to Claude → the
// element's Telegram bot; no bot yet → the page that connects it. One ask on load, no timer.
type Step = "subscribe" | "bot" | "telegram"

async function ask(path: string): Promise<Record<string, unknown> | null> {
  try {
    const r = await fetch(`/api/agent-kit/agent-api/${path}`, { cache: "no-store" })
    // the body is always read: an unread answer (a guest's 401, a 503 off the node) keeps the request open in the browser
    const body = (await r.json().catch(() => null)) as Record<string, unknown> | null
    return r.ok ? body : null
  } catch {
    return null
  }
}

export function HelloCta({ lang, words }: { lang: string; words: HelloCtaWords }) {
  const [step, setStep] = useState<Step>("subscribe")
  const [bot, setBot] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void (async () => {
      const auth = await ask("claude-auth")
      if (!live || auth?.loggedIn !== true) return
      const channel = await ask("channel")
      if (!live) return
      const username = typeof channel?.botUsername === "string" && channel.botUsername ? channel.botUsername : null
      setBot(username)
      setStep(channel?.configured === true && username ? "telegram" : "bot")
    })()
    return () => {
      live = false
    }
  }, [])

  const href = step === "telegram" && bot ? `https://t.me/${bot}` : `/${lang}/admin/agent/${step === "bot" ? "telegram" : "subscription"}`
  const label = step === "telegram" ? words.telegram : step === "bot" ? words.bot : words.subscribe
  const hint = step === "telegram" ? words.telegramHint : step === "bot" ? words.botHint : words.subscribeHint
  const outside = step === "telegram"

  return (
    <>
      <Link
        data-block="hla11"
        href={href}
        {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cn(buttonVariants({ size: "lg" }), "h-auto min-h-14 max-w-full whitespace-normal px-8 py-3 text-center text-base")}
      >
        {label}
        <ArrowRight data-icon="inline-end" />
      </Link>
      <P data-block="hla12" className="m-0 text-center text-sm opacity-60">{hint}</P>
    </>
  )
}
