// @part tg-plate — a plate of the home that needs the person (core step 1012-2, the browser's; 1015, «Ждут вас», the agreed screens 1 and 2): a sign on orange with a mark on its corner, what it is, one sentence. With a key of its own it
// opens by the words and acts by the key; without one the whole plate is the way, and an arrow says so. Two unlike things are two plates with air between them (Roma, 2026-12-26, Telegram 4768).
import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import Link from "@/components/tg/tg-link.client"

/** `data-block` of the caller is its address on the page; `sign` — its icon; `mark` — a number or «!» on the sign's corner; `alert` — the sentence has just changed because of a press; `children` — the key. */
export function TgPlate({ href, sign, mark, title, text, alert, children, ...rest }: { href: string; sign: ReactNode; mark?: string | null; title: string; text: string; alert?: boolean; children?: ReactNode; [attr: `data-${string}`]: string | undefined }) {
  return (
    // the first stands close under the group it belongs to, the next one keeps the air of two different things; as high with one line as with two
    <section className="-mt-3.5 flex min-h-[5.125rem] items-stretch rounded-xl border border-(--tg-tile-orange) bg-[color-mix(in_oklab,var(--tg-tile-orange)_13%,var(--tg-card))] [[data-tg-plate]+&]:-mt-2" data-block="tg-plate" data-tg-plate="" {...rest}>
      <Link className="flex min-w-0 flex-1 items-center gap-3 rounded-[inherit] px-3 py-2.5 active:bg-(--tg-tile-orange)/10" href={href}>
        <span className="relative grid size-[42px] shrink-0 place-items-center rounded-[11px] bg-(--tg-tile-orange) text-(--tg-tile-fg)">
          {sign}
          {mark ? <span className="-top-2 -right-2 absolute grid h-[21px] min-w-[21px] place-items-center rounded-full border-2 border-[var(--tg-page)] bg-(--tg-tile-red) px-0.5 font-bold text-[13px] tabular-nums leading-none">{mark}</span> : null}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-px">
          <span className="truncate font-semibold text-[length:var(--fs-body)] leading-tight">{title}</span>
          <span className="text-pretty text-[length:var(--fs-small)] text-foreground leading-snug" role={alert ? "alert" : undefined}>{text}</span>
        </span>
        {children ? null : <ChevronRight aria-hidden className="size-4 shrink-0 opacity-60" />}
      </Link>
      {children ? <div className="flex shrink-0 items-center pr-3" data-block="tg-plate-act">{children}</div> : null}
    </section>
  )
}
