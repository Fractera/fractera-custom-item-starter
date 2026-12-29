// @local — «Cron» of this element's Telegram Mini App (node step 821; the owner, Telegram 412: «общий крон всех проектов»): the
// element's own calendar (data/cron.json) — today first, then every task with its rhythm and its project. One source, two views: a
// project's screen counts the same entries by their `project`.
// Core step 1036-5 (Roma, 5900; the screen 8 agreed in 5939): an entry whose hour was said by another clock says so, a date is said in words; every task — the dated ones ahead by their
// day, then what repeats by its hour, then what is behind.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRows, type TgRowProps } from "@/components/tg/tg-list"
import { dayIn } from "@/lib/cron/mark.mjs"
import { unbroken } from "@/lib/words"
import { type CalendarEntry, calendarFacts } from "../../../_libs/element-facts"
import { marker } from "../../../_libs/mark"
import { projectPlace } from "../../../_libs/projects"
import { fill } from "../../../_libs/words"
import { cronUi } from "./ui.i18n"

const ICON: Record<string, string> = { "telegram-message": "send", "agent-task": "bot", "node-notice": "bell" }

export function Widget({ lang }: { lang: string }) {
  const ui = cronUi(lang)
  const { entries, today: day } = calendarFacts()
  const mark = marker(lang)
  const projectTitle = (p?: string) => {
    const place = p ? projectPlace(`projects/${p}`, lang) : null
    if (!place || place.kind === "section") return null
    return place.kind === "item" ? `${place.group.title} › ${place.item.title}` : place.group.title
  }
  const row = (e: CalendarEntry): TgRowProps => ({
    icon: ICON[e.event] ?? "calendar-clock",
    title: e.name ?? e.message ?? e.id,
    hint: [unbroken(fill(ui.repeat[e.repeat] ?? e.repeat, { date: dayIn(e.start, lang, day) })), projectTitle(e.project)].filter(Boolean).join(" · "),
    mark: mark(e),
    hour: e.time,
    soon: e.on ? null : ui.off,
  })
  const today = entries.filter((e) => e.today)
  const dated = entries.filter((e) => e.repeat === "once").sort((a, b) => `${a.start} ${a.time}`.localeCompare(`${b.start} ${b.time}`)), ahead = dated.filter((e) => !e.past)
  const all = [...ahead, ...entries.filter((e) => e.repeat !== "once"), ...dated.filter((e) => e.past).reverse()]
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-cron" data-app-column="">
      <TgHead line={ui.line} title={ui.title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-cron-body">
        <TgGroup title={ui.today}>{today.length ? <TgRows rows={today.map(row)} /> : <TgNote>{ui.noneToday}</TgNote>}</TgGroup>
        <TgGroup title={ui.all}>{entries.length ? <TgRows rows={all.map(row)} /> : <TgNote>{ui.none}</TgNote>}</TgGroup>
        <TgNote>{ui.how}</TgNote>
      </div>
    </div>
  )
}
