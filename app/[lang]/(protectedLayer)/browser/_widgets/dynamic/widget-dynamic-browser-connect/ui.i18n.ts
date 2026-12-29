// The words of the helper that connects the browser (core step 1012-2, the agreed screens 7–9). Two languages, as the Mini App's.
import type { ChatUi } from "@/_tools/chat/types/chat"
import type { DrawWords } from "../../../_libs/drawings"

type Step = { have: string; do: string; draw: string }
export type ConnectUi = {
  crumb: string; title: string; menu: string; home: string; steps: string[]; of: string
  hello: string; atComputer: string; yes: string; link: string; later: string; chose: string
  linkSent: string; linkFailed: string; check: string; noSee: string; photo: string; checking: string; opening: string; thinking: string
  step: Record<1 | 2 | 3 | 4 | 5, Step>; asAccount: string; again3: string; again: string; notOpened: string; limit: string; away: string
  which: string; nameless: string
  done: { site: string; title: string; text: string; back: string; practise: string; soon: string }
  silent: string; stale: string; failed: string; notOwner: string; noAnswer: string; busy: string; onlyPhoto: string
  draw: DrawWords; chat: ChatUi
  field: { model: string; effort: string; effortShort: string; models: Record<string, string>; efforts: Record<string, string> }
}

const en: ConnectUi = {
  crumb: "Browser", title: "Connection", menu: "Menu", home: "Home", steps: ["Chrome", "Profile", "Extension", "Sign-in", "Consent"], of: "Step {n} of 5: {name}",
  hello: "Hello! I help only with connecting the browser. Matters and building live in other chats.", atComputer: "Are you at the computer now?", yes: "Yes, I am", link: "Send a link to the computer", later: "Later", chose: "You chose: {what}",
  linkSent: "Done. The bot has written to you: open that message in Telegram on the computer and press the button, we go on there.", linkFailed: "The message did not go. Try once more.",
  // @person — their own laptop: the Chrome they opened stands there
  check: "Done, check it", noSee: "I do not see it, I will send a photo", photo: "Take a photo of the screen and attach it below, with the plus. I will say where to press.", checking: "Checking", opening: "Opening a page on your laptop, up to two minutes", thinking: "Looking",
  step: {
    1: { have: "", do: "Open Google Chrome on the computer.", draw: "Chrome in the row of apps" },
    2: { have: "Chrome is open.", do: "Open the profile you use every day: the round picture at the top right.", draw: "The round picture of the profile" },
    3: { have: "The profile is open.", do: "Press the puzzle at the top right and choose Claude. Not in the list? Add “Claude” from the Chrome Web Store.", draw: "The puzzle and Claude under it" },
    4: { have: "The extension works.", do: "Look who is signed in to it. It must be the same Claude account your node works with.", draw: "The account in the Claude extension" },
    // @person — their own laptop: the Chrome they opened stands there
    5: { have: "I see your browser.", do: "Now a check by deed: I open a practice page on your laptop. If Claude asks for permission, press “Allow”.", draw: "The button “Allow” of the extension" },
  },
  asAccount: "Look who is signed in to it. The node works as **{account}**, the same must stand here.",
  again3: "I still do not see the extension. Either it is not in this profile, or nobody is signed in to it. Open Claude under the puzzle and sign in.", again: "Not yet. Look at the picture and try again, or send me a photo of the screen.", notOpened: "The page did not open. The extension may have asked for permission: look at the laptop and press “Allow”.",
  limit: "Claude's limit is used up, so I cannot check now. Your steps are right, come back when it renews.", away: "The computer does not answer: it is asleep or has no network. Wake it up and press again.",
  which: "I see several browsers. Which one do I work in?", nameless: "Browser without a name",
  // @person — their own laptop: the Chrome they opened stands there
  done: { site: "practice page", title: "The browser is connected", text: "I opened a page on your laptop, you can see it. The switch “My browser” is on.", back: "Back to the matter", practise: "Try it together", soon: "soon" },
  silent: "“Browser” does not answer now. Try again in a minute.", stale: "Telegram's signature is out of date. Close the app and open it again.", failed: "It did not go through. Try again.", notOwner: "Only the owner of the node connects the browser.", noAnswer: "I could not answer now. Go on by the buttons or ask again.", busy: "I am still answering the last question.", onlyPhoto: "I can look only at a photo here.",
  draw: { tab: "New tab", extensions: "Extensions", profile: "Your profile", signIn: "Sign in", signedAs: "your Claude account", allow: "Allow", asks: "Claude asks to open a page" },
  chat: { emptyTitle: "", emptyNote: "", placeholder: "Answer by a button or write…", send: "Send", attach: "Photo of the screen", place: "Place", event: "Event", forwarded: "from", remove: "Remove" },
  field: { model: "Model", effort: "Effort", effortShort: "effort {e}", models: { opus: "the strongest, costs more", sonnet: "texts and talk", haiku: "simple things, fast and cheap" }, efforts: { low: "quick", medium: "as a rule", high: "thinks longer" } },
}

