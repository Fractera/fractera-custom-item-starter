// @local — «Правила почты» (core step 1015; Roma, 2026-12-26, Telegram 4896): the fifth step of the connection and a page of the mail's settings alike; the words from the server, the rest asks the door.
import { mailWords } from "../../../_libs/words.i18n"
import { rulesWords } from "../../../_libs/rules.i18n"
import { Rules } from "./rules.client"

export function Widget({ lang }: { lang: string }) {
  return <Rules lang={lang} r={rulesWords(lang)} w={mailWords(lang)} />
}
