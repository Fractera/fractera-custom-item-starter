// The words of the feed «Ждут вас» (core step 1015, the agreed screen 3). `en` is the base, `ru` the translation; the server picks one language.
import type { WaitRowWords } from "@/lib/waits/face"

/** `foot` names only what really comes here today: the requests of sites join with the browser's next part. */
export type WaitsUi = WaitRowWords & { title: string; home: string; now: string; later: string; more: string; foot: string; silent: string; failed: string; again: string; none: { title: string; text: string } }

const en: WaitsUi = {
  title: "Waiting for you", home: "Home", now: "You decide", later: "Can wait", letter: "{who} waits for an answer", till: "by {day}", draft: "The answer: {who}", ready: "ready, it needs your “yes”", more: "And {n} more in the mail", foot: "The mail and your matters come together here. Decided, and the row is gone.",
  silent: "The mail does not answer now, some letters may be missing here.", failed: "What waits for you was not read.", again: "Try again", none: { title: "Nobody is waiting for you now", text: "When something new comes, the card stands on the home again." },
}
const ru: WaitsUi = {
  title: "Ждут вас", home: "Главная", now: "Решаете вы", later: "Можно позже", letter: "{who} ждёт ответа", till: "до {day}", draft: "Ответ: {who}", ready: "готов, нужно ваше «да»", more: "И ещё {n} в почте", foot: "Почта и дела собираются сюда. Решили, и строка исчезла.",
  silent: "Почта сейчас не отвечает, писем здесь может не хватать.", failed: "Не получилось прочитать, что вас ждёт.", again: "Попробовать ещё раз", none: { title: "Сейчас вас никто не ждёт", text: "Появится новое, и карточка снова встанет на главной." },
}
export const waitsUi = (lang: string): WaitsUi => (lang === "ru" ? ru : en)
