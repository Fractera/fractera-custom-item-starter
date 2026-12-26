// Words of the widget «Projects» of this element's Telegram Mini App (node step 821). `en` is the base, `ru` the translation; the
// dictionary is the server's — the screens pick one language and pass the sort island only the words it shows.
import { type DoneUi, doneUi } from "../../../_components/tg-done-form.i18n"
import type { Plural } from "../../../_libs/words"
import type { AddItemUi } from "../../../_components/tg-add-item.client"
import type { GroupHelpUi } from "../../../_components/tg-help.client"

/** 912-2 (Roma 3614, 3624): the tree below an item — every level one screen, a file with its steps (their words — the tool
 *  `thread-timeline`, 912-3). */
export type TreeUi = {
  /** the words follow the number (993-11-4: «1 записей», «2 задач сегодня» stood on the screen) — `Plural` with no `{n}`: the number is the cell's own */
  numbers: { records: Plural; withTasks: string; today: Plural; loading: string }
  /** 916: the status marks of a row, for a screen reader — `{n}` the count */
  marks: { overdue: string; active: string; done: string; none: string }
  /** 917: «Рядом» — the person's point, the choice of the first or last event, «где я был» */
  near: {
    asking: string
    /** `{m}` — the accuracy in metres */
    here: string
    denied: string
    settings: string
    unavailable: string
    title: string
    text: string
    first: string
    firstHint: string
    last: string
    lastHint: string
    track: string
    trackHint: string
    km: string
    m: string
  }
  /** 917: a step's place on the map (Roma, Telegram 4030) and «Отметить место» */
  map: { open: string; google: string; toChat: string; sent: string; failed: string; mark: string; marked: string; markFailed: string }
  /** 917-8: the next contact's two buttons (the card Roma approved, Telegram 4004, 4056) and the window of «Другое время»; `moved` —
   *  `{when}` the new minute in words, the step the matter keeps; `quieted` — the step «Не напоминать» leaves */
  contact: {
    other: string
    quiet: string
    title: string
    text: string
    soon: { hour: string; evening: string; tomorrow: string; days3: string; week: string }
    own: string
    cancel: string
    save: string
    saving: string
    moved: string
    quieted: string
    failed: string
    past: string
  }
  sortLabel: string
  /** 917: the four orders of every screen (Roma, Telegram 4032) */
  sorts: { actual: string; last: string; popular: string; near: string }
  failed: string
  empty: string
  yesterday: string
  /** a matter quieted with no words of the person — its row's line (lib/projects/next.mjs quietWords, the same words) */
  quiet: string
  states: { open: string; waiting: string; done: string; cancelled: string }
  gist: string
  next: string
  artifacts: string
  /** 990-2 (Roma 3104, 3111): the secretary's morning question opened this matter — «Закрыть» or «Отложить» and its times */
  review: {
    close: string; later: string; when: string; failed: string
    days: { d1: string; d2: string; d3: string; week: string; month: string }
    /** the story's line of the press; `{when}` — the day the matter comes back */
    closedSaid: string; movedSaid: string
    /** core step 993-11-4: the question as a message of this chat — who asks, and its words when it was not kept (an older core) */
    who: string; ask: string
  }
  /** 968-B1: the matter's chat on top of its screen — the core's chat tool's words plus ours */
  chat: {
    emptyTitle: string; emptyNote: string; placeholder: string; send: string; attach: string; place: string; event: string; forwarded: string
    earlier: string; loading: string; failed: string; steps: string
    who: { you: string; agent: string; executor: string; clock: string; node: string; party: string }
    /** core step 1015: the planner's question this matter waits with — who asks, and what became of it; `{what}` — the key they pressed */
    asked: { who: string; answered: string; failed: string; past: string; noHour: string }
    /** 989-3 (the owner of the node, 2026-12-19, Telegram 2962–2963): who spoke an agent's message — the same words as its first line in Telegram */
    voice: { hq: string; secretary: string; builder: string; matter: string; reminder: string; node: string }
    /** core step 993-11-2 (Roma 3499, the mock 3564–3567) — what the matter's executor does now, the words of the core's progress dictionary */
    acts: { think: string; read: string; search: string; web: string; edit: string; run: string; push: string; browse: string; answer: string; remember: string; remind: string }
    /** core step 993-11-2, round 2 (Roma, 2026-12-22, Telegram 3595, 3596) — the live cloud as Telegram draws it: `head` — `{at}` the time, `{who}` the
     *  secretary of THIS matter; the steps — the core's closed set, the same words Telegram's draft says; `copy` — the «</>» in their corner */
    run: { head: string; who: string; copy: string; steps: { think: string; read: string; file: string; note: string; page: string; hand: string; need: string; window: string; answer: string; work: string } }
    /** 968-B3 — the field (Roma 1265): the × of an attached file; the model and effort of this matter's agent; what its run is doing */
    remove: string
    field: {
      model: string; effort: string; effortShort: string
      models: { opus: string; sonnet: string; haiku: string }
      efforts: { low: string; medium: string; high: string; xhigh: string; max: string }
      /** `{n}` — how many matters wait before this one */
      working: string; queued: string
      /** `{why}` — the reason in the node's words; the words themselves stay in the chat */
      notSent: string; notHanded: string
      /** 970-4 — the card's ⬆️: the words sent for the person when the matter opens one rung up; `{m}` — the model, «Opus max» */
      upAsk: string
    }
    /** 1011-11 — the three sides of a matter (Roma 4293): the head's tabs, the sheet of paper, the map. `{n}`, `{of}` — events done and all; `{d}` — a day in words */
    sides: { form: DoneUi; label: string; chat: string; artifact: string; map: string; draft: string; count: string; history: string; noDay: string; people: string; empty: string; emptyHint: string; none: string; failed: string; again: string; notDone: string; noPlaces: string; noPlacesHint: string; noPoint: string; google: string; roads: string; dayMap: string; load: string; loadHint: string }
    /** core step 993-11-5 (Roma, 2026-12-22, Telegram 3611) — what stands in the agent's way, at the end of the talk: its button, the account's window */
    stands: { open: string; openPlan: string; account: string }
    /** 968-D2 — branches (Roma 1151, the mock round 2) */
    branch: {
      tiles: string; variants: string; active: string; closedOn: string; closedHint: string; closedPlain: string; trunk: string
      close: string; reopen: string; notice: string; noticePlain: string; reasonTitle: string; reasonLabel: string; reasonHint: string
      confirm: string; failed: string
    }
  }
  /** 912-7: an artifact's page — the file's result drawn by its tool */
  artifact: {
    loading: string
    failed: string
    gone: string
    /** `{tool}` — the artifact tool its row names, absent from this element */
    unknown: string
    /** `{when}` — when it was written last */
    updated: string
    /** 975 — the head of the questions under the artifact */
    questions: string
    /** the list of a file's artifacts, for a screen reader */
    list: string
    /** 968-G1a-1 (Roma, Telegram 1288): the screen's own big title, the way back into the matter's chat, the panel */
    title: string
    back: string
    panel: string
    open: string
    copy: string
    copied: string
    copyFailed: string
    copyLink: string
    copyText: string
    publish: string
    close: string
    /** 972-6 — what the page is now: the coloured badge beside the title; `onlyYou` — the line under the panel of a private one (a public
     *  one shows its address there) */
    isPrivate: string
    isPublic: string
    onlyYou: string
    /** `noSearch` — the same window on a site, or in a language, its owner keeps closed to search engines */
    askPublish: { title: string; text: string; noSearch: string }
    askClose: { title: string; text: string }
    cancel: string
    pressFailed: string
  }
  add: {
    button: string
    /** `{place}` — where the new folder or chat goes */
    title: string
    text: string
    folder: string
    file: string
    name: string
    namePlaceholder: string
    cancel: string
    create: string
    creating: string
    errors: { "no-title": string; "title-long": string; "no-folder": string; forbidden: string; failed: string }
  }
}

