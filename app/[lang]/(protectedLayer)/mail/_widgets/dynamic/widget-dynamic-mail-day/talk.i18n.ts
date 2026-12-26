// The words the chat tool draws the talk of the mail with (core step 1015). Two languages, as the Mini App's.
import type { ChatUi } from "@/_tools/chat/types/chat"

export type TalkUi = { chat: ChatUi; field: { model: string; effort: string; effortShort: string; models: Record<string, string>; efforts: Record<string, string> } }

const en: TalkUi = {
  chat: { emptyTitle: "", emptyNote: "", placeholder: "", send: "Send", attach: "Attach a file", place: "Place", event: "Event", forwarded: "from", remove: "Remove" },
  field: { model: "Model", effort: "Effort", effortShort: "effort {e}", models: { opus: "the strongest, costs more", sonnet: "texts and talk", haiku: "simple things, fast and cheap" }, efforts: { low: "quick", medium: "as a rule", high: "thinks longer" } },
}
const ru: TalkUi = {
  chat: { emptyTitle: "", emptyNote: "", placeholder: "", send: "Отправить", attach: "Прикрепить файл", place: "Место", event: "Событие", forwarded: "от", remove: "Убрать" },
  field: { model: "Модель", effort: "Усилие", effortShort: "усилие {e}", models: { opus: "сильнее всех, дороже", sonnet: "тексты и разговор", haiku: "простое, быстро и дёшево" }, efforts: { low: "быстро", medium: "обычно", high: "думает дольше" } },
}
export const talkUi = (lang: string): TalkUi => (lang === "ru" ? ru : en)
