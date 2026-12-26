// @local — «Настройки почты» (core step 1015, the agreed screen 46): the head from the server, the rest asks the door.
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { mailWords } from "../../../_libs/words.i18n"
import { Box } from "./box.client"

export function Widget({ lang }: { lang: string }) {
  const w = mailWords(lang)
  return (
    <div className="flex flex-col pb-10" data-app-column="" data-block="mail-box">
      <TgBranchHead back={{ href: `/${lang}/mail`, label: w.back }} line="Gmail" title={w.box.title} />
      <Box lang={lang} words={w} />
    </div>
  )
}
