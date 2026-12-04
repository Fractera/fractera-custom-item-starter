"use client"
// A file of the tool thread-timeline: a fork whose branch goes deeper than one level (node step 912-3; Roma, Telegram 3570: «в случае если
// задача больше чем один уровень запустить … React Flow»; 3656: «твой интерфейс перегружен … показать большую серую карточку с логотипом
// … много веток … при нажатии … вместо того чтобы в этом маленьком квадрате открывать React Flow ты откроешь его на всю область»): in the
// timeline one big gray card — the mark, «Схема ветки», how many branches and steps; its press opens the diagram over the whole screen.
// The flow view is a part of this tool's recipe and is loaded only on that press — a Telegram WebView pays for React Flow only then.

import { ChevronRight, Workflow } from "lucide-react"
import dynamic from "next/dynamic"
import { useCallback, useMemo, useState } from "react"
import type { FlowItem } from "@/_tools/flow-view/types/flow-view"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { pluralOf, type StepStatus, type ThreadTimelineUi, type TimelineStep } from "../types/thread-timeline"
import { StatusMark } from "./status-mark"

const FlowView = dynamic(() => import("@/_tools/flow-view/client/flow-view.client").then((m) => m.FlowView), {
  ssr: false,
  loading: () => <Skeleton className="m-4 flex-1 rounded-lg" data-block="thread-timeline-scheme-wait" />,
})

const TONE = { active: "accent", planned: "muted", done: "plain" } as const

export function TimelineScheme({ root, below, branches, lang, ui, metaOf }: {
  root: TimelineStep
  /** every step below the fork, at any depth */
  below: TimelineStep[]
  /** how many branches leave the fork */
  branches: number
  lang: string
  ui: ThreadTimelineUi
  /** the short line of a box — its status and time */
  metaOf: (s: TimelineStep) => string
}) {
  const [open, setOpen] = useState(false)
  const line = `${pluralOf(ui.branches, branches, lang)} · ${pluralOf(ui.steps, below.length, lang)}`
  const { items, status } = useMemo(() => {
    const all = [root, ...below].sort((a, b) => (a.happened ?? a.at) - (b.happened ?? b.at) || (a.id < b.id ? -1 : 1))
    return {
      status: new Map<string, StepStatus>(all.map((s) => [s.id, s.status])),
      items: all.map((s): FlowItem => ({ id: s.id, parent: s.id === root.id ? null : s.parent, title: s.text, meta: metaOf(s), tone: TONE[s.status] })),
    }
  }, [root, below, metaOf])
  const iconOf = useCallback((it: FlowItem) => <StatusMark className="size-4" status={status.get(it.id) ?? "done"} />, [status])

  return (
    <>
      <Button className="mt-2 h-auto w-full justify-start gap-3 whitespace-normal rounded-xl px-3 py-3 text-left" data-block="thread-timeline-scheme-card" onClick={() => setOpen(true)} variant="secondary">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-background/70 text-primary [&_svg]:size-5"><Workflow /></span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[length:var(--fs-body)] font-medium leading-snug">{ui.scheme}</span>
          <span className="text-[length:var(--fs-small)] font-normal text-muted-foreground">{line}</span>
        </span>
        <ChevronRight aria-hidden className="shrink-0 text-muted-foreground" />
      </Button>
      <Sheet onOpenChange={setOpen} open={open}>
        <SheetContent className="h-[100dvh] gap-0 p-0" data-block="thread-timeline-scheme-sheet" side="bottom">
          <SheetHeader className="border-b px-4 py-3 pr-12" data-block="thread-timeline-scheme-head">
            <SheetTitle className="text-left leading-snug">{root.text}</SheetTitle>
            <SheetDescription className="text-left">{line}</SheetDescription>
          </SheetHeader>
          {open ? (
            <div className="flex min-h-0 flex-1 flex-col" data-block="thread-timeline-scheme">
              <FlowView className="h-full flex-1" fit={0.6} iconOf={iconOf} items={items} label={ui.schemeLabel.replace("{title}", root.text)} />
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
