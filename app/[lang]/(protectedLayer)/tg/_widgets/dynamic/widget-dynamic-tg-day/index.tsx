// @local — «План», «Дела» and «Карта дня» of this element's Mini App (core steps 987-0, 1006-4, 1006-6; Roma, Telegram 2508–2548, 3955): the server's half — the words and
// the signs of the groups, drawn here so the browser never ships lucide's whole map; the day itself is the island's.
import type { ReactNode } from "react"
import { TgIcon } from "@/components/tg/tg-list"
import { tgDayUi } from "../../../_components/tg-day.i18n"
import { projects } from "../../../_libs/projects"
import type { TalkWords } from "./faces.client"
import { TgDayScreenLazy } from "./lazy.client"
import { dayUi } from "./ui.i18n"

export function Widget({ lang, which, talk }: { lang: string; which: "plan" | "deeds" | "map"; talk: TalkWords }) {
  const names = new Set(["calendar-days", ...projects(lang).flatMap((s) => s.groups.map((g) => g.icon))])
  const icons: Record<string, ReactNode> = Object.fromEntries([...names].map((n) => [n, <TgIcon className="size-full" key={n} name={n} />]))
  return <TgDayScreenLazy icons={icons} lang={lang} talk={talk} ui={dayUi(lang)} which={which} words={tgDayUi(lang)} />
}
