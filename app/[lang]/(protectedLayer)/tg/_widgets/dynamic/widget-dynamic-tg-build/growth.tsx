// @local — how the product grows by versions, in the quiz of this element's Mini App (core step 871; Roma 2026-11-29: «сначала …
// минимальное … пока … не дойдём до окончательного плана»). Intent: the person between other things wants to know which version is being
// built and what it must show them. Focal: the line «Version 2 is being built» with what it must prove. The band is the same one as on the
// core's page — a bar as wide as the branches its version adds, as tall as the branches alive in it — and is only looked at here: the
// rows under it open the versions.

import { Small } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { TgGroup, TgNote, TgRows } from "../../../_components/tg-list"
import { TILE } from "../../../_components/tg-tone"
import { type Growth as GrowthData, type GrowthState, type GrowthVersion, versionHref } from "../../../_libs/quiz"
import { fill } from "../../../_libs/words"
import type { QuizUi } from "./ui.i18n"

const TONE: Record<GrowthState, string> = { done: TILE.green, testing: TILE.orange, current: TILE.blue, later: `${TILE.gray} opacity-40` }
const BAR = { low: 6, grow: 22 }
export const RESULT: Record<string, string> = { confirmed: "✓", refuted: "✕", none: "○" }

/** «+31 ↑1 −2», the parts that are there. */
export const change = (v: Pick<GrowthVersion, "added" | "grown" | "dropped">) =>
  [v.added ? `+${v.added}` : "", v.grown ? `↑${v.grown}` : "", v.dropped ? `−${v.dropped}` : ""].filter(Boolean).join(" ")

export function Growth({ growth, lang, ui }: { growth: GrowthData; lang: string; ui: QuizUi }) {
  const { versions, now, planned, total } = growth
  if (!planned || !now) {
    return (
      <TgGroup title={ui.growthTitle}>
        {versions.length ? <TgRows rows={versions.map((v) => ({ title: `${v.n} · ${v.name ?? ""}`, hint: ui.states[v.state], href: versionHref(lang, v.n) }))} /> : null}
        {planned ? null : <TgNote>{ui.growthNone}</TgNote>}
      </TgGroup>
    )
  }
  const proofs = now.proofs ?? []
  return (
    <div className="flex flex-col gap-6" data-block="tg-quiz-growth">
      <section className="flex flex-col gap-4 rounded-xl bg-[var(--tg-card)] px-4 py-4" data-block="tg-quiz-growth-now">
        <div className="flex flex-col gap-1" data-block="tg-quiz-growth-head">
          <span className="font-sans font-semibold text-[length:var(--fs-h3)] leading-tight text-balance">{fill(ui.now[now.state], { n: now.n })}</span>
          <Small data-block="tg-quiz-growth-count" className="tabular-nums">{now.name} · {fill(ui.branches, { alive: now.alive, total })}</Small>
        </div>
        <div aria-label={ui.growthTitle} className="flex items-end gap-1" data-block="tg-quiz-band" role="img">
          {versions.map((v) => (
            <span
              className={cn("min-w-3 rounded-sm", TONE[v.state])}
              data-version={v.n}
              key={v.n}
              style={{ flexGrow: Math.max(1, v.added + v.grown), flexBasis: 0, height: BAR.low + Math.round(BAR.grow * (total ? v.alive / total : 0)) }}
            />
          ))}
        </div>
        {proofs.length ? (
          <div className="flex flex-col gap-1" data-block="tg-quiz-growth-proofs">
            <Small data-block="tg-quiz-growth-proves" className="font-medium">{ui.proves}</Small>
            {proofs.map((p) => <Small data-block="tg-quiz-growth-proof" key={p.id}>{RESULT[p.result ?? "none"] ?? RESULT.none} {p.text}</Small>)}
          </div>
        ) : null}
      </section>
      <TgGroup aside={String(versions.length)} title={ui.growthTitle}>
        <TgRows rows={versions.map((v) => ({ title: `${v.n} · ${v.name ?? ""}`, hint: ui.states[v.state], aside: change(v) || null, href: versionHref(lang, v.n) }))} />
      </TgGroup>
    </div>
  )
}
