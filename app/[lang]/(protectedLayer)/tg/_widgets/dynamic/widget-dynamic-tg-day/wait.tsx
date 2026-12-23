// @local — a day's screen before its day is here (core step 1006-4): the clock, the scale and the sheet as quiet shapes, so nothing jumps when they come.
import { Skeleton } from "@/components/ui/skeleton"

export function DayWait({ label, map = false }: { label: string; map?: boolean }) {
  if (map) {
    return (
      <div aria-busy="true" aria-label={label} className="flex flex-1 flex-col gap-6 px-3" data-block="tg-day-reading" role="status">
        <Skeleton className="h-[27rem] w-full rounded-xl" />
        <Skeleton className="min-h-72 w-full flex-1 rounded-xl" />
      </div>
    )
  }
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-1 flex-col gap-2 px-3" data-block="tg-day-reading" role="status">
      <div className="flex h-14 items-center justify-center" data-block="tg-day-reading-clock"><Skeleton className="h-10 w-32" /></div>
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="mt-1 min-h-72 w-full flex-1 rounded-t-2xl" />
    </div>
  )
}
