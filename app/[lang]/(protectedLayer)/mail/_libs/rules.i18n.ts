// The words of the rules of the mail and of a group opened from the chat (core step 1015; Roma, 2026-12-26, Telegram 4896, 4903, 4907).
import type { Plural } from "@/lib/words"
import type { LabelColor } from "@/lib/mail/face"

export type RulesWords = {
  step: string; connecting: string; title: string; line: string; lead: string; fixed: string; add: string; later: string; done: string; back: string
  tell: string; tellNew: string; remove: string; sure: { title: string; text: string; offers: string; go: string; stay: string }; bring: string
  fresh: { line: string; title: string; hint: string; note: string; check: string; checking: string; listening: string }
  got: { title: string; letters: string; label: string; fits: Plural; none: string; notRight: string; save: string; saving: string; change: string; changeTitle: string; changeHint: string }
  failed: string; most: string; colors: Record<LabelColor, string>
  group: { back: string; unread: Plural; fresh: Plural; reading: string; read: string; empty: string }
}
const en: RulesWords = {
  step: "Step 5 of 5", connecting: "Connecting the mail", title: "Rules of the mail", line: "Mail settings", lead: "You decide which folder a letter goes to and what colour its label has. The first rule works already.", fixed: "Always on", add: "Add a rule of your own", later: "You can always add rules later, in the settings of the mail.", done: "Done", back: "Back",
  tell: "Write to the chat about new ones", tellNew: "Write to the chat about new letters", remove: "Delete the rule", sure: { title: "Delete the rule?", text: "Its label is taken off the letters. The letters stay where they are.", offers: "The label is taken off the letters, and I will only count mailings. You can bring the rule back here.", go: "Delete", stay: "Keep it" }, bring: "Bring back “Mailings and offers”",
  fresh: { line: "New rule", title: "Describe the rule", hint: "For example: put all letters from my family and friends into the folder “Personal” with an orange label", note: "Say it in your own words: which letters, which folder and what colour of the label.", check: "Check the rule", checking: "Reading your letters", listening: "Speak" },
  got: { title: "Did I get it right?", letters: "Letters", label: "Folder", fits: { one: "{n} letter fits the rule", other: "{n} letters fit the rule" }, none: "No letter fits it yet. It will work for new ones.", notRight: "Somebody is extra or missing? Press “Change” and say so.", save: "Save the rule", saving: "Saving", change: "Change", changeTitle: "What to change?", changeHint: "For example: without Marta, and make the label green" },
  failed: "It did not go through. Try again.", most: "There are twenty rules already. Delete one to add another.", colors: { red: "red", orange: "orange", yellow: "yellow", green: "green", blue: "blue", violet: "violet", grey: "grey" },
  group: { back: "Mail", unread: { one: "{n} unread", other: "{n} unread" }, fresh: { one: "{n} new", other: "{n} new" }, reading: "Reading what is in them…", read: "Everything is read", empty: "There are no letters in this group yet." },
}
const ru: RulesWords = {
  step: "Шаг 5 из 5", connecting: "Подключение почты", title: "Правила почты", line: "Настройки почты", lead: "Вы решаете, в какую папку попадёт письмо и какого цвета будет ярлык. Первое правило уже работает.", fixed: "Всегда включено", add: "Добавить своё правило", later: "Вы всегда можете добавить правила в будущем, в настройках почты.", done: "Готово", back: "Назад",
  tell: "Писать в чат о новых", tellNew: "Писать в чат о новых письмах", remove: "Удалить правило", sure: { title: "Удалить правило?", text: "Ярлык снимется с писем. Сами письма останутся на своих местах.", offers: "Ярлык снимется с писем, а рассылки я буду только считать. Вернуть правило можно здесь же.", go: "Удалить", stay: "Оставить" }, bring: "Вернуть «Рассылки и офферы»",
  fresh: { line: "Новое правило", title: "Опишите правило", hint: "Например: все письма от семьи и переписку с друзьями положить в папку «Личные» с оранжевым ярлычком", note: "Скажите своими словами: какие письма, в какую папку и какого цвета ярлык.", check: "Проверить правило", checking: "Смотрю ваши письма", listening: "Сказать голосом" },
  got: { title: "Правильно понял?", letters: "Письма", label: "Папка", fits: { one: "Под правило подходит {n} письмо", few: "Под правило подходят {n} письма", many: "Под правило подходят {n} писем", other: "Под правило подходят {n} письма" }, none: "Таких писем пока нет. Правило сработает на новых.", notRight: "Кто-то лишний или кого-то не хватает? Нажмите «Изменить» и скажите.", save: "Сохранить правило", saving: "Сохраняю", change: "Изменить", changeTitle: "Что изменить?", changeHint: "Например: без Марты, и ярлык зелёный" },
  failed: "Не вышло. Попробуйте ещё раз.", most: "Правил уже двадцать. Удалите одно, чтобы добавить новое.", colors: { red: "красный", orange: "оранжевый", yellow: "жёлтый", green: "зелёный", blue: "синий", violet: "фиолетовый", grey: "серый" },
  group: { back: "Почта", unread: { one: "{n} непрочитанное", few: "{n} непрочитанных", many: "{n} непрочитанных", other: "{n} непрочитанных" }, fresh: { one: "{n} новое", few: "{n} новых", many: "{n} новых", other: "{n} новых" }, reading: "Смотрю, что в них…", read: "Всё прочитано", empty: "В этой группе пока нет писем." },
}
export const rulesWords = (lang: string): RulesWords => (lang === "ru" ? ru : en)
