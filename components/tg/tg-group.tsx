// @local — the group and the note of `tg-list`, with no icon map (core step 1013-2): the server's list and the browser's one share them.
import type { ReactNode } from "react"
import { ItemGroup } from "@/components/ui/item"
import { Eyebrow } from "@/components/ui/typography"

/** A group: its head on the left, a quiet note on the right, the card of rows, and an optional line under the card. `head` — a head of
 *  its own instead of the title (984: the day with its calendar, `tg-day.client.tsx`). */
export function TgGroup({ title, aside, foot, head, children }: { title?: string | null; aside?: string | null; foot?: ReactNode; head?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5" data-block="tg-group">
      {head ?? (title ? (
        <div className="flex items-baseline justify-between gap-3 px-4" data-block="tg-group-head">
          <Eyebrow data-block="zk9y8" className="text-muted-foreground tracking-wider">{title}</Eyebrow>
          {aside ? <span className="text-[length:var(--fs-eyebrow)] text-muted-foreground uppercase tracking-wider tabular-nums">{aside}</span> : null}
        </div>
      ) : null)}
      <ItemGroup className="overflow-hidden rounded-xl bg-[var(--tg-card)] [&>:first-child]:before:hidden" data-block="tg-group-card">{children}</ItemGroup>
      {foot}
    </section>
  )
}

/** A quiet note in a card — an empty list says what will appear and how. */
export function TgNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-[var(--tg-card)] px-4 py-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="tg-note">{children}</p>
}
