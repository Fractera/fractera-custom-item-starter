// The one quiet line of how a person counts a road — «На машине, запас 10 минут»: the head of «Дорога» and its row in «Карты» say the same words
// (core step 996-4; the stills `5-maps.png`, `8-road.png`). `en` is the base, `ru` the translation.
import { type Plural, plural } from "../_libs/words"
import type { Road, RoadBy } from "./tg-road-door.client"

type Words = { by: Record<RoadBy, string>; spare: Plural; none: string; fixed: string }
const en: Words = { by: { car: "By car", foot: "On foot", bicycle: "By bicycle" }, spare: { one: "{n} spare minute", other: "{n} spare minutes" }, none: "nothing spare", fixed: "Always exactly 30 minutes" }
const ru: Words = { by: { car: "На машине", foot: "Пешком", bicycle: "На велосипеде" }, spare: { one: "запас {n} минута", few: "запас {n} минуты", many: "запас {n} минут", other: "запас {n} минуты" }, none: "без запаса", fixed: "Всегда ровно 30 минут" }
const of = (lang: string): Words => (lang === "ru" ? ru : en)

export const roadBy = (lang: string): Record<RoadBy, string> => of(lang).by
export function roadLine(road: Road, lang: string): string {
  const w = of(lang)
  if (road.count === "fixed") return w.fixed
  return `${w.by[road.by]}, ${road.spare ? plural(w.spare, road.spare, lang) : w.none}`
}
