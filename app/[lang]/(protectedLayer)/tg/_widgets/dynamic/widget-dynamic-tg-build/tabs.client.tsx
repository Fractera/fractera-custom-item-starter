"use client"
// @local — the tabs of «Строительство» (core step 910-7; Roma, Telegram 3488 and card 5ca52c05): «Перейти в чат» above them carries the
// open tab's tag — ⟦came from: Строительство › Квиз⟧ with the first open question, or › Реверс-инжиниринг; the tab lives in the
// address's hash (`#study`), so a reload comes back to it. The contents of both tabs are drawn on the server and passed in.

import { type ReactNode, useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TgToChat } from "../../../_components/tg-to-chat.client"
import type { BuildTabsUi } from "./build.i18n"

type Section = { path: string[]; href: string; ask?: string | null }
type Tab = "quiz" | "study"

export function BuildTabs({ lang, ui, chat, quiz, study }: { lang: string; ui: BuildTabsUi; chat: Record<Tab, Section>; quiz: ReactNode; study: ReactNode }) {
  const [tab, setTab] = useState<Tab>("quiz")
  useEffect(() => {
    if (window.location.hash === "#study") setTab("study")
  }, [])
  const pick = (value: string) => {
    const next: Tab = value === "study" ? "study" : "quiz"
    setTab(next)
    window.history.replaceState(window.history.state, "", next === "study" ? "#study" : window.location.pathname)
  }
  return (
    <div className="flex flex-col gap-5" data-block="tg-build-tabs">
      <TgToChat hint={ui.chatHint} label={ui.chat} lang={lang} section={chat[tab]} />
      <Tabs data-block="jmfh6" className="gap-5" onValueChange={pick} value={tab}>
        <TabsList aria-label={ui.list} className="h-11 w-full">
          <TabsTrigger className="h-9" value="quiz">{ui.quiz}</TabsTrigger>
          <TabsTrigger className="h-9" value="study">{ui.study}</TabsTrigger>
        </TabsList>
        <TabsContent data-block="tab0v" value="quiz">{quiz}</TabsContent>
        <TabsContent data-block="fzmhl" value="study">{study}</TabsContent>
      </Tabs>
    </div>
  )
}
