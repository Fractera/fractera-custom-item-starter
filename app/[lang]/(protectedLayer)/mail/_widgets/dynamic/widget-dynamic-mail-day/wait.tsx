// @local — the mail of a day before its letters are here (core step 1015): the head and the groups as quiet shapes of the same height, so nothing jumps when they come.
import { Skeleton } from "@/components/ui/skeleton"

const Rows = ({ n }: { n: number }) => <div className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="mail-wait-rows">{Array.from({ length: n }, (_, i) => <div className="flex h-[76px] items-center gap-3 px-4" data-block="mail-wait-row" key={i}><Skeleton className="size-9 rounded-[10px]" /><div className="flex flex-1 flex-col gap-2" data-block="mlwt1"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-48" /></div></div>)}</div>

export function DayWait({ whole = false }: { whole?: boolean }) {
  return (
    <div aria-busy="true" className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-wait" role="status">
      {whole ? <div className="px-3 pt-2 pb-2" data-block="mail-wait-head"><div className="h-[6.4rem] rounded-xl bg-[var(--tg-card)]" data-block="mlwt2" /></div> : null}
      <div className="flex flex-col gap-5 px-3 pt-6" data-block="mail-wait-body"><Rows n={2} /><Rows n={2} /></div>
    </div>
  )
}
