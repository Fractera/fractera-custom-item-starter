import { branchRoot } from "@/lib/page-tree"

// Слова первого экрана — `(publicLayer)/_data/<язык>.json` → `hello`. В коде слов нет: язык без своего файла получает английский.
export type HelloWords = { wordmark: string; accent: string; lead: string; points: string[]; cta: string; ctaHint: string }

const EMPTY: HelloWords = { wordmark: "", accent: "", lead: "", points: [], cta: "", ctaHint: "" }

export function helloWords(lang: string): HelloWords {
  const root = branchRoot("(publicLayer)")
  const en = (root?.en as { hello?: Partial<HelloWords> } | undefined)?.hello
  const own = (root?.overrides[lang] as { hello?: Partial<HelloWords> } | undefined)?.hello
  return { ...EMPTY, ...en, ...own }
}
