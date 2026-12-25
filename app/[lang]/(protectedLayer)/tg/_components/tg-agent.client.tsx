"use client"
// @local — the element's own agent on the Mini App's screen «Элемент» (node step 821; the owner's mock v2 D, «идеально» 438): after
// hydration it asks the branch's door `/<lang>/tg/api/agent` (the core answers only about this element) and draws the subscription and the
// bot on coloured tiles. The home screen's top — the agent's card, the fuel, «Ждёт вас» — is `tg-home-agent.client.tsx` (840-4).

import { Bot, Send, Sparkles } from "lucide-react"
import { startTransition, useEffect, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { askDoor } from "@/lib/early-door.mjs"
import type { TgAgentUi } from "./tg-agent.i18n"
import { TgRowView } from "@/components/tg/tg-row"

export type Agent = { mode: "coding" | "waiting" | "sleeping"; model: string | null; effort: string | null; ultracode: boolean; account: "node" | "own" | null; bot: string | null }

/** 951: `only="bot"` — the bot alone, for «Telegram-боты» (the subscription lives in the home's agent card). */
export function TgAgent({ lang, ui, only }: { lang: string; variant?: "element"; only?: "bot"; ui: TgAgentUi }) {
  const [got, setGot] = useState<Agent | "loading" | "error">("loading")
  useEffect(() => {
    let live = true
    askDoor<{ ok?: boolean; agent?: Agent }>(`/${lang}/tg/api/agent`)
      .then(({ body: b }) => { if (live) startTransition(() => setGot(b?.ok && b.agent ? b.agent : "error")) })
      .catch(() => { if (live) setGot("error") })
    return () => { live = false }
  }, [lang])

  if (got === "loading") return <Skeleton className="h-14 w-full rounded-none" data-block="tg-agent-wait" />
  if (got === "error") return <TgRowView hint={ui.noAnswer} media={<Bot aria-hidden className="size-[18px]" />} title={ui.agent} tone="blue" />
  const bot = <TgRowView divided={!only} external hint={got.bot ? `@${got.bot}` : ui.noBot} href={got.bot ? `https://t.me/${got.bot}` : null} media={<Send aria-hidden className="size-[18px]" />} title={ui.bot} tone="blue" />
  if (only === "bot") return bot
  return (
    <>
      <TgRowView hint={got.account === "own" ? ui.own : got.account === "node" ? ui.node : ui.notSigned} media={<Sparkles aria-hidden className="size-[18px]" />} title={ui.subscription} tone="orange" />
      {bot}
    </>
  )
}
