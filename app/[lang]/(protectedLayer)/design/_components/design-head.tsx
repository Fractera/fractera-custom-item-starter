// @local — the head of a screen of the design studio (core step 950-3): the way back, the large title, one quiet line. The studio has no
// drawer of its own — it opens from the Mini App's «Строительство» and from the core's panel — so its head carries no ☰ (the Mini App's
// `TgHead` needs the drawer of `tg-shell`).

import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { H1, Small } from "@/components/ui/typography"

export function DesignHead({ title, line, back }: { title: string; line?: string | null; back?: { href: string; label: string } | null }) {
  return (
    <div className="flex flex-col gap-1 px-4 pt-3 pb-1" data-block="design-head">
      {back ? (
        <Link className="-ml-1.5 flex h-9 w-fit items-center gap-0.5 text-primary" data-block="design-head-back" href={back.href}>
          <ChevronLeft aria-hidden className="size-5" />
          <span className="truncate">{back.label}</span>
        </Link>
      ) : null}
      <H1 data-block="design-head-title" className="min-w-0 py-0.5">{title}</H1>
      {line ? <Small data-block="design-head-line" className="text-pretty">{line}</Small> : null}
    </div>
  )
}
