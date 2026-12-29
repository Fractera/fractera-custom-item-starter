"use client"
// @part tool-thread-timeline — the timeline of a chat (a thread): its steps newest on top, each with its status and folding open into the
// task · what came back · the result; a step's branch below it, a branch deeper than one level as a diagram (node step 912-3; Roma,
// Telegram 3570, 3624, the mockup 4b approved 3630). The tool knows nothing of where it stands: the steps, the words and the language
// come in; what an opened step offers at its end (a way to the chat about it) comes in as `action`. `steps` null — still loading.
// 916: `next` — an open matter's next contact (its minute from the caller's calendar) drawn on top in its own look, before every step.
// 1.3.0 (Roma, Telegram 4056: the card approved in 4004 must be the look, not only the content): every step is its own card with its story
// label and its status colour, newest on top; `className` is the surface of each card; `nextActions` — the next contact's buttons.
// 2.0.0 (core step 1036-5; Roma, Telegram 5894): `clock` — the wall every hour here is read off, the person's and never the device's.

import { useMemo, useState, type ReactNode } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Eyebrow } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { branchesOf, type ThreadTimelineUi, type TimelineStep } from "../types/thread-timeline"
import { soonOf, stampOf, whenOf, type TimelineClock } from "../types/when"
import { TimelineNext, type TimelineNextAction, type TimelineNextStep } from "./timeline-next"
import { TimelineStepRow, type StepView } from "./timeline-step.client"

export function ThreadTimeline({ steps, lang, ui, clock, action, className, next, nextAction, nextActions, mediaSrc, placeAction }: {
  steps: TimelineStep[] | null
  /** 2.0.0: the clock of the person these steps belong to; in an element — its `useClock()` */
  clock: TimelineClock
  /** 917: what a step's place offers (a map button) */
  placeAction?: (step: TimelineStep) => ReactNode
  /** 916: where a step's photo or video is read from (the caller's locked door) */
  mediaSrc?: (id: string) => string
  /** 916: the next contact of an open matter; none — a closed or quiet one */
  next?: TimelineNextStep | null
  /** what the next contact's card offers at its end */
  nextAction?: ReactNode
  /** 1.3.0: the next contact's buttons in one row — «Другое время», «Не напоминать» (what a press does is the caller's) */
  nextActions?: TimelineNextAction[]
  lang: string
  ui: ThreadTimelineUi
  action?: (step: TimelineStep) => ReactNode
  /** the surface of every card — the place's own card colour (default: the card token) */
  className?: string
}) {
  const tree = useMemo(() => (steps ? branchesOf(steps) : null), [steps])
  // one opened step at a time (Roma, Telegram 3655): opening a step folds the one that was open
  const [openId, setOpenId] = useState<string | null>(null)
  const view = useMemo<StepView | null>(() => {
    if (!tree) return null
    // a planned step — the calendar's minute or nothing (when it was written is not when it will be); in progress — since when
    const timeOf = (s: TimelineStep) => {
      if (s.status === "planned") return s.soon ? soonOf(s.soon, lang, clock) : ""
      if (s.status === "active") {
        const since = whenOf(s.happened ?? s.at, lang, ui.yesterday, clock)
        return since === ui.yesterday ? ui.sinceYesterday : ui.since.replace("{when}", since)
      }
      return stampOf(s.happened ?? s.at, lang, ui.yesterday, clock)
    }
    // the matter's oldest step is «how it started» (roots come newest first)
    const startId = tree.roots.at(-1)?.id ?? null
    return { ui, lang, kids: tree.kids, timeOf, metaOf: (s) => [ui.statuses[s.status], timeOf(s)].filter(Boolean).join(" · "), action, mediaSrc, placeAction, startId, surface: className, openId, onOpen: setOpenId }
  }, [tree, lang, ui, clock, action, mediaSrc, placeAction, className, openId])

  return (
    <section className="flex flex-col gap-2.5" data-block="thread-timeline">
      <div className="-mb-1 flex items-baseline justify-between gap-3 px-2" data-block="thread-timeline-top">
        <Eyebrow className="tracking-wider text-muted-foreground" data-block="thread-timeline-title">{ui.title}</Eyebrow>
        <span className="text-[length:var(--fs-eyebrow)] uppercase tracking-wider text-muted-foreground">{ui.newestFirst}</span>
      </div>
      {next ? <TimelineNext action={nextAction} actions={nextActions} clock={clock} lang={lang} next={next} ui={ui} /> : null}
      <div className="flex flex-col gap-2.5" data-block="thread-timeline-list" data-thread-timeline={tree ? "ready" : "loading"}>
        {!tree || !view ? (
          <div aria-busy="true" aria-label={ui.loading} className="flex flex-col gap-2.5" data-block="thread-timeline-wait" role="status">
            {[0, 1].map((i) => (
              <div className={cn("flex flex-col gap-2.5 rounded-xl bg-card px-4 py-3.5", className)} data-block="thread-timeline-wait-card" key={i}>
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
              </div>
            ))}
          </div>
        ) : tree.roots.length ? (
          tree.roots.map((s) => <TimelineStepRow key={s.id} level={0} step={s} view={view} />)
        ) : (
          <p className={cn("rounded-xl bg-card px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground", className)} data-block="thread-timeline-empty">{ui.empty}</p>
        )}
      </div>
    </section>
  )
}
