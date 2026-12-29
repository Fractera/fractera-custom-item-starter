// Small word helpers of the Mini App and the branches that open from it (node step 821; shared since core step 1015): a number with its plural form by the language's own
// rules (Intl.PluralRules — «1 страница · 3 страницы · 5 страниц»), and `{name}` holes filled. The words themselves live beside each screen; this file holds none.

/** Plural forms of one phrase: `other` is required, the rest follow Intl.PluralRules (`one`, `few`, `many`). `{n}` — the number. */
export type Plural = { other: string; one?: string; few?: string; many?: string; zero?: string }

/** `{n}` with the right form of the phrase for `n` in `lang`. */
export function plural(forms: Plural, n: number, lang: string): string {
  const rule = new Intl.PluralRules(lang).select(n) as keyof Plural
  return (forms[rule] ?? forms.other).replace("{n}", String(n))
}

/** For a line on a screen: a city never breaks at its hyphen («Нью-Йорк»), a number never parts from the word after it («5 января», «2 записи»). A message of a chat keeps the plain signs. */
export const unbroken = (text: string) => text.replaceAll("-", "\u2011").replace(/(\d) (?=\p{L})/gu, "$1\u00a0")

/** `{key}` holes of a phrase filled with values. */
export function fill(phrase: string, values: Record<string, string | number>): string {
  return phrase.replace(/\{(\w+)\}/g, (hole, key: string) => (key in values ? String(values[key]) : hole))
}
