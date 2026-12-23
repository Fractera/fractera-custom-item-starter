"use client"
// @local — the STILL of «План» and «Дела» for Roma (3945): `?s=plan|deeds&at=<minute>`; out before a release
import { FlaskConical, Square, SquareCheckBig } from "lucide-react"
import { useState } from "react"
import { StreetMap, type Pin, type RoadLine } from "@/components/maps/street-map.client"
import { TgDayBar, useTgDay } from "../_components/tg-day.client"
import { dialTo, TgDial } from "../_components/tg-dial.client"
import { DayBoard, ownAt } from "../_widgets/dynamic/widget-dynamic-tg-day/board.client"
import { type Face, FaceTabs, MomentSheet } from "../_widgets/dynamic/widget-dynamic-tg-day/moment.client"
import day from "./day.json"
import { DAY_STILL, WORDS_STILL } from "./example-days"
import { BOARD, DIAL, MATTERS, MOMENT, NOW } from "./example-matters"

const at = (k: string) => { const [lat, lon] = (day.points as unknown as Record<string, [number, number]>)[k]; return { lat, lon } }
const BOX = [-16.9253, 27.9872, -16.0992, 28.596]
const LINES: RoadLine[] = [{ look: "done", points: day.trips[0].line as [number, number][] }]
const PINS: Pin[] = [{ id: "home", ...at("home"), look: "home" }, { id: "1", ...at("hospiten"), look: "stop", text: "1" }]
const TAKE = [["Паспорт", true], ["Направление врача", true], ["Полис", false]] as const

export function Trio({ which, minute }: { which: "plan" | "deeds"; minute: number }) {
  const { day: iso, today, pick } = useTgDay()
  const [value, set] = useState(minute)
  const [face, setFace] = useState<Face>("artifact")
  const own = ownAt(MATTERS, value)
  const matter = own ?? MATTERS.findLast((m) => !m.itself && m.from <= value) ?? MATTERS[3]
  const beside = MATTERS.filter((m) => m !== own && m.from <= value && value < m.to).length
  const marks = MATTERS.filter((m) => !m.itself).map((m) => ({ at: m.from, past: m.to <= NOW }))
  return (
    <div className={which === "deeds" ? "flex h-dvh flex-col gap-2" : "flex min-h-dvh flex-col gap-2"} data-app-column="" data-block="day21" data-tg-dialled="">
      <TgDayBar back={{ href: "/ru/tg", label: "Главная" }} day={iso} lang="ru" onPick={pick} planned={Object.keys(DAY_STILL)} title={which === "plan" ? "План" : "Дела"} today={today} words={WORDS_STILL} />
      {which === "plan" ? <FaceTabs onChange={setFace} value={face} words={MOMENT} /> : null}
      <TgDial marks={marks} now={NOW} onChange={set} value={value} words={DIAL} />
      {which === "deeds" ? <DayBoard at={value} day={MATTERS} now={NOW} onDone={() => {}} onGo={dialTo} timeless={1} timelessHref="#timeless" words={BOARD} /> : (
        <MomentSheet beside={beside} boardHref="/ru/tg/day-mock?s=deeds" icon={<FlaskConical aria-hidden className="size-7" />} matter={matter} words={MOMENT}>
          <figure className="flex flex-col gap-2" data-block="day22">
            <div className="overflow-hidden rounded-xl" data-block="day23"><StreetMap base="/ru/tg/api/maps/picture" box={BOX} className="h-44 w-full" fit={[at("home"), at("hospiten")]} label="Дорога к делу" lang="ru" lines={LINES} pins={PINS} zoom={14} /></div>
            <figcaption className="text-[length:var(--fs-small)] text-foreground/65">Из дома в Hospiten Sur, 13 минут на машине</figcaption>
          </figure>
          <div className="flex flex-col gap-3 text-[length:var(--fs-body)] leading-snug" data-block="day24">
            <p><b>Когда:</b> 09:30–10:00</p>
            <p><b>Где:</b> окно выдачи, первый этаж</p>
            <div className="flex flex-col gap-1" data-block="day25">
              <b>Взять с собой:</b>
              {TAKE.map(([name, on]) => <span className="flex items-center gap-2.5 py-1" key={name}>{on ? <SquareCheckBig aria-hidden className="size-5 text-primary" /> : <Square aria-hidden className="size-5 text-foreground/50" />}<span className={on ? "text-foreground/65 line-through" : undefined}>{name}</span></span>)}
            </div>
            <p><b>Спросить:</b> когда прийти к врачу с результатом</p>
          </div>
        </MomentSheet>
      )}
    </div>
  )
}
