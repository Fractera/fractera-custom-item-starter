import { branchRoot } from "@/lib/page-tree"

// Слова первого экрана — `(publicLayer)/_data/<язык>.json` → `hello`. В коде слов нет: язык без своего файла получает английский.
export type HelloCtaWords = { subscribe: string; subscribeHint: string; bot: string; botHint: string; telegram: string; telegramHint: string }
export type HelloWords = { wordmark: string; accent: string; lead: string; points: string[]; cta: HelloCtaWords }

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
  }
}
