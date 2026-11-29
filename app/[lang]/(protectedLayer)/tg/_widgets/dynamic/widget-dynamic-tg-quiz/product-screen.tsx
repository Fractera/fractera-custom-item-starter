// @local — one version of the product in the quiz of this element's Mini App (core step 871): `/tg/quiz/p2` — what works in it, what it
// must prove and what its test showed, its own tree (the new and the grown branches marked), what it goes without; and how one branch
// grows, what it cannot work without and who needs it (the screen of a branch). The trees are computed by `scripts/quiz-plan.mjs`, the
// same module `npm run quiz:tree` and the core's page use.

import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRows } from "../../../_components/tg-list"
import { type Growth, type GrowthVersion, nodeHref, type Quiz, type QuizNode } from "../../../_libs/quiz"
import { fill } from "../../../_libs/words"
import { byKey, entries, isPlanned, type VersionNode, versionTree, without } from "@/scripts/quiz-plan.mjs"
import { change, RESULT } from "./growth"
import { WaysOut } from "./parts"
import { Card } from "./screens"
import type { QuizUi } from "./ui.i18n"

const CHANGE: Record<string, string> = { new: "+ ", grown: "↑ ", same: "" }
const flat = (nodes: VersionNode[]): VersionNode[] => nodes.flatMap((x) => [x, ...flat(x.children)])
const path = (forms: { v: number }[]) => forms.map((f) => `v${f.v}`).join("→")

export function ProductScreen({ quiz, growth, version, ui, lang }: { quiz: Quiz; growth: Growth; version: GrowthVersion; ui: QuizUi; lang: string }) {
  const { n } = version
  const title = fill(ui.productTitle, { n })
  const proofs = version.proofs ?? []
  const nodes = growth.planned ? flat(versionTree(quiz, n)) : []
  const lacks = growth.planned ? without(quiz, n) : []
  const leaves = entries(quiz).filter((e) => e.node.gone === n)
  const tried = version.state === "current" || version.state === "testing"
  const state = version.state === "done" && version.done?.date ? `${ui.states.done} · ${version.done.date}` : ui.states[version.state]
  return (
    <div className="flex flex-col gap-5 pb-10" data-app-column="" data-block="tg-quiz-product">
      <TgHead back={{ href: `/${lang}/tg/quiz`, label: ui.title }} line={`${title} · ${state}`} title={version.name || title} />
      <div className="flex flex-col gap-6 px-3" data-block="tg-quiz-product-body">
        {version.works ? <Card data-block="m4kzq" label={ui.works} text={version.works} /> : null}
        {version.ready ? <Card data-block="r7tdp" label={ui.ready} text={version.ready} /> : null}
        {proofs.length || growth.planned ? (
          <TgGroup title={ui.proves}>
            {proofs.length
              ? <TgRows rows={proofs.map((p) => ({ title: `${RESULT[p.result ?? "none"] ?? RESULT.none} ${p.text}`, hint: [p.said, p.effect ? `${ui.effect}: ${p.effect}` : null].filter(Boolean).join(" → ") || null }))} />
              : <TgNote>{ui.noProofs}</TgNote>}
          </TgGroup>
        ) : null}
        {nodes.length ? (
          <TgGroup aside={fill(ui.branches, { alive: version.alive, total: growth.total })} foot={<TgNote>{change(version)} · {ui.treeSigns}</TgNote>} title={ui.productTree}>
            <TgRows rows={nodes.map((x) => ({
              title: `${"· ".repeat(x.n.split(".").length - 1)}${CHANGE[x.change]}${x.n} ${x.title}`,
              hint: x.change === "same" ? null : x.before ? `${x.text} (${ui.was}: ${x.before})` : x.text || null,
              href: nodeHref(lang, x.n),
            }))} />
          </TgGroup>
        ) : null}
        {leaves.length ? <TgNote>{ui.leaves}: {leaves.map((e) => `${e.node.n} ${e.node.title}`).join(" · ")}</TgNote> : null}
        {lacks.length ? <TgNote>{ui.lacks}: {lacks.map((x) => `${x.n} ${x.title}${x.from === null ? "" : ` (v${x.from})`}`).join(" · ")}</TgNote> : null}
        <WaysOut ask={fill(tried && proofs.length ? ui.testAsk : ui.productAsk, { n })} href={`/${lang}/tg/quiz/p${n}`} lang={lang} path={[ui.title, title]} ui={ui} />
      </div>
    </div>
  )
}

/** A branch's way through the versions — «v1→v3», «v2, gone from v4» — or nothing while the tree is not cut. */
export function branchWay(quiz: Quiz, node: QuizNode, ui: QuizUi): string {
  if (!isPlanned(quiz)) return ""
  const e = entries(quiz).find((x) => x.node === node)
  return e ? [path(e.forms) || ui.noVersion, e.gone === null ? "" : fill(ui.gone, { v: e.gone })].filter(Boolean).join(", ") : ""
}

/** How a branch grows and what it is tied to; nothing while it has neither. */
export function BranchGrowth({ quiz, node, ui, lang }: { quiz: Quiz; node: QuizNode; ui: QuizUi; lang: string }) {
  const all = entries(quiz)
  const e = all.find((x) => x.node === node)
  if (!e) return null
  const map = byKey(all)
  const needed = [...new Set([...(node.needs ?? []), ...e.forms.flatMap((f) => f.needs)])].flatMap((k) => map.get(k) ?? [])
  const users = node.key ? all.filter((x) => (x.node.needs ?? []).includes(node.key ?? "") || x.forms.some((f) => f.needs.includes(node.key ?? ""))) : []
  const rows = (list: typeof all) => list.map((x) => ({ title: `${x.node.n} ${x.node.title}`, aside: path(x.forms) || null, href: nodeHref(lang, x.node.n ?? "") }))
  return (
    <>
      {e.forms.length > 1 ? <TgGroup title={ui.grows}><TgRows rows={e.forms.map((f) => ({ title: `v${f.v}`, hint: f.a || null }))} /></TgGroup> : null}
      {needed.length ? <TgGroup title={ui.needs}><TgRows rows={rows(needed)} /></TgGroup> : null}
      {users.length ? <TgGroup title={ui.neededBy}><TgRows rows={rows(users)} /></TgGroup> : null}
    </>
  )
}
