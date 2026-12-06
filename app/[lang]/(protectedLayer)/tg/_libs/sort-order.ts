// The four orders of the Mini App's Projects (node step 917; Roma, Telegram 4032: «они должны существовать всегда и везде … по умолчанию
// … актуальные … все — бессмысленно. Вместо неё должна быть последние … рядом … задачи поблизости ко мне»). One pure rule for the server
// (a level's rows, sorted before its pages are cut) and the screens' islands (a section's groups, a group's items, the home): an order
// never hides a row — what has nothing to show sinks to the end.

export type SortKey = "actual" | "last" | "popular" | "near"
export const SORT_KEYS: SortKey[] = ["actual", "last", "popular", "near"]
export const DEFAULT_SORT: SortKey = "actual"
export const isSort = (v: unknown): v is SortKey => typeof v === "string" && (SORT_KEYS as string[]).includes(v)

/** What a row holds below it: its matters' marks, how many there are, the newest event, the nearest next contact, its site pages, and
 *  (917-4) its distance from the person in metres. */
export type RowStats = {
  overdue: number
  active: number
  done: number
  records: number
  last: number | null
  soon: number | null
  pages?: number
  distance?: number | null
}

/** Actual: asked and unanswered first, then in progress by the nearest contact, then only finished, then nothing. */
const tier = (s: RowStats | undefined) => (!s ? 4 : s.overdue > 0 ? 0 : s.active > 0 ? 1 : s.done > 0 || s.records > 0 ? 2 : 3)
const asc = (a: number | null | undefined, b: number | null | undefined) => (a ?? Infinity) - (b ?? Infinity)
const desc = (a: number | null | undefined, b: number | null | undefined) => (b ?? -Infinity) - (a ?? -Infinity)

/** The keys in the chosen order; a row with no stats keeps its place among its equals (the given order breaks every tie). */
export function orderKeys(keys: string[], stats: Record<string, RowStats> | null | undefined, sort: SortKey): string[] {
  if (!stats) return keys
  const at = new Map(keys.map((k, i) => [k, i]))
  const s = (k: string) => stats[k]
  const actual = (a: string, b: string) => tier(s(a)) - tier(s(b)) || asc(s(a)?.soon, s(b)?.soon) || desc(s(a)?.last, s(b)?.last)
  const by: Record<SortKey, (a: string, b: string) => number> = {
    actual,
    last: (a, b) => desc(s(a)?.last, s(b)?.last),
    popular: (a, b) => desc((s(a)?.records ?? 0) + (s(a)?.pages ?? 0), (s(b)?.records ?? 0) + (s(b)?.pages ?? 0)) || desc(s(a)?.last, s(b)?.last),
    near: (a, b) => asc(s(a)?.distance, s(b)?.distance) || actual(a, b),
  }
  return [...keys].sort((a, b) => by[sort](a, b) || (at.get(a) ?? 0) - (at.get(b) ?? 0))
}
