// The words of the person's clock in this element's Mini App (core step 1036-4; Roma, 2026-12-29, Telegram 5894, 5896; the screens agreed in 5939): the home asks with them, the settings say the same. `en` is the base, `ru` the
// translation; the server picks one language and hands it to the tool (`_tools/tool-person-clock`).
import type { PersonClockUi } from "@/_tools/tool-person-clock/types/person-clock"

const en: PersonClockUi = {
  server: "The server's time now", same: "Is it the same as yours?", nowSame: "Is it the same as yours now?", yes: "Yes, it is", change: "Change",
  differs: "{On} it is {there}, but you confirmed {said}", really: "What time is it where you are?",
  moved: "Yesterday you were in the time zone {was}, today you are in the time zone {city}", movedNow: "Until now you were in the time zone {was}, now you are in the time zone {city}", stay: "I stay by {by}",
  world: "Clocks of the world", mine: "the server's clock", kept: "Your clock: {city}, {time}", failed: "It did not go through. Try again",
  serverAhead: "The server's clock is {by} fast", serverBehind: "The server's clock is {by} slow", deviceAhead: "The clock of {of} is {by} fast", deviceBehind: "The clock of {of} is {by} slow", apart: "The clocks of {of} and of the server are {by} apart",
  minutes: { one: "{n} minute", other: "{n} minutes" }, hours: { one: "{n} hour", other: "{n} hours" },
  phone: { on: "on this phone", On: "On this phone", of: "this phone" },
  tablet: { on: "on this tablet", On: "On this tablet", of: "this tablet" },
  // @person — the computer they hold this page open on, never the server
  computer: { on: "on this computer", On: "On this computer", of: "this computer" },
  card: {
    yours: "Your time now", next: "The new time", current: "your clock now", goes: "The clock goes by {by}",
    repeats: { one: "Whatever repeats goes by it now: {n}\u00a0entry", other: "Whatever repeats goes by it now: {n}\u00a0entries" }, repeatsNone: "Whatever repeats goes by it now",
    left: { one: "With a date, set by {was} time: {n}\u00a0entry. It will ring on time, by {was}", other: "With a date, set by {was} time: {n}\u00a0entries. They will ring on time, by {was}" },
    willRepeat: { one: "Whatever repeats will go by {by}: {n}\u00a0entry", other: "Whatever repeats will go by {by}: {n}\u00a0entries" }, willRepeatNone: "Whatever repeats will go by {by}",
    willStay: { one: "With a date, stays by {was}: {n}\u00a0entry", other: "With a date, stay by {was}: {n}\u00a0entries" },
  },
}

const ru: PersonClockUi = {
  server: "Текущее серверное время", same: "Совпадает с вашим?", nowSame: "Теперь совпадает с вашим?", yes: "Да, совпадает", change: "Изменить",
  differs: "{On} {there}, а вы подтвердили {said}", really: "Который час у вас на самом деле?",
  moved: "Вчера вы были в часовом поясе {was}, сегодня вы в часовом поясе {city}", movedNow: "До сих пор вы были в часовом поясе {was}, сейчас вы в часовом поясе {city}", stay: "Остаюсь по {by}",
  world: "Часы мира", mine: "часы сервера", kept: "Часы ваши: {city}, {time}", failed: "Не вышло. Попробуйте ещё раз",
  serverAhead: "Часы сервера спешат на {by}", serverBehind: "Часы сервера отстают на {by}", deviceAhead: "Часы {of} спешат на {by}", deviceBehind: "Часы {of} отстают на {by}", apart: "Часы {of} и сервера расходятся на {by}",
  minutes: { one: "{n} минуту", few: "{n} минуты", many: "{n} минут", other: "{n} минуты" }, hours: { one: "{n} час", few: "{n} часа", many: "{n} часов", other: "{n} часа" },
  phone: { on: "на этом телефоне", On: "На этом телефоне", of: "этого телефона" },
  tablet: { on: "на этом планшете", On: "На этом планшете", of: "этого планшета" },
  // @person — компьютер, на котором у человека открыта эта страница, а не сервер
  computer: { on: "на этом компьютере", On: "На этом компьютере", of: "этого компьютера" },
  card: {
    yours: "Ваше текущее время", next: "Новое время", current: "ваши часы сейчас", goes: "Часы идут по {by}",
    repeats: { one: "Всё, что повторяется, пойдёт по нему: {n}\u00a0запись", few: "Всё, что повторяется, пойдёт по нему: {n}\u00a0записи", many: "Всё, что повторяется, пойдёт по нему: {n}\u00a0записей", other: "Всё, что повторяется, пойдёт по нему: {n}\u00a0записи" },
    repeatsNone: "Всё, что повторяется, пойдёт по нему",
    left: { one: "С датой, оставлена по {was}: {n}\u00a0запись. Прозвенит вовремя, по {was}", few: "С датой, оставлены по {was}: {n}\u00a0записи. Прозвенят вовремя, по {was}", many: "С датой, оставлены по {was}: {n}\u00a0записей. Прозвенят вовремя, по {was}", other: "С датой, оставлены по {was}: {n}\u00a0записи. Прозвенят вовремя, по {was}" },
    willRepeat: { one: "Всё, что повторяется, пойдёт по {by}: {n}\u00a0запись", few: "Всё, что повторяется, пойдёт по {by}: {n}\u00a0записи", many: "Всё, что повторяется, пойдёт по {by}: {n}\u00a0записей", other: "Всё, что повторяется, пойдёт по {by}: {n}\u00a0записи" },
    willRepeatNone: "Всё, что повторяется, пойдёт по {by}",
    willStay: { one: "С датой останется по {was}: {n}\u00a0запись", few: "С датой останутся по {was}: {n}\u00a0записи", many: "С датой останутся по {was}: {n}\u00a0записей", other: "С датой останутся по {was}: {n}\u00a0записи" },
  },
}

export const tgClockUi = (lang: string): PersonClockUi => (lang === "ru" ? ru : en)