const ru: ConnectUi = {
  crumb: "Браузер", title: "Подключение", menu: "Меню", home: "Главная", steps: ["Chrome", "Профиль", "Расширение", "Вход", "Согласие"], of: "Шаг {n} из 5: {name}",
  hello: "Здравствуйте! Я помогаю только с подключением браузера. Дела и стройка живут в других чатах.", atComputer: "Вы сейчас за компьютером?", yes: "Да, я за ним", link: "Пришли ссылку на компьютер", later: "Позже", chose: "Вы выбрали: {what}",
  linkSent: "Готово. Бот написал вам: откройте это сообщение в Telegram на компьютере и нажмите кнопку, продолжим там.", linkFailed: "Сообщение не ушло. Попробуйте ещё раз.",
  // @person — their own laptop: the Chrome they opened stands there
  check: "Сделал, проверь", noSee: "Не вижу такого, пришлю фото", photo: "Сфотографируйте экран и прикрепите снимок внизу, через плюс. Скажу, куда нажать.", checking: "Проверяю", opening: "Открываю страницу на вашем ноутбуке, до двух минут", thinking: "Смотрю",
  step: {
    1: { have: "", do: "Откройте Google Chrome на компьютере.", draw: "Chrome в ряду программ" },
    2: { have: "Chrome открыт.", do: "Откройте профиль, которым пользуетесь каждый день: круглая картинка справа вверху.", draw: "Круглая картинка профиля" },
    3: { have: "Профиль открыт.", do: "Нажмите на пазл справа вверху и выберите Claude. Нет в списке? Добавьте «Claude» из магазина Chrome.", draw: "Пазл и Claude под ним" },
    4: { have: "Расширение работает.", do: "Посмотрите, кто в нём вошёл. Нужен тот же аккаунт Claude, на котором работает ваш узел.", draw: "Аккаунт в расширении Claude" },
    // @person — their own laptop: the Chrome they opened stands there
    5: { have: "Вижу ваш браузер.", do: "Теперь проверка делом: открою учебную страницу на вашем ноутбуке. Если Claude спросит разрешение, нажмите «Разрешить».", draw: "Кнопка «Разрешить» у расширения" },
  },
  asAccount: "Посмотрите, кто в нём вошёл. Узел работает как **{account}**, здесь должен стоять он же.",
  again3: "Расширения пока не вижу. Либо его нет в этом профиле, либо в нём никто не вошёл. Откройте Claude под пазлом и войдите.", again: "Пока нет. Посмотрите на рисунок и попробуйте ещё раз или пришлите фото экрана.", notOpened: "Страница не открылась. Возможно, расширение спросило разрешение: посмотрите на ноутбук и нажмите «Разрешить».",
  limit: "Лимит Claude исчерпан, поэтому проверить сейчас не могу. Вы всё сделали верно, вернитесь, когда он обновится.", away: "Компьютер не отвечает: спит или без сети. Разбудите его и нажмите ещё раз.",
  which: "Вижу несколько браузеров. В каком работать?", nameless: "Браузер без имени",
  // @person — their own laptop: the Chrome they opened stands there
  done: { site: "учебная страница", title: "Браузер подключён", text: "Я открыл страницу на вашем ноутбуке, вы её видите. Переключатель «Мой браузер» включён.", back: "Вернуться к делу", practise: "Попробовать вместе", soon: "скоро" },
  silent: "«Браузер» сейчас не отвечает. Попробуйте через минуту.", stale: "Подпись Telegram устарела. Закройте приложение и откройте его снова.", failed: "Не вышло. Попробуйте ещё раз.", notOwner: "Браузер подключает только владелец узла.", noAnswer: "Сейчас не смог ответить. Продолжайте кнопками или спросите ещё раз.", busy: "Ещё отвечаю на прошлый вопрос.", onlyPhoto: "Здесь я смотрю только фото.",
  draw: { tab: "Новая вкладка", extensions: "Расширения", profile: "Ваш профиль", signIn: "Войти", signedAs: "ваш аккаунт Claude", allow: "Разрешить", asks: "Claude хочет открыть страницу" },
  chat: { emptyTitle: "", emptyNote: "", placeholder: "Ответь кнопкой или напиши словами…", send: "Отправить", attach: "Фото экрана", place: "Место", event: "Событие", forwarded: "от", remove: "Убрать" },
  field: { model: "Модель", effort: "Усилие", effortShort: "усилие {e}", models: { opus: "сильнее всех, дороже", sonnet: "тексты и разговор", haiku: "простое, быстро и дёшево" }, efforts: { low: "быстро", medium: "обычно", high: "думает дольше" } },
}

export const connectUi = (lang: string): ConnectUi => (lang === "ru" ? ru : en)
