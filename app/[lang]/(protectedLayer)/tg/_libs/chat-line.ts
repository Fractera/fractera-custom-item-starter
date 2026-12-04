// The line the element's own bot writes into the chat when the person presses «Перейти в чат» in a section (node step 840-4; the owner,
// Telegram 947, phrase 14 of 953). A pure function — the door `tg/api/context` sends it, the test reads it.
const LINE: Record<string, string> = {
  en: "📍 You came from the section: {path}. Write — I answer about it.",
  ru: "📍 Вы пришли из раздела: {path}. Пишите — отвечу про него.",
}
// 912-3: a chat of the Projects tree, and a step of it — the agent goes on from the chat's brief.
const CHAT: Record<string, string> = {
  en: "📍 You are in the chat «{title}» · {place}. Write — I go on.",
  ru: "📍 Вы в чате «{title}» · {place}. Пишите — продолжу.",
}
const STEP: Record<string, string> = {
  en: "📍 The step «{step}» of the chat «{title}». Write — I go on from it.",
  ru: "📍 Шаг «{step}» в чате «{title}». Пишите — продолжу с него.",
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

// 852-7: a quiz node sends its question with the path — the person answers it right there in the chat (Roma, Telegram 1299:
// «передаёт путь и предустановленные сообщения»). 912-3: `chat` — the chat they pressed in (and its step) with its place read from the
// tree (a deep chat's path is longer than the six titles the door keeps).
export function chatLine(lang: string, path: string[], ask?: string | null, chat?: { title: string; place: string; step: string | null } | null): string {
  if (chat) {
    const words = chat.step ? STEP[lang] ?? STEP.en : CHAT[lang] ?? CHAT.en
    return words.replace("{title}", clip(chat.title, 80)).replace("{step}", clip(chat.step ?? "", 80)).replace("{place}", chat.place)
  }
  const line = (LINE[lang] ?? LINE.en).replace("{path}", path.join(" › "))
  return ask ? `${line}\n❓ ${ask}` : line
}
