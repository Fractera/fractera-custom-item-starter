// @local — the tab «Квиз» of «Строительство» (core step 852-7 made it a screen; 910-7 — Roma, Telegram 3488, card 5ca52c05 — a tab of
// «Строительство»): the analytics panel (branches, depth, questions, answers, open, % complete, each level's breadth), the depth and
// automation dials, the open questions to read, the tree's level 1, the revisions, and the browser. 871: once the tree is cut, the version
// being built and what it must prove come first. The chat is the button above it on /tg/quiz (931; it carries the first open question). Drawn on
// the server from `development-docs/product/quiz.json` at render; the dials are the one island.

import { Small } from "@/components/ui/typography"
import { TgGroup, TgNote, TgRows } from "../../../_components/tg-list"
import { type Quiz, type QuizNode, quizGrowth, quizStats, quizVersions } from "../../../_libs/quiz"
import { fill, plural } from "../../../_libs/words"
import { QuizDials } from "./dials.client"
import { Growth } from "./growth"
import { OpenInBrowser } from "./open-browser.client"
import { Analytics, nodeRow } from "./parts"
import type { QuizUi } from "./ui.i18n"

/** Open questions shown before the line «ещё N». */
const SHOWN = 8

export function QuizTab({ lang, quiz, open, ui, href }: { lang: string; quiz: Quiz | null; open: QuizNode[]; ui: QuizUi; href: string }) {
  const browser = <OpenInBrowser hint={ui.openSiteHint} href={href} label={ui.openSite} />
  if (!quiz) {
    return (
      <div className="flex flex-col gap-5" data-block="tg-quiz-empty">
        <TgNote>{ui.empty} {ui.emptyHint}</TgNote>
        {browser}
      </div>
    )
  }
  const stats = quizStats(quiz)
  // 852-7 (✗ fc4vk 2026-11-25: a draft of the older form — vision and stages, no tree — read «every question has an answer» over an empty
  // tree): a quiz with no level-1 branch yet says so, keeps the dials (depth and F are asked before the first question) and hides the zeros.
  const started = stats.questions > 0
  const versions = quizVersions()
  const growth = quizGrowth(quiz)
  const versionsBlock = started || growth.versions.length ? <Growth growth={growth} lang={lang} ui={ui} /> : null
  const line = quiz.version ? fill(ui.version, { n: quiz.version.n, date: quiz.version.date ?? "" }) : ui.draft
  return (
    <div className="flex flex-col gap-6" data-block="tg-quiz">
      <Small data-block="tg-quiz-line" className="px-4 text-muted-foreground">{quiz.title ? `${quiz.title} · ${line}` : line}</Small>
      {growth.planned ? versionsBlock : null}
      {started ? <Analytics stats={stats} ui={ui} /> : <TgNote>{ui.treeNone}</TgNote>}
      {growth.planned ? null : versionsBlock}
      <QuizDials depth={stats.depth} freedom={stats.freedom} lang={lang} ui={ui.dials} />
      {started ? (<>
      <TgGroup
        aside={open.length ? String(open.length) : null}
        foot={open.length > SHOWN ? (
          <span className="flex h-10 items-center justify-center text-[length:var(--fs-small)] text-muted-foreground">
            {plural(ui.more, open.length - SHOWN, lang)}
          </span>
        ) : null}
        title={ui.openTitle}
      >
        {open.length ? <TgRows rows={open.slice(0, SHOWN).map((n) => nodeRow(n, lang))} /> : <TgNote>{ui.openNone}</TgNote>}
      </TgGroup>
      <TgGroup aside={String(stats.branches)} title={ui.treeTitle}>
        <TgRows rows={(quiz.tree ?? []).map((n) => nodeRow(n, lang))} />
      </TgGroup>
      </>) : null}
      <TgGroup title={ui.versionsTitle}>
        {versions.length
          ? <TgRows rows={versions.map((v) => ({ title: fill(ui.revision, { n: v.n }), hint: v.date, href: `/${lang}/tg/quiz/v${v.n}`, aside: quiz.version?.n === v.n ? "●" : null }))} />
          : <TgNote>{ui.versionsNone}</TgNote>}
      </TgGroup>
      {browser}
    </div>
  )
}
