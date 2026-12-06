"use client"
// A file of the tool thread-timeline: one step of the timeline, as Roma approved it in the mockup 4b (Telegram 3626 → 3630): its status mark on
// the rail, its words and time, the status and one short line, a fold button opening the task · what came back · the result (3624:
// «кнопка которая открывает их вниз»). A step of the chat lists its branch below itself; a fork deeper than one level is one big gray
// card whose press opens its diagram over the whole screen (3570, 3656). One step is open at a time (3655).

import { ChevronDown, MapPin } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { depthBelow, shortLine, subtreeOf, type ThreadTimelineUi, type TimelineStep } from "../types/thread-timeline"
import { StatusMark } from "./status-mark"
import { TimelineScheme } from "./timeline-scheme.client"

/** What every row of one timeline shares: its words, the branches, the times and what an opened step offers. */
export type StepView = {
  ui: ThreadTimelineUi
  lang: string
  kids: Map<string, TimelineStep[]>
  /** the time on the right of a step */
  timeOf: (s: TimelineStep) => string
  /** the short line of a box of the diagram */
  metaOf: (s: TimelineStep) => string
  action?: (s: TimelineStep) => ReactNode
  /** 916: where a step's photo or video is read from — the caller's door; none — the media are not drawn */
  mediaSrc?: (id: string) => string
  /** 917: what a step's place offers — a map button of the caller's; none — the place is only named */
  placeAction?: (s: TimelineStep) => ReactNode
  /** the one opened step of the timeline (Roma, Telegram 3655: «если одна вкладка шага открыта то другая вкладка шага закрывается») */
  openId: string | null
  onOpen: (id: string | null) => void
}

const FIELDS = ["task", "got", "result"] as const

export function TimelineStepRow({ step, view, last, level }: { step: TimelineStep; view: StepView; last: boolean; level: 0 | 1 }) {
  const { ui, kids } = view
  const open = view.openId === step.id
  const branch = level === 0 ? kids.get(step.id) ?? [] : []
  // a fork deeper than one level is one big card that opens its diagram over the whole screen (Roma 3656); a shallow branch is listed
  const deep = level === 0 && depthBelow(step.id, kids) > 1
  const fields = FIELDS.filter((f) => step[f]?.trim())
  const action = view.action ? view.action(step) : null
  const foldable = fields.length > 0 || Boolean(view.action)
  const top = level === 0
  const time = view.timeOf(step)

  return (
    <div className={cn("flex gap-3", top ? "px-4 pt-3" : "pt-2.5")} data-block="thread-timeline-step" data-status={step.status}>
      <div className="flex w-6 shrink-0 flex-col items-center pt-0.5" data-block="thread-timeline-rail">
        <StatusMark className={top ? undefined : "size-4"} status={step.status} />
        {last ? null : <span aria-hidden className="mt-1 w-px flex-1 bg-border" data-block="thread-timeline-line" />}
      </div>
      <Collapsible className={cn("flex min-w-0 flex-1 flex-col gap-1", top && last ? "pb-3" : "pb-2")} data-block="thread-timeline-body" onOpenChange={(v) => view.onOpen(v ? step.id : null)} open={open}>
        <div className="flex items-start gap-2" data-block="thread-timeline-head">
          <div className="flex min-w-0 flex-1 flex-col gap-1" data-block="thread-timeline-words">
            <div className="flex items-baseline justify-between gap-3" data-block="thread-timeline-title-row">
              <span className={cn("min-w-0 font-medium leading-snug", top ? "text-[length:var(--fs-body)]" : "text-[length:var(--fs-small)]")}>{step.text}</span>
              {time ? <span className="shrink-0 text-[length:var(--fs-small)] tabular-nums text-muted-foreground">{time}</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1" data-block="thread-timeline-state">
              <Badge className={step.status === "active" ? "bg-primary/15 text-primary" : undefined} data-block="thread-timeline-status" variant="secondary">{ui.statuses[step.status]}</Badge>
              <span className="min-w-0 text-[length:var(--fs-small)] text-muted-foreground">
                {shortLine(step, ui)}
              </span>
            </div>
          </div>
          {foldable ? (
            <CollapsibleTrigger asChild>
              <Button aria-label={open ? ui.close : ui.open} size="icon" variant="secondary">
                <ChevronDown aria-hidden className="transition-transform duration-200 group-data-[state=open]/button:rotate-180 motion-reduce:transition-none" />
              </Button>
            </CollapsibleTrigger>
          ) : null}
        </div>
        {step.place && (step.place.name || step.place.lat !== null) ? (
          <div className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="thread-timeline-place">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">{step.place.name || ui.placeUnnamed}</span>
            {view.placeAction ? view.placeAction(step) : null}
          </div>
        ) : null}
        {view.mediaSrc && step.media?.length ? (
          <div className="mt-1.5 flex flex-col gap-2" data-block="thread-timeline-media">
            {step.media.map((m) => m.type.startsWith("video/") ? (
              <video className="aspect-video w-full rounded-lg bg-muted object-cover" controls data-block="thread-timeline-video" key={m.id} playsInline preload="metadata" src={view.mediaSrc!(m.id)} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- the person's own photo through the locked door, never optimised by a shared cache
              <img alt="" className="w-full rounded-lg bg-muted object-cover" data-block="thread-timeline-photo" key={m.id} loading="lazy" src={view.mediaSrc!(m.id)} />
            ))}
          </div>
        ) : null}
        <CollapsibleContent data-block="thread-timeline-fold">
          <div className="mt-2 flex flex-col gap-3 rounded-lg bg-muted/40 px-3 py-3" data-block="thread-timeline-detail">
            {fields.map((f) => (
              <div className="flex flex-col gap-0.5" data-block="thread-timeline-field" key={f}>
                <span className="text-[length:var(--fs-small)] font-medium text-muted-foreground">{ui.fields[f]}</span>
                <span className="whitespace-pre-line text-[length:var(--fs-body)] leading-normal">{step[f]}</span>
              </div>
            ))}
            {action}
          </div>
        </CollapsibleContent>
        {deep ? <TimelineScheme below={subtreeOf(step.id, kids)} branches={branch.length} lang={view.lang} metaOf={view.metaOf} root={step} ui={ui} /> : null}
        {branch.length && !deep ? (
          <div className="flex flex-col" data-block="thread-timeline-branch">
            {branch.map((k, i) => <TimelineStepRow key={k.id} last={i === branch.length - 1} level={1} step={k} view={view} />)}
          </div>
        ) : null}
      </Collapsible>
    </div>
  )
}
