// @local — «Сейчас нельзя» (core step 1012-2, the agreed screen 5): the head from the server, the rest asks the door.
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { browserWords } from "../../../_libs/words.i18n"
import { Why } from "./why.client"

export function Widget({ lang }: { lang: string }) {
  const w = browserWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="browser-why">
      <TgBranchHead back={{ href: `/${lang}/browser`, label: w.back }} line={w.whyLine} title={w.whyTitle} />
      <Why lang={lang} words={w} />
    </div>
  )
}
