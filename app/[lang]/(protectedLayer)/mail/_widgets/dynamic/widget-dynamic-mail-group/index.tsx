// @local — one group of letters, opened from its card in the chat (core step 1015; Roma, 2026-12-26, Telegram 4903): /mail/groups/<rule>.
import { mailWords } from "../../../_libs/words.i18n"
import { rulesWords } from "../../../_libs/rules.i18n"
import { Group } from "./group.client"

export function Widget({ lang, rule }: { lang: string; rule: string }) {
  return <Group lang={lang} r={rulesWords(lang).group} rule={rule} w={mailWords(lang)} />
}
