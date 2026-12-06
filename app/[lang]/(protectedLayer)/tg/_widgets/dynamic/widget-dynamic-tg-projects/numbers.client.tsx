"use client"
// @local — the three numbers on top of every screen of the Mini App's Projects (node step 912-2; Roma, Telegram 3614: «везде на всю
// глубину верхняя вкладка которая показывает три цифры … вместо цифр вращаются индикаторы загрузки до сих пор данные не будут получены»):
// records under this place · the ones with a task in Cron · tasks today. Bound to this widget's islands; `TgPlaceNumbers` is the island
// of a section's or a group's screen (916: it reads the screen's one answer, `TgPlaceData`), the level and the file draw `TgNumbers` with
// what their own door answered.

import { TgNumberCells } from "../../../_components/tg-numbers"
import type { Numbers } from "../../../_libs/threads"
import { usePlaceData } from "./marks.client"
import type { TreeUi } from "./ui.i18n"

/** The three cells; no numbers yet — a spinner in each, the labels already in place (the look — `TgNumberCells`, 918). */
export function TgNumbers({ numbers, ui }: { numbers: Numbers | null; ui: TreeUi["numbers"] }) {
  return <TgNumberCells cells={[{ value: numbers?.records, label: ui.records }, { value: numbers?.withTasks, label: ui.withTasks }, { value: numbers?.today, label: ui.today }]} loading={ui.loading} />
}

/** A section's or a group's numbers — from the screen's one answer (`TgPlaceData`); not answered yet — the spinners. */
export function TgPlaceNumbers({ ui }: { ui: TreeUi["numbers"] }) {
  return <TgNumbers numbers={usePlaceData()?.numbers ?? null} ui={ui} />
}
