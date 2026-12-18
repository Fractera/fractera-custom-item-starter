// Words of «Как начать» — the first text of this element's Mini App (node step 840-4; the owner's words, Telegram 954, polished and agreed,
// 955/956). 987-0 (Roma, Telegram 2589: «текст приветственного сообщения безвозвратно устарел. Лучше там написать о том как пользователь
// должен в свободной форме общаться в чате и не задумываться о том какое выбрать проект или дело агент сам распределит дела в
// соответствующие проекты и создаст необходимые артефакты. Будьте естественны»): free talk replaced the two kinds of building.
// `en` base, `ru` translation; the screen picks one language and passes it as a prop — the island imports only the type.
export type TgIntroUi = { title: string; start: string; build: string; wish: string; read: string }

const en: TgIntroUi = {
  title: "How to start",
  start: "Write to the chat freely, as to a living assistant: in your own words and in any order.",
  build: "Do not think about which project or matter it belongs to. The agent sorts the matters into their projects and prepares the artifacts they need.",
  wish: "Just be natural ✨",
  read: "Read",
}

const ru: TgIntroUi = {
  title: "Как начать",
  start: "Пишите в чат свободно, как живому помощнику: своими словами и в любом порядке.",
  build: "Не думайте, в какой проект или дело это положить. Агент сам разложит дела по проектам и соберёт к ним нужные артефакты.",
  wish: "Будьте естественны ✨",
  read: "Прочитано",
}

const ALL: Record<string, TgIntroUi> = { en, ru }
export const tgIntroUi = (lang: string): TgIntroUi => ALL[lang] ?? en
