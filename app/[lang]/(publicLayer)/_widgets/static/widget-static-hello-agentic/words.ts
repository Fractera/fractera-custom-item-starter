import { branchRoot } from "@/lib/page-tree"

// Слова первого экрана — `(publicLayer)/_data/<язык>.json` → `hello`. В коде слов нет: язык без своего файла получает английский.
export type HelloCtaWords = { subscribe: string; subscribeHint: string; bot: string; botHint: string; telegram: string; telegramHint: string }
// 915-8 (Roma 4112): the lead typed on a wide screen — the intro in its parts with their pauses (ms), then the cycle of phrases
export type HelloTypewriterWords = { intro: [string, number][]; phrases: string[]; pause: string; play: string; back: string; forward: string }
export type HelloWords = { wordmark: string; accent: string; lead: string; points: string[]; cta: HelloCtaWords; typewriter: HelloTypewriterWords }

const NO_CTA: HelloCtaWords = { subscribe: "", subscribeHint: "", bot: "", botHint: "", telegram: "", telegramHint: "" }

export function helloWords(lang: string): HelloWords {
  const root = branchRoot("(publicLayer)")
  const en = (root?.en as { hello?: Partial<HelloWords> } | undefined)?.hello
  const own = (root?.overrides[lang] as { hello?: Partial<HelloWords> } | undefined)?.hello
  return {
    wordmark: own?.wordmark ?? en?.wordmark ?? "",
    accent: own?.accent ?? en?.accent ?? "",
    lead: own?.lead ?? en?.lead ?? "",
    points: own?.points ?? en?.points ?? [],
    cta: { ...NO_CTA, ...en?.cta, ...own?.cta },
    typewriter: { intro: [], phrases: [], pause: "", play: "", back: "", forward: "", ...en?.typewriter, ...own?.typewriter },
  }
}
