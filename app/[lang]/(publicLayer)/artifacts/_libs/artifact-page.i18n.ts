// The words of an artifact's page on the site (node step 968-G1a-1) — a visitor's and its owner's. `{when}`, `{tool}` are filled in place.
export type ArtifactPageUi = {
  kind: string; updated: string; copy: string; copied: string; copyFailed: string; unknown: string
  /** the page of a private artifact: its owner sees it after the sign-in, nobody else */
  closed: string; loading: string; gone: string; failed: string
  /** 975: the article's skeleton — `{n}` minutes, `{title}` in the cover's words; the contents and the questions of the private page */
  minutes: string; cover: string; contents: string; questions: string
  /** 975: the list of the public artifacts — the crumb above an artifact and the page it leads to */
  list: string; listLead: string; listEmpty: string
  /** 976: the PDF of the page — the press opposite the crumbs and what its address answers when no sheet comes */
  pdf: string; pdfFailed: string; pdfOld: string
  /** the fixed head (Roma, 2026-12-17, Telegram 2077): the matter's life — when it was made, to the minute, and its steps */
  matterCreated: string; matterSteps: string
}

const en: ArtifactPageUi = {
  kind: "Artifact", updated: "updated {when}", copy: "Copy", copied: "Copied", copyFailed: "The text was not copied. Select it and copy it by hand.",
  unknown: "This artifact is drawn by the tool «{tool}», which this site does not have.",
  closed: "Private · only you see it", loading: "Loading the artifact", gone: "This artifact is gone.", failed: "The artifact did not load. Refresh the page.",
  minutes: "{n} min read", cover: "Drawing for «{title}»", contents: "On this page", questions: "Frequently asked questions",
  pdf: "Download PDF", pdfFailed: "The PDF did not come out now. Try again in a minute.", pdfOld: "This node cannot print PDF yet: it needs an update.",
  list: "Artifacts", listLead: "Plans, instructions and comparisons made here and opened to everybody.", listEmpty: "Nothing has been opened to everybody yet.",
  matterCreated: "Matter created:", matterSteps: "Steps:",
}
const ru: ArtifactPageUi = {
  kind: "Артефакт", updated: "обновлён {when}", copy: "Скопировать", copied: "Скопировано", copyFailed: "Текст не скопировался. Выделите его и скопируйте сами.",
  unknown: "Этот артефакт рисует инструмент «{tool}», которого на этом сайте нет.",
  closed: "Приватный · видите только вы", loading: "Загружаю артефакт", gone: "Этого артефакта больше нет.", failed: "Артефакт не загрузился. Обновите страницу.",
  minutes: "{n} мин чтения", cover: "Рисунок к «{title}»", contents: "На этой странице", questions: "Частые вопросы",
  pdf: "Скачать PDF", pdfFailed: "PDF сейчас не получился. Попробуйте через минуту.", pdfOld: "Этот узел ещё не умеет печатать PDF: нужно его обновление.",
  list: "Артефакты", listLead: "Планы, инструкции и сравнения, сделанные здесь и открытые для всех.", listEmpty: "Пока ничего не открыто для всех.",
  matterCreated: "Дело создано:", matterSteps: "Шагов:",
}

const DICT: Record<string, ArtifactPageUi> = { en, ru }
export const artifactPageUi = (lang: string): ArtifactPageUi => DICT[lang] ?? en

/** A day in the page's language: «15 декабря 2026 г.». The same on the server and in the browser — a day in UTC, no clock of a reader. */
export const dayOf = (unix: number, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(unix * 1000))

/** A moment in the page's language, to the minute, on the wall of the element’s person (the process lives by their zone, lib/clock.mjs): «17 декабря 2026 г., 10:52». */
export const momentOf = (unix: number, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(unix * 1000))
