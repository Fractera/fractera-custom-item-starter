"use client"
// @local — the live bubble of ONE matter's executor on its screen (core step 993-11-2; Roma, 2026-12-21, Telegram 3499: «облачка
// размышлений … Можем ли мы все это вернуть в тот самый чат в Проекты»; the mock 3564–3567, his «продолжай» 3571). While the matter's
// executor works — started from this screen, from Telegram or by its clock — the talk ends with its bubble «✨ читает…»: the core's
// progress dictionary in this screen's words, asked every 3 s while the screen is visible (`tg/api/chat?run=1`). Never kept: when the run
// ends the bubble goes and the talk reloads, so its answer stands where the bubble stood.

import { useEffect, useRef, useState } from "react"
import type { ChatThinking } from "@/_tools/chat/types/chat"
import type { TreeUi } from "./ui.i18n"

const EVERY_MS = 3_000
type Now = { running: boolean; act?: string | null; queued?: number } | null

export function useMatterRun({ lang, chat, ui, onEnd }: { lang: string; chat: string; ui: TreeUi["chat"]; onEnd: () => void }): ChatThinking | null {
  const [now, setNow] = useState<Now>(null)
  const ran = useRef(false)
  const end = useRef(onEnd)
  useEffect(() => { end.current = onEnd }, [onEnd])
  useEffect(() => {
    let stop = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const ask = async () => {
      if (stop) return
      if (document.visibilityState === "visible") {
        const r = (await fetch(`/${lang}/tg/api/chat?chat=${encodeURIComponent(chat)}&run=1`, { cache: "no-store" })
          .then((x) => (x.ok ? x.json() : null)).catch(() => null)) as { run?: Now } | null
        const run = r?.run ?? null
        if (stop) return
        setNow(run)
        // the run ended — its answer is in the talk now
        if (ran.current && run && !run.running) end.current()
        if (run) ran.current = run.running
      }
      timer = setTimeout(ask, EVERY_MS)
    }
    void ask()
    return () => { stop = true; if (timer) clearTimeout(timer) }
  }, [lang, chat])
  if (!now?.running) return null
  const act = now.act && Object.hasOwn(ui.acts, now.act) ? ui.acts[now.act as keyof TreeUi["chat"]["acts"]] : ui.acts.think
  // the voice its answer will carry in this talk (the mock 3564–3567: «Личный Штаб» over «думаю…»)
  return { who: ui.voice.hq, text: `✨ ${act}…` }
}
