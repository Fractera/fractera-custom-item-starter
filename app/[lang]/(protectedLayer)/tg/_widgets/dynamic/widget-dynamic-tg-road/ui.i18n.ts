// Words of «Дорога» (core step 996-4; Roma, 2026-12-22, the still `8-road.png` agreed). `en` is the base, `ru` the translation; the server picks
// one language. How the person goes and the spare in one line — tg/_components/tg-road-line.i18n.ts.
import type { Plural } from "../../../_libs/words"

export type RoadUi = {
  title: string; back: string; loading: string; failed: string
  mine: string; mapOf: string; counting: string; minutes: string; byStreets: string; byStreetsSpare: string; byLine: string; byLineSpare: string; byFixed: string
  why: { "no-area": string; away: string; "not-found": string }; load: string; again: string
  noHome: string; noHomeHint: string; noWork: string; noWorkHint: string
  how: string; chosen: string
  spare: string; each: string; eachHint: string; eachFixed: string; none: string; options: Plural; spareTitle: string
  count: string; streets: string; streetsHint: string; line: string; lineHint: string; fixed: string; fixedHint: string; foot: string
}

const en: RoadUi = {
  title: "The road", back: "Maps", loading: "Looking at how you travel…", failed: "Not done. Try again in a minute.",
  mine: "Your usual road", mapOf: "The road on your map", counting: "Counting…", minutes: "{n} min",
  byStreets: "{m} min by the streets, {far}", byStreetsSpare: "{m} min by the streets + {s} spare, {far}", byLine: "About {m} min, {far} in a straight line", byLineSpare: "About {m} min + {s} spare, {far} straight", byFixed: "Half an hour, nothing to count",
  why: { "no-area": "There is no map of these places, so I count by a straight line.", away: "Geochron does not answer now, so for the moment I count by a straight line.", "not-found": "I found no streets between these two places, so I count by a straight line." }, load: "Load the map", again: "Ask once more",
  noHome: "Show your home", noHomeHint: "And your own road stands here", noWork: "Add your work", noWorkHint: "Or any place you go to",
  how: "How you usually go", chosen: "Chosen",
  spare: "Spare", each: "On every road", eachHint: "Getting ready, parking, the lift", eachFixed: "Not added to the exact 30 minutes", none: "Nothing spare", options: { one: "{n} minute", other: "{n} minutes" }, spareTitle: "Spare on every road",
  count: "Where the minutes come from", streets: "By the streets of my maps", streetsHint: "Turns, one-way streets, bans", line: "By a straight line", lineHint: "Rough, but for any place", fixed: "Always exactly 30 minutes", fixedHint: "If you would rather not think of roads",
  foot: "The map knows nothing of traffic jams and buses. Where you have no map, I count by a straight line and say so.",
}

const ru: RoadUi = {
  title: "Дорога", back: "Карты", loading: "Смотрю, как ты ездишь…", failed: "Не получилось. Попробуй через минуту.",
  mine: "Твоя обычная дорога", mapOf: "Дорога на твоей карте", counting: "Считаю…", minutes: "{n} мин",
  byStreets: "{m} мин по улицам, {far}", byStreetsSpare: "{m} мин по улицам + {s} запас, {far}", byLine: "Примерно {m} мин, по прямой {far}", byLineSpare: "Примерно {m} мин + {s} запас, {far}", byFixed: "Полчаса, считать нечего",
  why: { "no-area": "Карты этих мест нет, поэтому считаю по прямой.", away: "Геохрон сейчас не отвечает, поэтому пока считаю по прямой.", "not-found": "Улиц между этими местами не нашёл, поэтому считаю по прямой." }, load: "Загрузить карту", again: "Спросить ещё раз",
  noHome: "Покажи свой дом", noHomeHint: "И здесь встанет твоя дорога", noWork: "Добавь работу", noWorkHint: "Или любое место, куда ездишь",
  how: "Как ты обычно ездишь", chosen: "Выбрано",
  spare: "Запас", each: "К каждой дороге", eachHint: "Сборы, парковка, лифт", eachFixed: "К ровным 30 минутам не прибавляется", none: "Без запаса", options: { one: "{n} минута", few: "{n} минуты", many: "{n} минут", other: "{n} минуты" }, spareTitle: "Запас к каждой дороге",
  count: "Откуда брать минуты", streets: "По улицам моих карт", streetsHint: "Повороты, одностороннее, запреты", line: "По прямой", lineHint: "Грубо, зато для любого места", fixed: "Всегда ровно 30 минут", fixedHint: "Если не хочется думать о дорогах",
  foot: "Пробок и автобусов карта не знает. Где твоей карты нет, считаю по прямой и говорю об этом.",
}

const ALL: Record<string, RoadUi> = { en, ru }
export const roadUi = (lang: string): RoadUi => ALL[lang] ?? en
