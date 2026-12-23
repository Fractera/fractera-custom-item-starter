// @local — the example day of the STILL for Roma (3945): public places, invented matters; out before a release
import type { DayMatter } from "../_widgets/dynamic/widget-dynamic-tg-day/board.client"
const t = (h: number, m = 0) => h * 60 + m
export const MATTERS: DayMatter[] = [
  { id: "review", title: "Утренний разбор", path: "Секретарь", from: t(8), to: t(8, 10), itself: true, done: true, tone: "gray", chat: "#review" },
  { id: "landing", title: "Лендинг мастерской", path: "Работа › Сайт", from: t(8, 30), to: t(11, 40), itself: true, tone: "purple", chat: "#landing" },
  { id: "wash", title: "Стирка", path: "Дом › Быт", from: t(8, 50), to: t(10, 20), itself: true, tone: "teal", chat: "#wash" },
  { id: "tests", title: "Забрать анализы", path: "Здоровье › Анализы", place: "Hospiten Sur", leave: t(9, 7), from: t(9, 30), to: t(10), tone: "pink", text: "Окно выдачи на первом этаже. С собой паспорт и направление.", chat: "/ru/tg/projects/life/health/analizy" },
  { id: "call", title: "Звонок в страховую", path: "Дом › Машина", from: t(9, 40), to: t(9, 50), tone: "blue", chat: "#call" },
  { id: "spanish", title: "Урок испанского", path: "Учёба › Испанский", from: t(10, 6), to: t(10, 18), tone: "indigo", chat: "#spanish" },
  { id: "shelf", title: "Полка в ванную", path: "Дом › Ванная", place: "Las Chafiras", leave: t(10, 6), from: t(10, 30), to: t(10, 50), tone: "orange", chat: "#shelf" },
  { id: "anna", title: "Встретить Анну", path: "Семья › Приезд Анны", place: "Аэропорт Южный", leave: t(11, 12), from: t(11, 30), to: t(12), tone: "green", chat: "#anna" },
  { id: "lunch", title: "Обед у моря", path: "Семья › Приезд Анны", place: "El Médano", leave: t(12, 10), from: t(12, 30), to: t(13, 30), tone: "green", chat: "#lunch" },
  { id: "boat", title: "Катер к китам", path: "Семья › Приезд Анны", place: "Los Gigantes", leave: t(14, 6), from: t(15), to: t(17), tone: "blue", chat: "#boat" },
  { id: "dinner", title: "Ужин дома", path: "Дом › Быт", leave: t(17), from: t(19), to: t(20), tone: "orange", chat: "#dinner" },
  { id: "sum", title: "Итоги дня", path: "Секретарь", from: t(21), to: t(21, 10), itself: true, tone: "gray", chat: "#sum" },
]
export const NOW = t(9, 41)
export const BOARD = { timeless: "Без времени: Фильтр для воды", now: "сейчас", until: "до {t}", beside: "рядом ещё {n}", done: "Выполнено", chat: "В чат", free: "Свободно", freeHint: "Дел на этот час нет", next: "Дальше: {m}" }
export const DIAL = { first: "Первое дело", prev: "Предыдущее дело", next: "Следующее дело", last: "Последнее дело", now: "сейчас", toNow: "вернуться к сейчас", scale: "Шкала дня" }
export const MOMENT = { chat: "Чат", artifact: "Артефакты", map: "Карты", faces: "Лица дела", done: "Выполнено", toChat: "В чат", besideHere: "В это же время ещё {n}" }