export type ProjectsUi = {
  title: string
  /** `{n}` — how many directions */
  line: Plural
  /** 917: the Projects home lists only what holds something; the catalog by the strip of its sections on top (1017) */
  allDirections: string
  /** 1017: the first key of the strip of themes */
  everything: string
  sortLabel: string
  /** `{n}` of `{of}` */
  started: string
  more: Plural
  directions: Plural
  pages: Plural
  tasks: Plural
  today: Plural
  homeEmpty: string
  /** core step 993-11-4 (Roma 3499): the proposals nobody pressed yet, on top of the home — the same «— уточнить» as in Telegram */
  waiting: { title: string; clarify: string }
  statPages: string
  statActive: string
  statToday: string
  emptyItem: string
  openSite: string
  toChat: string
  toChatHint: string
  /** 826: «＋ Добавить» of a group's screen and its window */
  add: AddItemUi
  /** 826: «Справка» at the bottom of a group's screen */
  help: GroupHelpUi
  /** 912-2: the tree below an item */
  tree: TreeUi
}

const en: ProjectsUi = {
  title: "Projects",
  line: { one: "{n} direction — pick any", other: "{n} directions — pick any" },
  allDirections: "All directions",
  everything: "All",
  sortLabel: "Order",
  started: "{n} of {of} started",
  more: { one: "{n} more direction", other: "{n} more directions" },
  directions: { one: "{n} direction", other: "{n} directions" },
  pages: { one: "{n} page", other: "{n} pages" },
  tasks: { one: "{n} task in Cron", other: "{n} tasks in Cron" },
  today: { one: "{n} task today", other: "{n} tasks today" },
  homeEmpty: "No matters yet. Tell the agent about a task or a trouble — it takes it on and it appears here. Or choose a theme above.",
  waiting: { title: "Waiting for your decision", clarify: "Clarify" },
  statPages: "pages on the site",
  statActive: "active in Cron",
  statToday: "tasks today",
  emptyItem: "Nothing here yet. Tell the agent in the chat what you want here — it builds the pages on the site and the tasks in Cron.",
  openSite: "Open the site",
  toChat: "Go to the chat",
  toChatHint: "The Mini App closes and you are back in the chat with the agent.",
  add: {
    button: "Add",
    title: "A new item in «{group}»",
    text: "It appears at once, with no build. Deleting or renaming it is done only through the agent in the chat.",
    name: "Name",
    namePlaceholder: "How you will call it",
    line: "What will live here — one line",
    linePlaceholder: "Optional",
    cancel: "Cancel",
    create: "Add",
    creating: "Adding…",
    done: "Added: {name}",
    errors: {
      "no-title": "Write a name.",
      "title-long": "The name is at most 60 characters.",
      "line-long": "The line is at most 120 characters.",
      full: "This direction already has 60 items — more would not fit a phone screen.",
      taken: "An item with this name is already here.",
      forbidden: "Only the element's administrator can add items.",
      "broken-file": "The agent is editing this list right now. Try again in a minute, or tell the agent in the chat.",
      failed: "Could not add it. Try again.",
    },
  },
  help: {
    button: "Help",
    title: "Help · {group}",
    notHere: "Not here",
    how: "How it works",
    cron: "Cron",
    points: [
      "«Add» — a new item appears at once, with no build.",
      "Deleting or renaming an item — only through the agent: tell it in the chat.",
      "An item's work is pages of the site or of «Administration» and Cron tasks with its tag — the agent puts them there itself.",
      "«Go to the chat» from an item — the agent knows which project you mean.",
    ],
  },
  tree: {
    numbers: { records: { one: "record", other: "records" }, withTasks: "with tasks", today: { one: "task today", other: "tasks today" }, loading: "Loading" },
    marks: { overdue: "{n} overdue", active: "{n} in progress", done: "{n} done", none: "nothing yet" },
    near: {
      asking: "Finding where you are…",
      here: "You are here · accurate to {m} m · just now",
      denied: "No access to your location for this bot.",
      settings: "Open the settings",
      unavailable: "Location is not available on this device.",
      title: "Count the distance",
      text: "Every event of a matter has its own place. Which one counts?",
      first: "From the first event",
      firstHint: "where the matter started",
      last: "From the last event",
      lastHint: "where you dealt with it last",
      track: "Keep where I was at every opening",
      trackHint: "The Mini App notes your point each time you open it — only on this element, never shared.",
      km: "{n} km",
      m: "{n} m",
    },
    map: { open: "On the map", google: "Google Maps", toChat: "Send the place to the chat", sent: "The place is in the chat — Telegram opens it in your maps.", failed: "The place was not sent. Try once more.", mark: "Mark the place here", marked: "The place of this step is marked.", markFailed: "No point: allow this bot your location." },
    sortLabel: "Order",
    contact: {
      other: "Another time",
      quiet: "Don't remind",
      title: "When shall I ask again?",
      text: "Pick a minute: I will remind you of this matter in Telegram.",
      soon: { hour: "In an hour", evening: "Tonight at 19:00", tomorrow: "Tomorrow at 10:00", days3: "In 3 days, at 10:00", week: "In a week, at 10:00" },
      own: "My own time",
      cancel: "Cancel",
      save: "Save",
      saving: "Saving…",
      moved: "Another time: {when}",
      quieted: "No more reminders until a new time",
      failed: "It did not work. Try once more.",
      past: "That minute has passed: pick one ahead.",
    },
    sorts: { actual: "Current", last: "Latest", popular: "Popular", near: "Nearby" },
    failed: "The list did not load. Open the screen again — your data is safe.",
    empty: "Nothing here yet. Press «Add» or tell the agent in the chat — it creates a folder or a chat here.",
    yesterday: "yesterday",
    quiet: "No reminders until a time is set again",
    states: { open: "in work", waiting: "waiting", done: "done", cancelled: "cancelled" },
    gist: "Gist",
    next: "Next",
    artifacts: "Artifacts",
    review: {
      close: "✅ Close", later: "⏰ Postpone", when: "Remind me when?", failed: "Did not work — try again",
      days: { d1: "1 day", d2: "2 days", d3: "3 days", week: "a week", month: "a month" },
      closedSaid: "Closed from the morning review", movedSaid: "Postponed from the morning review until {when}",
      who: "📅 Secretary · the morning question", ask: "⏰ Is this matter still alive?",
    },
    chat: {
      emptyTitle: "No talk kept yet", emptyNote: "Write here — this matter's own agent answers.", placeholder: "Message to this matter…", send: "Send", attach: "Photo, video or file", place: "Place", event: "Event",
      remove: "Remove",
      field: {
        model: "Model", effort: "Effort", effortShort: "effort {e}",
        models: { opus: "hard work and code — the strongest, costs more", sonnet: "texts and talk", haiku: "simple things — fast and cheap" },
        efforts: { low: "faster and cheaper", medium: "as usual", high: "deeper", xhigh: "deeper still", max: "to the limit — longer and dearer" },
        working: "The matter's agent is working…", queued: "Waiting in the queue: {n} before this matter",
        notSent: "Not sent: {why}", notHanded: "Kept in the chat, but not handed to the agent: {why}",
        upAsk: "🔁 Answer my last question again with {m}.",
      },
      forwarded: "Forwarded from", earlier: "Show earlier", loading: "Loading…", failed: "The talk did not load. Pull down to try again.",
      steps: "Events",
      who: { you: "You", agent: "Agent", executor: "Executor", clock: "Reminder", node: "Node", party: "{name} · via the agent" },
      asked: { who: "🗓 Planner", answered: "You answered: {what}", failed: "It did not go through. Try once more, or answer in words.", past: "That hour is behind already. Name another one in words.", noHour: "Nothing fits that day. Name the hour in words." },
      voice: { hq: "🗂 Personal HQ", secretary: "📅 Secretary", builder: "🛠 Builder", matter: "📁 Matter", reminder: "⏰ Reminder", node: "⚙️ Node" },
      acts: { think: "is thinking", read: "is reading", search: "is searching", web: "is searching the web", edit: "is making changes", run: "is working", push: "is sending to GitHub", browse: "is working in the browser", answer: "is writing the answer", remember: "is remembering", remind: "is recalling" },
      run: { head: "🧠 thinking {at} {who}:", who: "secretary", copy: "Copy the steps", steps: { think: "thinks", read: "reads the matter", file: "looks at the attachment", note: "writes into the matter", page: "prepares a page", hand: "hands it to the builder", need: "looks for who can do it", window: "prepares a window for you", answer: "writes the answer", work: "works" } },
      sides: { form: doneUi("en"), label: "The sides of the matter", chat: "Chat", artifact: "Artifact", map: "Map", draft: "Preliminary plan", count: "{n} of {of} done", history: "The story of the matter", noDay: "No day yet", people: "Whom we call", empty: "No events yet", emptyHint: "What is agreed in the chat comes here by itself", none: "No artifacts yet. The matter’s results will appear here.", failed: "The sheet was not read", again: "Once more", notDone: "It was not marked. Try once more", noPlaces: "No places yet", noPlacesHint: "Say in the chat where it will be, and it will stand on the map", noPoint: "No point on the map", google: "Press a place to open it in Google Maps", roads: "The road and when to leave", dayMap: "The map of the day: {d}", load: "Load the map of these places", loadHint: "Then the streets stand here" },
      stands: { open: "📲 Open", openPlan: "📲 Open the subscription", account: "The agent's subscription" },
      branch: {
        tiles: "Branches · {n}", variants: "Options · {n}", active: "active · {at}", closedOn: "closed {at}", closedHint: "Closed: {reason}",
        closedPlain: "Closed", trunk: "the matter", close: "Close", reopen: "Open again",
        notice: "Branch closed on {at}: {reason}. The talk is kept; nobody can write here until the branch is opened again.",
        noticePlain: "Branch closed on {at}. The talk is kept; nobody can write here until the branch is opened again.",
        reasonTitle: "Close the branch", reasonLabel: "Why", reasonHint: "In your own words — it stays in the matter", confirm: "Close the branch",
        failed: "It did not work. Try again in a minute.",
      },
    },
    artifact: {
      loading: "Loading the artifact",
      failed: "The artifact did not load. Open it again — your data is safe.",
      gone: "This artifact is gone. Its file is still here.",
      unknown: "This artifact is drawn by the tool «{tool}», which this element does not have. Ask the agent in the chat: it says whether a build is needed.",
      updated: "updated {when}",
      questions: "Frequently asked questions",
      list: "The file's artifacts",
      title: "Artifact",
      back: "Back to the chat",
      panel: "What to do with the artifact",
      open: "Open",
      copy: "Copy",
      copied: "Copied",
      copyFailed: "Nothing was copied. Select the text and copy it by hand.",
      copyLink: "Copy the link",
      copyText: "Copy the text",
      publish: "Make public",
      close: "Make private",
      isPrivate: "Private",
      isPublic: "Public",
      onlyYou: "Only you see it",
      askPublish: { title: "Make the artifact public?", text: "Anyone will see this page, and search engines like Google may find it. The chat stays closed.", noSearch: "Anyone with the link will see this page. Search engines will not find it: the site's settings keep them out. The chat stays closed." },
      askClose: { title: "Make the artifact private?", text: "Only you will see the page again. A card already sent in a messenger stays there." },
      cancel: "Cancel",
      pressFailed: "It did not work. Try again in a minute.",
    },
    add: {
      button: "Add",
      title: "New in «{place}»",
      text: "A folder holds other folders and chats; a chat is one matter with its steps. The agent can do the same from your words.",
      folder: "Folder",
      file: "Chat",
      name: "Name",
      namePlaceholder: "For example, Reels",
      cancel: "Cancel",
      create: "Create",
      creating: "Creating…",
      errors: { "no-title": "Write a name.", "title-long": "The name is longer than 120 characters.", "no-folder": "This folder is gone — open the screen again.", forbidden: "Only the administrator and the architect can add here.", failed: "It did not work. Try again in a minute." },
    },
  },
}

