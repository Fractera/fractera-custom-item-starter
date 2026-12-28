"use client"
// A file of the tool thread-timeline: one step as its own card — the look Roma approved in the 916 mock (Telegram 4004; asked again in
// 4056: «карточку хронологии я должен быть уверен что ты делаешь в новом стиле»): a dot of its status colour and its story label («С чего
// началось», «Что решили» …) with its time on the right; the title; what came back as a paragraph and the result as points; its photos
// and videos; its place (917); the status at the bottom. The fold of 912-3 stays (3624: «кнопка которая открывает их вниз»): it opens the
// whole text, the task and what the place offers at the end (the way to the chat, 3650); one step is open at a time (3655). A step of the
// chat lists its branch inside its card (1.5.0: a letter has an envelope for the dot and a quiet line for the chip); a fork deeper than one level is the big card of its diagram (3570, 3656).

import { ChevronDown, Mail, MapPin } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"
import { depthBelow, labelOf, pointsOf, subtreeOf, type ThreadTimelineUi, type TimelineStep } from "../types/thread-timeline"
import { TimelineScheme } from "./timeline-scheme.client"
import { CHIP, DOT, TONE } from "./tone"

/** What every card of one timeline shares: its words, the branches, the times and what an opened step offers. */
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
  /** 1.3.0: the matter's oldest step — its label is «how it started» */
  startId: string | null
  /** the surface of a card — the place's own card colour */
  surface?: string
  /** the one opened step of the timeline (Roma, Telegram 3655: «если одна вкладка шага открыта то другая вкладка шага закрывается») */
  openId: string | null
  onOpen: (id: string | null) => void
}

const SMALL = "text-[length:var(--fs-small)] leading-normal text-foreground/80"

/** A step's photos and videos, through the caller's door. */
function StepMedia({ step, src }: { step: TimelineStep; src: (id: string) => string }) {
  return (
    <div className="mt-2.5 flex flex-col gap-2" data-block="thread-timeline-media">
      {step.media!.map((m) => m.type.startsWith("video/") ? (
        <video className="aspect-video w-full rounded-lg bg-muted object-cover" controls data-block="thread-timeline-video" key={m.id} playsInline preload="metadata" src={src(m.id)} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- the person's own photo through the locked door, never optimised by a shared cache
        <img alt="" className="w-full rounded-lg bg-muted object-cover" data-block="thread-timeline-photo" key={m.id} loading="lazy" src={src(m.id)} />
      ))}
    </div>
  )
}

export function TimelineStepRow({ step, view, level }: { step: TimelineStep; view: StepView; level: 0 | 1 }) {
  const { ui, kids } = view
  const open = view.openId === step.id
  const top = level === 0
  const branch = top ? kids.get(step.id) ?? [] : []
  // a fork deeper than one level is one big card that opens its diagram over the whole screen (Roma 3656); a shallow branch is listed
  const deep = top && depthBelow(step.id, kids) > 1
  const got = step.got?.trim() ?? ""
  const points = pointsOf(step.result)
  const task = step.task?.trim() ?? ""
  const action = view.action ? view.action(step) : null
  const foldable = Boolean(task || action || got.length > 160 || points.length > 3)
  const time = view.timeOf(step)
  const placed = step.place && (step.place.name || step.place.lat !== null)

  return (
    <Collapsible
      className={cn(TONE[step.status], top ? cn("rounded-xl bg-card px-4 py-3", view.surface) : "mt-2.5 rounded-lg bg-muted/50 px-3 py-2.5")}
      data-block="thread-timeline-step"
      data-status={step.status}
      onOpenChange={(v) => view.onOpen(v ? step.id : null)}
      open={open}
    >
      <div className="flex items-center justify-between gap-3 text-[length:var(--fs-eyebrow)] uppercase tracking-wider text-muted-foreground" data-block="thread-timeline-head">
        <span className="flex min-w-0 items-center gap-2" data-block="thread-timeline-label">
          {step.sign === "letter"
            ? <Mail aria-hidden className="size-[1.125rem] shrink-0 text-primary" data-block="thread-timeline-sign" />
            : <span aria-hidden className={DOT} data-block="thread-timeline-dot" />}
          <span className="truncate">{labelOf(step, ui, step.id === view.startId)}</span>
        </span>
        {time ? <span className="shrink-0 tabular-nums" data-block="thread-timeline-time">{time}</span> : null}
      </div>
      <p className={cn("mt-1.5 text-pretty font-semibold leading-snug", top ? "text-[length:var(--fs-body)]" : "text-[length:var(--fs-small)]")} data-block="thread-timeline-text">{step.text}</p>
      {got ? <p className={cn("mt-1 whitespace-pre-line text-pretty", SMALL, open ? null : "line-clamp-4")} data-block="thread-timeline-got">{got}</p> : null}
      {points.length > 1 ? (
        <ul className={cn("mt-1.5 flex list-disc flex-col gap-0.5 pl-5", SMALL)} data-block="thread-timeline-points">
          {(open ? points : points.slice(0, 3)).map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      ) : points.length ? <p className={cn("mt-1 whitespace-pre-line text-pretty", SMALL)} data-block="thread-timeline-result">{points[0]}</p> : null}
      {view.mediaSrc && step.media?.length ? <StepMedia src={view.mediaSrc} step={step} /> : null}
      {placed ? (
        <div className="mt-2 flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="thread-timeline-place">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{step.place!.name || ui.placeUnnamed}</span>
          {view.placeAction ? view.placeAction(step) : null}
        </div>
      ) : null}
      <div className="mt-2.5 flex min-h-8 items-center justify-between gap-2" data-block="thread-timeline-foot">
        {step.why?.trim()
          ? <p className="min-w-0 text-pretty text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="thread-timeline-why">{step.why}</p>
          : <Badge className={CHIP} data-block="thread-timeline-status" variant="secondary">{ui.statuses[step.status]}</Badge>}
        {foldable ? (
          <CollapsibleTrigger asChild>
            <Button aria-label={open ? ui.close : ui.open} className="-mr-2 text-muted-foreground" size="icon" variant="ghost">
              <ChevronDown aria-hidden className="transition-transform duration-200 group-data-[state=open]/button:rotate-180 motion-reduce:transition-none" />
            </Button>
          </CollapsibleTrigger>
        ) : null}
      </div>
      <CollapsibleContent data-block="thread-timeline-fold">
        {task || action ? (
          <div className="mt-2.5 flex flex-col gap-3 border-t border-border/60 pt-3" data-block="thread-timeline-detail">
            {task ? (
              <div className="flex flex-col gap-0.5" data-block="thread-timeline-field">
                <span className="text-[length:var(--fs-small)] font-medium text-muted-foreground">{ui.fields.task}</span>
                <span className="whitespace-pre-line text-[length:var(--fs-body)] leading-normal">{task}</span>
              </div>
            ) : null}
            {action}
          </div>
        ) : null}
      </CollapsibleContent>
      {deep ? <TimelineScheme below={subtreeOf(step.id, kids)} branches={branch.length} lang={view.lang} metaOf={view.metaOf} root={step} ui={ui} /> : null}
      {branch.length && !deep ? (
        <div className="flex flex-col" data-block="thread-timeline-branch">
          {branch.map((k) => <TimelineStepRow key={k.id} level={1} step={k} view={view} />)}
        </div>
      ) : null}
    </Collapsible>
  )
}
