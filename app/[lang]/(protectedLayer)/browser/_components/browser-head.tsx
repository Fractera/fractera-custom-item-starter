// @local — the head of a screen of «Работа в браузере» (core step 1012-2, the agreed screens 4–6): a white band with the way back, the title and one quiet
// line. No ☰: the branch has no drawer, it opens from the Mini App's home.
import { ChevronLeft } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { H2 } from "@/components/ui/typography"

export function BrowserHead({ title, line, back }: { title: string; line: string; back: { href: string; label: string } }) {
  return (
    <div className="flex flex-col border-border border-b bg-[var(--tg-card)] px-4 pt-3 pb-2.5" data-block="browser-head">
      <Link className="-ml-1.5 flex h-8 w-fit items-center gap-0.5 text-[length:var(--fs-body)] text-primary" href={back.href}>
        <ChevronLeft aria-hidden className="size-5" />{back.label}
      </Link>
      <H2 aria-level={1} className="font-bold text-[length:var(--fs-h3)] leading-tight md:text-[length:var(--fs-h3)]" data-block="browser-head-title" variant="ui">{title}</H2>
      <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="browser-head-line">{line}</p>
    </div>
  )
}
