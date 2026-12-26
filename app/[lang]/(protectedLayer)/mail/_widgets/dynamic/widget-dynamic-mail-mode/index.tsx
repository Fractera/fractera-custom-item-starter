// @local — «Как разбирать» (core step 1015, the agreed screen 48; Roma, 2026-12-26, Telegram 4735: «нужны оба решения использовать турбо или нет»): the usual mode works, Turbo is the last part of the mail and says so. All of it
// comes from the server: there is nothing to ask until Turbo has a key to take.
import { Zap } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgDock } from "@/components/tg/tg-dock"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { mailWords } from "../../../_libs/words.i18n"

export function Widget({ lang }: { lang: string }) {
  const w = mailWords(lang), m = w.mode, box = `/${lang}/mail/box`
  const lines = (list: string[]) => list.map((l) => <li data-block="mail-mode-line" key={l}>{l}</li>)
  const card = "flex flex-col gap-2 rounded-xl bg-[var(--tg-card)] px-3.5 py-3.5"
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-mode">
      <TgBranchHead back={{ href: box, label: w.back }} line={m.line} title={m.title} />
      <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-mode-body">
        <section aria-current="true" className={cn(card, "ring-2 ring-primary")} data-block="mail-mode-usual">
          <p className="flex items-baseline justify-between gap-3" data-block="mlmd1"><span className="font-semibold text-[length:var(--fs-body)]">{m.usual}</span><span className="font-medium text-[length:var(--fs-small)] text-primary">{m.on}</span></p>
          <ul className="flex flex-col gap-1.5 text-pretty text-[length:var(--fs-small)] leading-snug" data-block="mlmd2">{lines(m.usualLines)}</ul>
        </section>
        <section className={card} data-block="mail-mode-turbo">
          <p className="flex items-center justify-between gap-3" data-block="mlmd3"><span className="flex items-center gap-1.5 font-semibold text-[length:var(--fs-body)]"><Zap aria-hidden className="size-4 fill-(--tg-tile-orange) text-(--tg-tile-orange)" />{m.turbo}</span><span className="flex items-center gap-2 text-[length:var(--fs-small)] text-muted-foreground">{m.key}<Badge data-block="mlmd4" variant="secondary">{m.soon}</Badge></span></p>
          <ul className="flex flex-col gap-1.5 text-pretty text-[length:var(--fs-small)] leading-snug" data-block="mlmd5">{lines(m.turboLines)}</ul>
        </section>
        <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mlmd6">{m.note}</p>
      </div>
      <div className="mt-auto px-3" data-block="mlmd7"><TgDock name="mail-mode"><Link className={cn(buttonVariants(), "h-12 w-full rounded-[13px] font-semibold text-[length:var(--fs-body)]")} href={box}>{m.keep}</Link></TgDock></div>
    </div>
  )
}
