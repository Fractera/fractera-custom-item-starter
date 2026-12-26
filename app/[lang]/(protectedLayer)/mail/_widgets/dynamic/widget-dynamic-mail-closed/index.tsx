// @local — «Не читать» (core step 1015, the agreed screen 47): the head from the server, the rest asks the door.
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { mailWords } from "../../../_libs/words.i18n"
import { ClosedList } from "./closed.client"

export function Widget({ lang }: { lang: string }) {
  const w = mailWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="mail-closed">
      <TgBranchHead back={{ href: `/${lang}/mail/box`, label: w.back }} line={w.closed.line} title={w.closed.title} />
      <ClosedList lang={lang} words={w} />
    </div>
  )
}
