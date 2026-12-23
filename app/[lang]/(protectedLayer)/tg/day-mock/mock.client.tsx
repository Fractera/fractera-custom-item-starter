"use client"
// @local — a STILL for Roma, never committed: «Карта дня» with an example day of public places (`?s=late|fits`)
import { CalendarClock, CalendarDays, CarFront, Check, MapPinOff, RouteOff, Clock } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { StreetMap, type Pin, type RoadLine } from "@/components/maps/street-map.client"
import { TgGroup } from "@/components/tg/tg-list"
import { TgRowView } from "@/components/tg/tg-row"
import { TgHead } from "../_components/tg-head.client"
import { TgPillTabs } from "../_components/tg-pill-tabs.client"
import type { DayOpen } from "../_widgets/dynamic/widget-dynamic-tg-day/beside.client"
import { DayThread, type StopState, type ThreadRow } from "../_widgets/dynamic/widget-dynamic-tg-day/thread.client"
import { TgDayBar, useTgDay } from "../_components/tg-day.client"
import day from "./day.json"
import { DAY_STILL, WORDS_STILL } from "./example-days"
import { Trio } from "./trio.client"

const I = "size-[18px]"
const at = (k: string) => { const [lat, lon] = (day.points as unknown as Record<string, [number, number]>)[k]; return { lat, lon } }
const ORDER = ["home", "hospiten", "chafiras", "airport", "medano", "gigantes"]
const WORDS = { done: "Выполнено", chat: "В чат" }
const CHAT = "/ru/tg/projects/life/health/analizy"
const SAME = "В это же время"
/** 3916: the matters of the same minutes — while he waits, and on a road */
const WAITING: DayOpen = { label: SAME, beside: [
  { id: "call", title: "Звонок в страховую", why: "10 мин. Пока ждёшь, голос и уши свободны", chat: "#call" },
  { id: "wash", title: "Стирка", why: "Дома, идёт сама до 10:20", chat: "#wash" },
  { id: "landing", title: "Лендинг мастерской", why: "Строит агент до 11:40, ты не нужен", chat: "#landing" },
] }
const DRIVING: DayOpen = { label: SAME, beside: [{ id: "spanish", title: "Урок испанского", why: "12 мин. За рулём уши свободны", chat: "#spanish" }], note: "Звонок сюда не ставлю: разговор уводит внимание с дороги." }
const FREE: DayOpen = { label: "Успеешь до выезда", beside: [{ id: "call", title: "Звонок в страховую", why: "10 мин, и ещё 15 в запасе", chat: "#call" }] }

const BOX = [-16.9253, 27.9872, -16.0992, 28.596]

