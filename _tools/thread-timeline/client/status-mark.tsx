// A file of the tool thread-timeline: the status mark of a step (node step 912-3; Roma, Telegram 3624, the mockup 4b): planned — a clock, in
// progress — an arc in the accent, done — a check. One mark for the list and the diagram.

import { CircleCheck, Clock, LoaderCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { StepStatus } from "../types/thread-timeline"

/** The colour of a status — the one accent belongs to the step that moves now. */
export const STATUS_TONE: Record<StepStatus, string> = { planned: "text-muted-foreground", active: "text-primary", done: "text-foreground" }

export function StatusMark({ status, className }: { status: StepStatus; className?: string }) {
  const Icon = status === "planned" ? Clock : status === "active" ? LoaderCircle : CircleCheck
  return <Icon aria-hidden className={cn("size-5 shrink-0", STATUS_TONE[status], className)} data-block="thread-timeline-mark" />
}