const ru: ProjectsUi = {
  title: "Проекты",
  line: { one: "{n} направление — выберите любое", few: "{n} направления — выберите любое", many: "{n} направлений — выберите любое", other: "{n} направления — выберите любое" },
  allDirections: "Все направления",
  everything: "Все",
  sortLabel: "Порядок",
  started: "начато {n} из {of}",
  more: { one: "ещё {n} направление", few: "ещё {n} направления", many: "ещё {n} направлений", other: "ещё {n} направления" },
  directions: { one: "{n} направление", few: "{n} направления", many: "{n} направлений", other: "{n} направления" },
  pages: { one: "{n} страница", few: "{n} страницы", many: "{n} страниц", other: "{n} страницы" },
  tasks: { one: "{n} задача в Cron", few: "{n} задачи в Cron", many: "{n} задач в Cron", other: "{n} задачи в Cron" },
  today: { one: "{n} задача сегодня", few: "{n} задачи сегодня", many: "{n} задач сегодня", other: "{n} задачи сегодня" },
  homeEmpty: "Дел пока нет. Расскажите агенту о задаче или проблеме — он возьмёт её в работу, и она появится здесь. Или выберите тему выше.",
  waiting: { title: "Ждёт вашего решения", clarify: "Уточнить" },
  statPages: "страниц на сайте",
  statActive: "активных в Cron",
  statToday: "задач сегодня",
  emptyItem: "Здесь пока пусто. Расскажите агенту в чате, что вы хотите здесь сделать, — он соберёт страницы на сайте и задачи в Cron.",
  openSite: "Открыть сайт",
  toChat: "Перейти в чат",
  toChatHint: "Мини-приложение закроется, и вы вернётесь в чат с агентом.",
  add: {
    button: "Добавить",
    title: "Новый пункт в «{group}»",
    text: "Пункт появится сразу, без сборки. Удалить или переименовать его можно только через агента в чате.",
    name: "Название",
    namePlaceholder: "Как назовёте пункт",
    line: "Что здесь будет — одна строка",
    linePlaceholder: "Необязательно",
    cancel: "Отмена",
    create: "Добавить",
    creating: "Добавляю…",
    done: "Добавлено: {name}",
    errors: {
      "no-title": "Напишите название.",
      "title-long": "Название — не длиннее 60 знаков.",
      "line-long": "Строка — не длиннее 120 знаков.",
      full: "В этом направлении уже 60 пунктов — больше не поместится на экране телефона.",
      taken: "Пункт с таким названием уже есть.",
      forbidden: "Добавлять пункты может только администратор элемента.",
      "broken-file": "Этот список сейчас правит агент. Попробуйте через минуту или скажите агенту в чате.",
      failed: "Не получилось добавить. Попробуйте ещё раз.",
    },
  },
  help: {
    button: "Справка",
    title: "Справка · {group}",
    notHere: "Не сюда",
    how: "Как здесь работать",
    cron: "Cron",
    points: [
      "«Добавить» — новый пункт появится сразу, без сборки.",
      "Удалить или переименовать пункт можно только через агента: скажите ему в чате.",
      "Работа пункта — это страницы сайта или «Администрирования» и задачи Cron с его меткой. Агент ставит их сам.",
      "«Перейти в чат» из пункта — агент поймёт, о каком проекте речь.",
    ],
  },
  tree: {
    numbers: { records: { one: "запись", few: "записи", other: "записей" }, withTasks: "с задачами", today: { one: "задача сегодня", few: "задачи сегодня", other: "задач сегодня" }, loading: "Загружаю" },
    marks: { overdue: "просрочено: {n}", active: "в работе: {n}", done: "завершено: {n}", none: "пока пусто" },
    near: {
      asking: "Узнаю, где ты…",
      here: "Ты здесь · точность {m} м · только что",
      denied: "У этого бота нет доступа к геопозиции.",
      settings: "Открыть настройки",
      unavailable: "Геопозиция недоступна на этом устройстве.",
      title: "Считать расстояние",
      text: "Место у каждого события дела своё. От какого считать?",
      first: "От первого события",
      firstHint: "где дело началось",
      last: "От последнего события",
      lastHint: "где ты занимался им в последний раз",
      track: "Записывать, где я был, при каждом открытии",
      trackHint: "Мини-приложение отмечает твою точку при каждом открытии — только в этом элементе, никому не передаётся.",
      km: "{n} км",
      m: "{n} м",
    },
    map: { open: "На карте", google: "Google Карты", toChat: "Прислать место в чат", sent: "Место в чате — Telegram откроет его в твоих картах.", failed: "Место не отправилось. Попробуй ещё раз.", mark: "Отметить место здесь", marked: "Место этого шага отмечено.", markFailed: "Нет точки: разреши этому боту геопозицию." },
    sortLabel: "Порядок",
    contact: {
      other: "Другое время",
      quiet: "Не напоминать",
      title: "Когда спросить снова?",
      text: "Выбери минуту — я напомню об этом деле в Telegram.",
      soon: { hour: "Через час", evening: "Сегодня в 19:00", tomorrow: "Завтра в 10:00", days3: "Через 3 дня, в 10:00", week: "Через неделю, в 10:00" },
      own: "Своё время",
      cancel: "Отмена",
      save: "Сохранить",
      saving: "Сохраняю…",
      moved: "Другое время: {when}",
      quieted: "Больше не напоминать — до нового времени",
      failed: "Не получилось. Попробуй ещё раз.",
      past: "Эта минута уже прошла — выбери впереди.",
    },
    sorts: { actual: "Актуальные", last: "Последние", popular: "Популярные", near: "Рядом" },
    failed: "Список не загрузился. Откройте экран снова — данные на месте.",
    empty: "Здесь пока пусто. Нажмите «Добавить» или скажите агенту в чате — он заведёт здесь папку или чат.",
    yesterday: "вчера",
    quiet: "Без напоминаний — пока не назначено новое время",
    states: { open: "в работе", waiting: "ждёт ответа", done: "готово", cancelled: "отменён" },
    gist: "Суть",
    next: "Дальше",
    artifacts: "Артефакты",
    review: {
      close: "✅ Закрыть", later: "⏰ Отложить", when: "Когда напомнить?", failed: "Не получилось — попробуй ещё раз",
      days: { d1: "1 день", d2: "2 дня", d3: "3 дня", week: "неделя", month: "месяц" },
      closedSaid: "Закрыто из утреннего разбора", movedSaid: "Отложено из утреннего разбора до {when}",
      who: "📅 Секретарь · утренний вопрос", ask: "⏰ Это дело ещё живо?",
    },
    chat: {
      emptyTitle: "Переписки пока нет", emptyNote: "Напишите сюда — ответит агент этого дела.", placeholder: "Сообщение в дело…", send: "Отправить", attach: "Фото, видео или файл", place: "Место", event: "Событие",
      remove: "Убрать",
      field: {
        model: "Модель", effort: "Усилие", effortShort: "усилие {e}",
        models: { opus: "сложное и код — сильнее всех, дороже", sonnet: "тексты и разговор", haiku: "простые дела — быстро и дёшево" },
        efforts: { low: "быстрее и дешевле", medium: "обычно", high: "глубже", xhigh: "ещё глубже", max: "до предела — дольше и дороже" },
        working: "Агент дела работает…", queued: "В очереди: перед этим делом ещё {n}",
        notSent: "Не отправлено: {why}", notHanded: "Сохранено в деле, но агенту не передано: {why}",
        upAsk: "🔁 Ответь заново моделью {m} на мой последний вопрос.",
      },
      forwarded: "Переслано от", earlier: "Показать раньше", loading: "Загружаю…", failed: "Переписка не загрузилась. Потяните вниз, чтобы повторить.",
      steps: "События",
      who: { you: "Вы", agent: "Агент", executor: "Исполнитель", clock: "Напоминание", node: "Узел", party: "{name} · через агента" },
      asked: { who: "🗓 Планировщик", answered: "Вы ответили: {what}", failed: "Не вышло. Попробуйте ещё раз или ответьте словами.", past: "Этот час уже прошёл. Назовите другой словами.", noHour: "На этот день ничего не подошло. Назовите час словами." },
      voice: { hq: "🗂 Личный Штаб", secretary: "📅 Секретарь", builder: "🛠 Строитель", matter: "📁 Дело", reminder: "⏰ Напоминание", node: "⚙️ Узел" },
      acts: { think: "думает", read: "читает", search: "ищет", web: "ищет в интернете", edit: "вносит правки", run: "работает", push: "отправляет в GitHub", browse: "работает в браузере", answer: "пишет ответ", remember: "запоминает", remind: "вспоминает" },
      run: { head: "🧠 thinking {at} {who}:", who: "секретарь", copy: "Скопировать шаги", steps: { think: "думает", read: "читает дело", file: "смотрит вложение", note: "записывает в дело", page: "готовит страницу", hand: "передаёт строителю", need: "ищет, кто это сделает", window: "готовит окно для тебя", answer: "пишет ответ", work: "работает" } },
      sides: { form: doneUi("ru"), label: "Стороны дела", chat: "Чат", artifact: "Артефакт", map: "Карта", draft: "Предварительный план", count: "сделано {n} из {of}", history: "История дела", noDay: "День не назначен", people: "Кого зовём", empty: "Событий пока нет", emptyHint: "Что решится в чате, само встанет сюда", none: "Артефактов пока нет. Итоги дела появятся здесь.", failed: "Лист не прочитался", again: "Ещё раз", notDone: "Не отметилось. Попробуй ещё раз", noPlaces: "Мест пока нет", noPlacesHint: "Скажи в чате, где это будет, и место встанет на карту", noPoint: "Точки на карте нет", google: "Нажми на место, чтобы открыть его в Google Maps", roads: "Дорога и когда выезжать", dayMap: "Карта дня: {d}", load: "Загрузить карту этих мест", loadHint: "И здесь встанут улицы" },
      stands: { open: "📲 Открыть", openPlan: "📲 Открыть подписку", account: "Подписка агента" },
      branch: {
        tiles: "Ветки · {n}", variants: "Варианты · {n}", active: "активна · {at}", closedOn: "закрыта {at}", closedHint: "Закрыта: {reason}",
        closedPlain: "Закрыта", trunk: "дело", close: "Закрыть", reopen: "Открыть снова",
        notice: "Ветка закрыта {at}: {reason}. Переписка сохранена, писать сюда нельзя, пока ветку не откроют снова.",
        noticePlain: "Ветка закрыта {at}. Переписка сохранена, писать сюда нельзя, пока ветку не откроют снова.",
        reasonTitle: "Закрыть ветку", reasonLabel: "Почему", reasonHint: "Своими словами — это останется в деле", confirm: "Закрыть ветку",
        failed: "Не получилось. Попробуйте через минуту.",
      },
    },
    artifact: {
      loading: "Загружаю артефакт",
      failed: "Артефакт не загрузился. Откройте его снова — данные на месте.",
      gone: "Этого артефакта больше нет. Его файл на месте.",
      unknown: "Этот артефакт рисует инструмент «{tool}», которого в этом элементе нет. Спросите агента в чате: он скажет, нужна ли сборка.",
      updated: "обновлён {when}",
      questions: "Частые вопросы",
      list: "Артефакты файла",
      title: "Артефакт",
      back: "Вернуться в чат",
      panel: "Что сделать с артефактом",
      open: "Открыть",
      copy: "Скопировать",
      copied: "Скопировано",
      copyFailed: "Не скопировалось. Выделите текст и скопируйте его сами.",
      copyLink: "Скопировать ссылку",
      copyText: "Скопировать текст",
      publish: "Сделать публичным",
      close: "Сделать приватным",
      isPrivate: "Приватный",
      isPublic: "Публичный",
      onlyYou: "Видите только вы",
      askPublish: { title: "Сделать артефакт публичным?", text: "Страницу увидит любой, её смогут найти Google и другие поисковики. Чат останется закрытым.", noSearch: "Страницу увидит любой, у кого есть ссылка. Поисковики её не найдут: сайт или этот язык закрыт для них в настройках. Чат останется закрытым." },
      askClose: { title: "Сделать артефакт приватным?", text: "Страницу снова будете видеть только вы. Карточка, уже отправленная в мессенджере, там останется." },
      cancel: "Отмена",
      pressFailed: "Не получилось. Попробуйте через минуту.",
    },
    add: {
      button: "Добавить",
      title: "Новое в «{place}»",
      text: "В папке живут другие папки и чаты; чат — одно дело со своими шагами. То же самое агент сделает по вашим словам.",
      folder: "Папка",
      file: "Чат",
      name: "Название",
      namePlaceholder: "Например, Reels",
      cancel: "Отмена",
      create: "Создать",
      creating: "Создаю…",
      errors: { "no-title": "Напишите название.", "title-long": "Название длиннее 120 знаков.", "no-folder": "Этой папки уже нет — откройте экран снова.", forbidden: "Добавлять здесь могут только администратор и архитектор.", failed: "Не получилось. Попробуйте через минуту." },
    },
  },
}

const ALL: Record<string, ProjectsUi> = { en, ru }

export const projectsUi = (lang: string): ProjectsUi => ALL[lang] ?? en
