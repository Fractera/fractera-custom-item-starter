// @part tg-branch-head — the head of a branch that opens from the Mini App and has no drawer of its own: a white band with the way back, the title and one
// quiet line (core step 1012-2, the agreed screens 4–6 of the browser; 1015, the screens 5, 6, 45–48 of the mail).
import { ChevronLeft } from "lucide-react"
import Link from "@/components/tg/tg-link.client"
import { Button } from "@/components/ui/button"
import { H1, H2 } from "@/components/ui/typography"

/** The way back: another screen (`href`), or the step before on this very one (`onPress`). */
export type TgBack = { label: string; href: string; onPress?: undefined } | { label: string; onPress: () => void; href?: undefined }

/** `plain` — on the page itself, with no band and the large title of the Mini App: a screen that is read (one letter, the topics) rather than set. */
export function TgBranchHead({ title, line, back, plain }: { title: string; line: string; back: TgBack; plain?: boolean }) {
  const way = "-ml-1.5 flex h-8 w-fit items-center gap-0.5 text-[length:var(--fs-body)] text-primary", words = <><ChevronLeft aria-hidden className="size-5" />{back.label}</>
  const link = back.onPress ? <Button className={`${way} justify-start px-0 font-normal hover:no-underline`} onClick={back.onPress} type="button" variant="link">{words}</Button> : <Link className={way} href={back.href}>{words}</Link>
  if (plain) return (
    <div className="flex flex-col gap-1 px-4 pt-3 pb-1" data-block="tg-branch-head" data-plain="">
      {link}
      <H1 className="text-balance break-words py-0.5 text-[length:var(--fs-h2)] md:text-[length:var(--fs-h2)] lg:text-[length:var(--fs-h2)]" data-block="tg-branch-head-large">{title}</H1>
      {line ? <p className="break-words text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-branch-head-under">{line}</p> : null}
    </div>
  )
  return (
    <div className="flex flex-col border-border border-b bg-[var(--tg-card)] px-4 pt-3 pb-2.5" data-block="tg-branch-head">
      {link}
      <H2 aria-level={1} className="font-bold text-[length:var(--fs-h3)] leading-tight md:text-[length:var(--fs-h3)]" data-block="tg-branch-head-title" variant="ui">{title}</H2>
      <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-branch-head-line">{line}</p>
    </div>
  )
}
