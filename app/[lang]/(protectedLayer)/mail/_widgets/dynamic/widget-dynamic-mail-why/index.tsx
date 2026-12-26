// @local — «Сейчас нельзя» of the mail (core step 1015, the agreed screen 45): the head from the server, the rest asks the door.
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { mailWords } from "../../../_libs/words.i18n"
import { Why } from "./why.client"

export function Widget({ lang }: { lang: string }) {
  const w = mailWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="mail-why">
      <TgBranchHead back={{ href: `/${lang}/mail`, label: w.back }} line={w.why.line} title={w.why.title} />
      <Why lang={lang} words={w} />
    </div>
  )
}
