"use client"
// @local — a file (a chat) of the Mini App's Projects tree (node steps 912-2, 912-3; Roma, Telegram 3614: «Кнопки перейти в чат, открыть
// сайт должны быть видны только … когда мы провалились в файл. Перейти в чат сохраняется а открыть сайт будет называться артефакты»): its
// three numbers (its records, steps with a Cron task, today's), «Артефакты» and its timeline — the core's tool `thread-timeline` (3624,
// the mockup 4b approved in 3630: every step with its status, folding open into the task · what came back · the result; a branch deeper
// than one level as a diagram, 3570). «Перейти в чат» lives at the bottom of EVERY opened step (Roma 3650: «я открываю каждую вкладку
// хронологии увидеть внизу кнопку в чат … ты молодец что оставил только кнопку артефакта но кнопка в чат все же должна существовать у
// каждого шага»): it carries the chat and the step — the door writes their brief for the agent, the bot writes where the person was
// (912-3). Artifacts come in 912-7 — until then «Артефакты» says there are none. The data comes from the tree's door after the screen.

import { FileText } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { ThreadTimeline } from "@/_tools/thread-timeline/client/thread-timeline.client"
import type { ThreadTimelineUi, TimelineStep } from "@/_tools/thread-timeline/types/thread-timeline"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { TgToChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import type { Numbers, TreeFile, TreeStep } from "../../../_libs/threads"
import { TgNumbers } from "./numbers.client"
import type { TreeUi } from "./ui.i18n"

type Data = { numbers: Numbers; file: TreeFile; steps: TreeStep[] }

export function TgFile({ lang, at, path, href, ui, timeline, toChat }: {
  lang: string; at: string; path: string[]; href: string; ui: TreeUi; timeline: ThreadTimelineUi; toChat: string
}) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [asked, setAsked] = useState(false)
  const inside = useInsideTelegram()
  const thread = at.split("/").at(-1) ?? ""

  const load = useCallback(() => {
    let live = true
    setFailed(false)
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean } & Partial<Data>) => {
        if (!live) return
        if (j.ok && j.numbers && j.file && j.steps) setData({ numbers: j.numbers, file: j.file, steps: j.steps })
        else setFailed(true)
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [lang, at])
  useEffect(() => load(), [load])

  // 912-3: at the bottom of every opened step — the way to the chat about it (drawn only inside Telegram, where the chat is)
  const toStep = useCallback((s: TimelineStep) => (
    <TgToChat compact hint="" label={toChat} lang={lang} section={{ path, href, thread, event: s.id }} />
  ), [toChat, lang, path, href, thread])

  return (
    <div className="flex flex-col gap-5" data-block="tg-file" data-tg-file={data ? "ready" : failed ? "failed" : "loading"}>
      <TgNumbers numbers={data?.numbers ?? null} ui={ui.numbers} />
      <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" data-tg-artifacts="" onClick={() => setAsked(true)} variant="secondary">
        <FileText aria-hidden className="size-5" />{ui.artifacts}
      </Button>
      {asked ? <Alert data-block="tg-file-no-artifacts" role="status"><AlertDescription>{ui.noArtifacts}</AlertDescription></Alert> : null}
      {failed ? <Alert data-block="tg-file-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
      {failed ? null : <ThreadTimeline action={inside ? toStep : undefined} className="bg-[var(--tg-card)]" lang={lang} steps={data?.steps ?? null} ui={timeline} />}
    </div>
  )
}
