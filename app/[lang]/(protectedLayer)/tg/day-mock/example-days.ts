// @local — the example days of the STILL for Roma (3935); out before a release
export const DAY_STILL: Record<string, Record<string, string> | null> = {
  "2026-12-21": { plan: "закрыто 4 из 4", deeds: "4 дела", "day-mock": "38 км" },
  "2026-12-22": { plan: "закрыто 3 из 3", deeds: "3 дела", "day-mock": "12 км" },
  "2026-12-23": { plan: "", deeds: "", "day-mock": "" },
  "2026-12-24": { plan: "первое в 09:30", deeds: "3 дела", "day-mock": "выезд 09:07" },
  "2026-12-26": { plan: "первое в 11:00", deeds: "1 дело", "day-mock": "из дома" },
  "2026-12-29": { plan: "первое в 10:15", deeds: "2 дела", "day-mock": "выезд 09:40" },
  "2026-12-30": { plan: "первое в 16:00", deeds: "1 дело", "day-mock": "выезд 15:35" },
}
export const WORDS_STILL = {
  pick: "Другой день", back: "Сегодня", legend: "на этот день что-то задумано", next: "Следующий месяц", prev: "Предыдущий месяц",
  empty: { plan: "пока пусто", deeds: "ни одного", "day-mock": "ехать некуда" } as Record<string, string>,
  plan: "Запланировать этот день", planHint: "Скажи в чате, что задумал",
}
