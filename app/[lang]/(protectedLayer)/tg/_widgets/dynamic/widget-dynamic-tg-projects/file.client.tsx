"use client"
// @local — a file (a chat) of the Mini App's Projects tree (node step 912-2; Roma, Telegram 3614: «Кнопки перейти в чат, открыть сайт
// должны быть видны только … когда мы провалились в файл. Перейти в чат сохраняется а открыть сайт будет называться артефакты»): its
// three numbers (its records, steps with a Cron task, today's), «Перейти в чат» and «Артефакты», its steps newest on top with their status
// (3624: planned · in progress · done). The timeline with folding and React Flow come in 912-3, artifacts in 912-7 — until then
// «Артефакты» says there are none and the dialog is below. The data comes from the tree's door after the screen is shown.

import { FileText } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ItemGroup } from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { Eyebrow } from "@/components/ui/typography"
import { TgToChat } from "../../../_components/tg-to-chat.client"
import type { Numbers, TreeFile, TreeStep } from "../../../_libs/threads"
import { TgNumbers } from "./numbers.client"
import type { TreeUi } from "./ui.i18n"
import { soonOf, whenOf } from "./when"

type Data = { numbers: Numbers; file: TreeFile; steps: TreeStep[] }

export function TgFile({ lang, at, path, href, ui, toChat }: { lang: string; at: string; path: string[]; href: string; ui: TreeUi; toChat: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [asked, setAsked] = useState(false)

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

  return (
    <div className="flex flex-col gap-5" data-block="tg-file" data-tg-file={data ? "ready" : failed ? "failed" : "loading"}>
      <TgNumbers numbers={data?.numbers ?? null} ui={ui.numbers} />
      <div className="grid grid-cols-2 gap-3 has-[>*:only-child]:grid-cols-1" data-block="tg-file-actions">
        <TgToChat hint="" label={toChat} lang={lang} section={{ path, href }} />
        <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" data-tg-artifacts="" onClick={() => setAsked(true)} variant="secondary">
          <FileText aria-hidden className="size-5" />{ui.artifacts}
        </Button>
      </div>
      {asked ? <Alert data-block="tg-file-no-artifacts" role="status"><AlertDescription>{ui.noArtifacts}</AlertDescription></Alert> : null}
      {failed ? <Alert data-block="tg-file-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
      <section className="flex flex-col gap-1.5" data-block="tg-file-steps">
        <div className="flex items-baseline justify-between gap-3 px-4" data-block="tg-file-steps-head">
          <Eyebrow data-block="tg-file-steps-title" className="text-muted-foreground tracking-wider">{ui.timeline}</Eyebrow>
          <span className="text-[length:var(--fs-eyebrow)] text-muted-foreground uppercase tracking-wider">{ui.newestFirst}</span>
        </div>
        <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-file-steps-card">
          {!data && !failed ? [0, 1].map((i) => (
            <div className="flex flex-col gap-2 px-4 py-3" data-block="tg-file-skeleton" key={i}>
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-3.5 w-5/6" />
            </div>
          )) : null}
          {data && !data.steps.length ? <p className="px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-file-empty">{ui.emptyFile}</p> : null}
          {data?.steps.map((s, i) => (
            <div className={i > 0 ? "relative flex flex-col gap-1 px-4 py-3 before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-border" : "flex flex-col gap-1 px-4 py-3"} data-block="tg-file-step" key={s.id}>
              <div className="flex items-baseline justify-between gap-3" data-block="tg-file-step-head">
                <span className="font-medium text-[length:var(--fs-small)]">{ui.kinds[s.kind as keyof TreeUi["kinds"]] ?? s.kind}</span>
                <span className="shrink-0 text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{s.status === "planned" && s.soon ? soonOf(s.soon, lang) : whenOf(s.at, lang, ui.yesterday)}</span>
              </div>
              <Badge data-block="anpwc" className={s.status === "active" ? "bg-primary/15 text-primary" : undefined} variant="secondary">{ui.statuses[s.status]}</Badge>
              <p data-block="f8uw4" className="text-[length:var(--fs-body)] leading-normal">{s.text}</p>
            </div>
          ))}
        </ItemGroup>
      </section>
    </div>
  )
}
