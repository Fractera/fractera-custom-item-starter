// СЛОВА ПОЛОСЫ БЫСТРОЙ НАВИГАЦИИ (шаг 706-3). Прежняя жёлтая вывеска («Вы просматриваете ваш стартовый шаблон…») говорила это КАЖДОМУ
// посетителю; полосу видит только владелец — на этой машине или вошедший архитектор на своём домене.
// 915-7 (Roma, Telegram 3942): «Убери кнопку Бриф и дизайн напиши текст: Создайте на этой странице личный сайт или приложение для бизнеса».
export type QuickNavWords = {
  label: string
  lead: string
  settings: string
  subscription: string
  hide: string
  skill: string
}

const EN: QuickNavWords = {
  label: 'Quick navigation',
  lead: 'Create a personal site or a business app on this page.',
  settings: 'Site settings',
  subscription: 'Claude Code subscription',
  hide: 'Hide until the next visit',
  skill: 'design skill',
}

const RU: QuickNavWords = {
  label: 'Быстрая навигация',
  lead: 'Создайте на этой странице личный сайт или приложение для бизнеса.',
  settings: 'Настройки сайта',
  subscription: 'Подписка Claude Code',
  hide: 'Скрыть до следующего захода',
  skill: 'навык дизайна',
}

export function quickNavWords(lang: string): QuickNavWords {
  return lang === 'ru' ? RU : EN
}
