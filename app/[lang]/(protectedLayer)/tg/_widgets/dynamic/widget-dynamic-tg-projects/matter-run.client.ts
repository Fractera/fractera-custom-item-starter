"use client"
// @local — the live cloud of ONE matter's executor on its screen (core step 993-11-2; Roma, 2026-12-21, Telegram 3499: «облачка
// размышлений … Можем ли мы все это вернуть в тот самый чат в Проекты»). While the matter's executor works — started from this screen, from
// Telegram or by its clock — the talk ends with its cloud, asked every 3 s while the screen is visible (`tg/api/chat?run=1`). Never kept: when
// the run ends the cloud goes and the talk reloads, so its answer stands where the cloud stood.
// Round 2 (Roma, 2026-12-22, Telegram 3595: «Личный Штаб думает? … какой секретарь?»; 3596: «правильный дизайн того как выглядит секция
// думает»): the cloud is Telegram's own — a line per step «🧠 thinking 11:03:21 секретарь:» + the step, the lines this run's draft drew in
// Telegram, in the same words; who works is always the secretary of THIS matter, never the element's name. No step yet, or a core that does
// not give them — one line with what the run does now.

import { useEffect, useRef, useState } from "react"
import type { ChatThinking } from "@/_tools/chat/types/chat"
import { theClock } from "@/lib/clock-window.mjs"
import type { TreeUi } from "./ui.i18n"

const EVERY_MS = 3_000
type Step = { t: number; key: string }
type Now = { running: boolean; act?: string | null; since?: number | null; steps?: Step[]; queued?: number } | null

/** `onStart` — the run began while the screen was open: the person's words were kept before it, the talk reads itself again so they stand
 *  first and the bubble under them (✗ 2026-12-22, kub97, Roma's question from Telegram: the bubble stood alone until the answer came).
 *  `onEnd` — the run is over, its answer is in the talk. */
export function useMatterRun({ lang, chat, ui, onStart, onEnd }: {
  lang: string; chat: string; ui: TreeUi["chat"]; onStart: () => void; onEnd: () => void
}): ChatThinking | null {
  const [now, setNow] = useState<Now>(null)
  const ran = useRef(false)
  const seen = useRef(false)   // the first answer: the screen has just loaded the talk — a run already under way needs no second read
  const start = useRef(onStart)
  const end = useRef(onEnd)
  useEffect(() => { start.current = onStart; end.current = onEnd }, [onStart, onEnd])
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
        // the run began — the words it answers are in the talk already
        if (run?.running && !ran.current && seen.current) start.current()
        // the run ended — its answer is in the talk now
        if (ran.current && run && !run.running) end.current()
        if (run) { ran.current = run.running; seen.current = true }
      }
      timer = setTimeout(ask, EVERY_MS)
    }
    void ask()
    return () => { stop = true; if (timer) clearTimeout(timer) }
  }, [lang, chat])
  if (!now?.running) return null
  const line = (t: number, word: string) => ({ head: ui.run.head.replace("{at}", wallOf(t)).replace("{who}", ui.run.who), text: word })
  const lines = now.steps?.length
    ? now.steps.map((s) => line(s.t, wordOf(ui.run.steps, s.key) ?? ui.run.steps.work))
    : [line(now.since ?? theClock().now(), wordOf(ui.acts, now.act) ?? ui.run.steps.think)]
  return { text: lines[lines.length - 1].text, lines }
}

/** HH:MM:SS on the wall of this element's person. */
const wallOf = (t: number) => theClock().say(t, "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
const wordOf = (words: Record<string, string>, key: string | null | undefined) => (key && Object.hasOwn(words, key) ? words[key] : null)
