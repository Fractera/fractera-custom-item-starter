// @local — the matters of a day with no minute, each a way to its chat (core step 1006-4). Bound to this widget.
import { TgRowView } from "@/components/tg/tg-row"
import type { DayTimeless } from "../../../_libs/day"

/** The matters of a day with no minute, each a way to its chat. */
export function TimelessRows({ list }: { list: DayTimeless[] }) {
  return <div className="-mx-4" data-block="tg-day-timeless-rows">{list.map((m, i) => <TgRowView dim={m.done} divided={i > 0} hint={m.path} href={m.chat} key={m.id} title={m.title} />)}</div>
}
