// The window «Скоро» of this element's Mini App (core step 951): what a gadget or a kind of apps will do — Roma's own words (Telegram 602,
// «В модальном окне кроме слова скоро напишешь следующее»), punctuated, never retold. The server picks the language and passes it down.

export type TgSoonItem = { title: string; text: string[] }
export type TgSoonUi = { soon: string; items: Record<string, TgSoonItem> }

const ru: TgSoonUi = {
  soon: "Скоро",
  items: {
    glasses: {
      title: "Умные очки",
      text: [
        "Посмотрите на человека или объект — и мгновенно получите историю из глубокой памяти, связанную с этим объектом или человеком.",
        "Например, вы работаете на выставке: смотрите на объекты, общаетесь с людьми, смотрите на визитные карточки — а в конце мероприятия получаете глубокий итог и анализ посещения в формате отчёта.",
        "Представьте, что вы работаете в ресторане и помните каждого клиента: когда он приходил, что заказывал, с кем из сотрудников общался и о чём. Личное общение помогает укрепить доверие.",
      ],
    },
    headphones: {
      title: "Наушники",
      text: [
        "Общайтесь с искусственным интеллектом Telegram без компьютера и телефона.",
        "Начните беседу с фразы, например: «Привет, Fractera, слушай моё задание» или «Привет, Fractera, какие у меня на сегодня запланированы дела?»",
        "Подключите ElevenLabs и настройте подходящий голос, чтобы агент произносил уведомления.",
      ],
    },
    phone: {
      title: "Телефон — автоответчик",
      text: [
        "В режиме автоответчика телефон отвечает вашим голосом на звонки, на которые вы не можете ответить.",
        "Например, вы ждёте важный звонок, но пользоваться телефоном сейчас невозможно. Расскажите агенту, как он должен реагировать на звонки сегодня, — и он будет общаться от вашего имени, опираясь на ваше разрешение и глубокую память.",
      ],
    },
    telegram: {
      title: "Новое Telegram-приложение",
      text: [
        "Создавайте Telegram-приложения для вашего бизнеса: взаимодействуйте с клиентами в Telegram, дайте им личный кабинет и дашборд заказов.",
        "Создайте всё, что пожелаете, всё, что приходит в голову, — голосом, и получите такое же красивое приложение, как то, в котором вы сейчас находитесь.",
      ],
    },
    android: { title: "Новое Android-приложение", text: ["Android-приложения элемента — у каждого своё строительство, как у сайта."] },
    ios: { title: "Новое iOS-приложение", text: ["iOS-приложения элемента — у каждого своё строительство, как у сайта."] },
  },
}

const en: TgSoonUi = {
  soon: "Soon",
  items: {
    glasses: {
      title: "Smart glasses",
      text: [
        "Look at a person or an object and instantly get the history the deep memory keeps about them.",
        "Say you work at an exhibition: you look at the stands, talk to people, look at business cards — and at the end you get a deep summary and an analysis of the visit as a report.",
        "Imagine you work in a restaurant and remember every guest: when they came, what they ordered, which of the staff they talked to and about what. Personal contact builds trust.",
      ],
    },
    headphones: {
      title: "Headphones",
      text: [
        "Talk to the AI in Telegram without a computer or a phone.",
        "Start with a phrase such as «Hi Fractera, here is my task» or «Hi Fractera, what is on my plan today?»",
        "Connect ElevenLabs and pick a voice so the agent speaks its notifications.",
      ],
    },
    phone: {
      title: "Phone — answering machine",
      text: [
        "As an answering machine the phone answers in your voice the calls you cannot take.",
        "Say you wait for an important call but cannot use the phone right now. Tell the agent how to treat today's calls — and it talks on your behalf, within your permission and the deep memory.",
      ],
    },
    telegram: {
      title: "A new Telegram app",
      text: [
        "Build Telegram apps for your business: talk to your clients in Telegram, give them a personal account and a dashboard of orders.",
        "Create anything that comes to mind, by voice, and get an app as beautiful as the one you are in now.",
      ],
    },
    android: { title: "A new Android app", text: ["The element's Android apps — each with its own building, like the site."] },
    ios: { title: "A new iOS app", text: ["The element's iOS apps — each with its own building, like the site."] },
  },
}

export const tgSoonUi = (lang: string): TgSoonUi => (lang === "ru" ? ru : en)
