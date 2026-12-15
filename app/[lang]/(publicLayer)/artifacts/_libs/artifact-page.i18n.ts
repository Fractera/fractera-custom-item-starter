// The words of an artifact's page on the site (node step 968-G1a-1) — a visitor's and its owner's. `{when}`, `{tool}` are filled in place.
export type ArtifactPageUi = {
  kind: string; updated: string; copy: string; copied: string; copyFailed: string; unknown: string
  /** the page of a private artifact: its owner sees it after the sign-in, nobody else */
  closed: string; loading: string; gone: string; failed: string
}

const en: ArtifactPageUi = {
  kind: "Artifact", updated: "updated {when}", copy: "Copy", copied: "Copied", copyFailed: "The text was not copied. Select it and copy it by hand.",
  unknown: "This artifact is drawn by the tool «{tool}», which this site does not have.",
  closed: "Private · only you see it", loading: "Loading the artifact", gone: "This artifact is gone.", failed: "The artifact did not load. Refresh the page.",
}
const ru: ArtifactPageUi = {
  kind: "Артефакт", updated: "обновлён {when}", copy: "Скопировать", copied: "Скопировано", copyFailed: "Текст не скопировался. Выделите его и скопируйте сами.",
  unknown: "Этот артефакт рисует инструмент «{tool}», которого на этом сайте нет.",
  closed: "Приватный · видите только вы", loading: "Загружаю артефакт", gone: "Этого артефакта больше нет.", failed: "Артефакт не загрузился. Обновите страницу.",
}

const DICT: Record<string, ArtifactPageUi> = { en, ru }
export const artifactPageUi = (lang: string): ArtifactPageUi => DICT[lang] ?? en

/** A day in the page's language: «15 декабря 2026 г.». The same on the server and in the browser — a day in UTC, no clock of a reader. */
export const dayOf = (unix: number, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(unix * 1000))
