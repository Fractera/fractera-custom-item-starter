// The timeline's material, its words' shape and its pure rules (node step 912-3). Roma, Telegram 3570: «в виде карточек разнесённых по
// времени … в вертикальную колонку где верхняя часть это последнее событие»; 3624: «кнопка которая открывает их вниз … задача,
// получено, итог … индикатор статуса … завершены … в процессе … только запланированы».

export type StepStatus = "planned" | "active" | "done"

/** One step of a chat (a thread): what happened or will, its status and, folded inside, the task · what came back · the result. */
export type TimelineStep = {
  id: string
  /** said · found · decided · sent · reply · reminder · done · cancelled — any other is shown as written */
  kind: string
  status: StepStatus
  /** When it was written (unix seconds). */
  at: number
  /** When it happened, when that differs from `at` (unix seconds). */
  happened?: number | null
  text: string
  task: string | null
  got: string | null
  result: string | null
  /** The step it branches from; null — a step of the chat itself. */
  parent: string | null
  /** A planned step's next calendar time (unix seconds) — the clock's, never a date of its own. */
  soon: number | null
  /** 916: the step's photos and videos — their ids; where they are read from is the caller's (`mediaSrc`) */
  media?: { id: string; type: string }[]
  /** 917: where the step happened — a name the person said and/or a point; what a press on it offers is the caller's (`placeAction`) */
  place?: { name: string | null; lat: number | null; lon: number | null } | null
  /** 1.5.0 (node step 1015, the drawing 1b): the step is a letter - an envelope stands for the dot of the status */
  sign?: "letter" | null
  /** 1.5.0: one quiet line in the place of the status chip - why the step is here («Ответ на письмо от 10:12») */
  why?: string | null
}

export type { Plural, StepKinds, ThreadTimelineUi } from "./thread-timeline.i18n"
import type { Plural, StepKinds, ThreadTimelineUi } from "./thread-timeline.i18n"

/** The form of a word for a number in the person's language: «1 ветка», «3 ветки», «5 веток». */
export function pluralOf(forms: Plural, n: number, lang: string): string {
  let rule: string
  try { rule = new Intl.PluralRules(lang).select(n) } catch { rule = n === 1 ? "one" : "other" }
  return (forms[rule as keyof Plural] ?? forms.other).replace("{n}", String(n))
}

/** The steps of the chat itself (newest first) and, under each step, its branch (newest first). A step whose parent is unknown or
 *  itself is a step of the chat — never lost. */
export function branchesOf(steps: TimelineStep[]): { roots: TimelineStep[]; kids: Map<string, TimelineStep[]> } {
  const ids = new Set(steps.map((s) => s.id))
  const newest = (a: TimelineStep, b: TimelineStep) => (b.happened ?? b.at) - (a.happened ?? a.at) || (a.id < b.id ? 1 : -1)
  const kids = new Map<string, TimelineStep[]>()
  const roots: TimelineStep[] = []
  for (const s of steps) {
    if (s.parent && s.parent !== s.id && ids.has(s.parent)) kids.set(s.parent, [...(kids.get(s.parent) ?? []), s])
    else roots.push(s)
  }
  for (const list of kids.values()) list.sort(newest)
  return { roots: roots.sort(newest), kids }
}

/** How many levels go below a step: 0 — none, 1 — its branch only, 2 and more — a branch deeper than one level (the diagram). A loop
 *  in the data stops the count where it closes. */
export function depthBelow(id: string, kids: Map<string, TimelineStep[]>, seen: Set<string> = new Set()): number {
  if (seen.has(id)) return 0
  seen.add(id)
  const below = kids.get(id) ?? []
  return below.length ? 1 + Math.max(...below.map((k) => depthBelow(k.id, kids, seen))) : 0
}

/** Every step below this one, at any depth (the diagram's material), each once. */
export function subtreeOf(id: string, kids: Map<string, TimelineStep[]>): TimelineStep[] {
  const out: TimelineStep[] = []
  const seen = new Set<string>([id])
  const walk = (at: string) => {
    for (const k of kids.get(at) ?? []) {
      if (seen.has(k.id)) continue
      seen.add(k.id)
      out.push(k)
      walk(k.id)
    }
  }
  walk(id)
  return out
}

const firstClause = (s: string, max = 64) => {
  const one = s.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s/)[0] ?? ""
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one
}

/** 1.3.0: the story label above a step's card (the mock Roma approved, Telegram 4004): the matter's oldest step is «how it started»,
 *  every other its kind's label; an unknown kind is shown as written. */
export function labelOf(s: TimelineStep, ui: ThreadTimelineUi, start: boolean): string {
  if (start) return ui.labels.start
  return ui.labels[s.kind as keyof StepKinds] ?? s.kind
}

/** 1.3.0: the points of a step's result — one per line, or split at «;» when it is one line; one point stays a paragraph (`[]` — none). */
export function pointsOf(text: string | null | undefined): string[] {
  const t = String(text ?? "").trim()
  if (!t) return []
  const lines = t.split(/\n+/).map((l) => l.replace(/^\s*(?:[-•*·]|\d+[.)])\s+/, "").trim()).filter(Boolean)
  if (lines.length > 1) return lines
  return t.split(/\s*;\s+/).map((l) => l.trim()).filter(Boolean)
}

/** The short line beside the status: a planned step on the clock — the clock brings it (proactivity, Roma 3624), with no time yet —
 *  that it has none; a step in progress — what came back so far; a done one — its result; otherwise the kind of the step. */
export function shortLine(s: TimelineStep, ui: ThreadTimelineUi): string {
  if (s.status === "planned") return s.soon ? ui.cronSoon : ui.noTime
  if (s.status === "active" && s.got?.trim()) return firstClause(s.got)
  if (s.status === "done" && s.result?.trim()) return firstClause(s.result)
  return ui.kinds[s.kind as keyof StepKinds] ?? s.kind
}