export function DayMock() {
  const q = useSearchParams()
  const scene = q.get("s") ?? "late"
  const late = scene === "late"
  if (scene === "plan" || scene === "deeds") return <Trio minute={Number(q.get("at") ?? 581)} which={scene} />
  if (scene === "now") return <PlusMock moved={false} now opened={[]} />
  if (scene === "plus" || scene === "moved") return <PlusMock moved={scene === "moved"} opened={(q.get("open") ?? "").split(",").filter(Boolean)} />
  const s = (i: number): StopState => (late ? (i === 5 ? "late" : "ahead") : i < 3 ? "done" : "ahead") // the stop's own state
  const t = (i: number): StopState => (late ? (i === 4 ? "late" : "ahead") : i < 3 ? "done" : "ahead") // the road after stop i
  const rows: ThreadRow[] = [
    { stop: { id: "home", n: null, title: "Дом", hint: null, time: null, state: late ? "ahead" : "done" }, trip: { leave: "09:07", title: "выехать, 13 мин в пути", state: t(0) } },
    { stop: { id: "1", n: 1, title: "Забрать анализы", hint: "Hospiten Sur, до 10:00", time: "09:30", state: s(1), chat: CHAT }, trip: { leave: "10:06", title: "выехать, 14 мин в пути", state: t(1) } },
    { stop: { id: "2", n: 2, title: "Полка в ванную", hint: "Las Chafiras, до 10:50", time: "10:30", state: s(2), chat: "#2" }, trip: { leave: "11:12", title: "выехать, 8 мин в пути", state: t(2) } },
    { stop: { id: "3", n: 3, title: "Встретить Анну", hint: "Аэропорт Южный, до 12:00", time: "11:30", state: s(3), now: late ? null : "сейчас", chat: "#3" }, trip: { leave: "12:10", title: "выехать, 10 мин в пути", state: t(3) } },
    { stop: { id: "4", n: 4, title: "Обед у моря", hint: "El Médano, до 13:30", time: "12:30", state: s(4), chat: "#4" }, trip: late
      ? { leave: "13:06", title: "Не хватает 24 минут", hint: "Обед до 13:30, а дорога 44 мин и запас 10", state: "late" }
      : { leave: "14:06", title: "выехать, 44 мин в пути", state: "ahead" } },
    { stop: { id: "5", n: 5, title: "Катер к китам", hint: late ? "Los Gigantes, до 16:00" : "Los Gigantes, до 17:00", time: late ? "14:00" : "15:00", state: s(5), chat: "#5" }, trip: { leave: late ? "16:00" : "17:00", title: "домой, 27 мин в пути", state: "ahead" } },
    { stop: { id: "end", n: null, title: "Дома", hint: null, time: late ? "16:27" : "17:27", state: "ahead" }, trip: null },
  ]
  const lines: RoadLine[] = day.trips.map((x, i) => ({ look: i === 5 ? "ahead" : t(i), points: x.line as [number, number][] }))
  const pins: Pin[] = ORDER.map((k, i) => ({ id: k, ...at(k), look: i === 0 ? "home" : s(i) === "late" ? "stop-late" : s(i) === "done" ? "stop-done" : "stop", ...(i ? { text: String(i) } : {}) }))
  return (
    <div className="flex min-h-dvh flex-col gap-4" data-app-column="" data-block="day01">
      <TgHead back={{ href: "/ru/tg", label: "Главная" }} line="5 дел, в дороге 1 ч 56 мин" title="Карта дня" />
      <div className="flex flex-1 flex-col gap-6 px-3 pb-10" data-block="day02">
        <TgPillTabs items={[
          { key: "today", label: "Сегодня", short: "Сегодня", long: "Сегодня, 23 декабря" }, { key: "next", label: "Завтра", short: "Завтра", long: "Завтра" },
          { key: "pick", label: "Другой день", short: <CalendarDays aria-hidden className="size-5" />, long: "Другой день" },
        ]} label="День" onChange={() => {}} value="today" />
        <TgGroup>
          <StreetMap base="/ru/tg/api/maps/picture" box={BOX} className="h-80 w-full" fit={ORDER.map(at)} label="Карта дня" lang="ru" lines={lines} pins={pins} sea zoom={14} />
          <TgRowView
            hint={late ? "13 мин до Hospiten Sur" : "10 мин до El Médano"} media={<CarFront aria-hidden className={I} />} tone="blue" title={late ? "Выезжай в 09:07" : "Выезжай в 12:10"}
            marks={<span className="text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{late ? "через 26 мин" : "через 22 мин"}</span>}
          />
          {late
            ? <TgRowView divided hint="Катер к китам, 14:00" href="#5" media={<RouteOff aria-hidden className={I} />} title="Не хватает 24 минут" tone="red" />
            : <TgRowView divided hint="Самый тесный переход: 10 мин" media={<Check aria-hidden className={I} />} title="Всё успеваешь" tone="green" />}
        </TgGroup>
        <TgGroup title="По порядку"><DayThread rows={rows} words={WORDS} /></TgGroup>
        <TgGroup foot={<p className="px-4 text-[length:var(--fs-small)] text-muted-foreground leading-normal" data-block="day03">Минуты по улицам твоей карты и твой запас, 10 мин к каждой дороге. Пробок и автобусов карта не знает.</p>} title="Не попали на карту">
          <TgRowView hint="17:30, места нет" href="#a" media={<MapPinOff aria-hidden className={I} />} title="Позвонить в страховую" tone="gray" />
          <TgRowView divided hint="Leroy Merlin, времени нет" href="#b" media={<Clock aria-hidden className={I} />} title="Фильтр для воды" tone="gray" />
        </TgGroup>
      </div>
    </div>
  )
}

/** The second set (Roma, 3916): «+2» on a stop, «+1» on a road, what they open to; `moved` — the day after his «Да» in the matter's chat. */
function PlusMock({ moved, opened, now = false }: { moved: boolean; opened: string[]; now?: boolean }) {
  const { day: iso, today, pick } = useTgDay()
  const past: StopState = moved || now ? "done" : "ahead"
  const rows: ThreadRow[] = [
    { stop: { id: "home", n: null, title: "Дом", hint: null, time: null, state: past }, trip: { leave: "09:07", title: "выехать, 13 мин в пути", state: past } },
    moved
      ? { stop: { id: "1", n: 1, title: "Забрать анализы", hint: "Не отдали без документов", time: "09:30", state: "moved", moved: "завтра, 09:30", chat: CHAT }, free: { leave: "09:41", title: "свободно 25 мин", state: "ahead", free: true, now: "сейчас", open: FREE }, trip: { leave: "10:06", title: "выехать, 14 мин в пути", state: "ahead", open: DRIVING } }
      : { stop: { id: "1", n: 1, title: "Забрать анализы", hint: "Hospiten Sur, до 10:00", time: "09:30", state: "ahead", now: now ? "сейчас" : null, chat: CHAT, open: WAITING }, trip: { leave: "10:06", title: "выехать, 14 мин в пути", state: "ahead", open: DRIVING } },
    { stop: { id: "2", n: 2, title: "Полка в ванную", hint: "Las Chafiras, до 10:50", time: "10:30", state: "ahead", chat: "#2" }, trip: { leave: "11:12", title: "выехать, 8 мин в пути", state: "ahead" } },
    { stop: { id: "3", n: 3, title: "Встретить Анну", hint: "Аэропорт Южный, до 12:00", time: "11:30", state: "ahead", chat: "#3" }, trip: { leave: "12:10", title: "выехать, 10 мин в пути", state: "ahead" } },
    { stop: { id: "4", n: 4, title: "Обед у моря", hint: "El Médano, до 13:30", time: "12:30", state: "ahead", chat: "#4" }, trip: { leave: "14:06", title: "выехать, 44 мин в пути", state: "ahead" } },
    { stop: { id: "5", n: 5, title: "Катер к китам", hint: "Los Gigantes, до 17:00", time: "15:00", state: "ahead", chat: "#5" }, trip: { leave: "17:00", title: "домой, 27 мин в пути", state: "ahead" } },
    { stop: { id: "end", n: null, title: "Дома", hint: null, time: "17:27", state: "ahead" }, trip: null },
  ]
  const look = (i: number): StopState => ((moved || now) && i < 1 ? "done" : "ahead")
  const lines: RoadLine[] = day.trips.map((x, i) => ({ look: look(i), points: x.line as [number, number][] }))
  const pins: Pin[] = ORDER.map((k, i) => ({ id: k, ...at(k), look: i === 0 ? "home" : moved && i === 1 ? "stop-done" : "stop", ...(i ? { text: String(i) } : {}) }))
  return (
    <div className="flex min-h-dvh flex-col gap-2" data-app-column="" data-block="day11">
      <TgDayBar back={{ href: "/ru/tg", label: "Главная" }} day={iso} lang="ru" onPick={pick} planned={Object.keys(DAY_STILL)} title="Карта дня" today={today} words={WORDS_STILL} />
      <div className="flex flex-1 flex-col gap-6 px-3 pb-10" data-block="day12">
        <TgGroup>
          <StreetMap base="/ru/tg/api/maps/picture" box={BOX} className="h-80 w-full" fit={ORDER.map(at)} label="Карта дня" lang="ru" lines={lines} pins={pins} sea zoom={14} />
          <TgRowView
            hint={moved || now ? "14 мин до Las Chafiras" : "13 мин до Hospiten Sur"} media={<CarFront aria-hidden className={I} />} tone="blue" title={moved || now ? "Выезжай в 10:06" : "Выезжай в 09:07"}
            marks={<span className="text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{moved || now ? "через 25 мин" : "через 26 мин"}</span>}
          />
          <TgRowView divided hint={moved ? "Самый тесный переход: 10 мин" : "Самый тесный переход: 6 мин"} media={<Check aria-hidden className={I} />} title="Всё успеваешь" tone="green" />
          {moved ? <TgRowView divided hint="09:30, документы взять с собой" href="#tomorrow" media={<CalendarClock aria-hidden className={I} />} title="Завтра забрать анализы" tone="orange" /> : null}
        </TgGroup>
        <TgGroup title="По порядку"><DayThread opened={opened} rows={rows} words={WORDS} /></TgGroup>
      </div>
    </div>
  )
}
