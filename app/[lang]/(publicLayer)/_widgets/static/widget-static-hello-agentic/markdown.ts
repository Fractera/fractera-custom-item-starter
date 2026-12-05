import { helloWords } from "./words"

// Тот же первый экран для машин (markdown-копия страницы и llms-full.txt).
export function markdown(lang: string): string {
  const w = helloWords(lang)
  return [`# ${w.wordmark}`, "", w.lead, "", ...w.points.map((p) => `- ${p}`), "", w.cta.subscribe, ""].join("\n")
}
