// @local — the widget «Projects» of this element's Telegram Mini App (node step 821; the owner, Telegram 412, 416–417, 424): four
// sections, 46 directions, all visible from the first day. 917 (Roma, Telegram 4032, the mock approved in 4043): the home lists the
// directions that hold something, in one of the four orders of every screen (🔥 Актуальные by default · 🕘 Последние · 📈 Популярные ·
// 📍 Рядом); «Все» is gone — the whole catalog is reached by «Все направления», a link per section. Drawn here on the server; the order
// and the numbers come from the screen's one island (`TgPlaceData`). core step 993-11-4: what waits for the person's decision stands first.

import Link from "@/components/tg/tg-link.client"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow } from "@/components/ui/typography"
import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list"
import { earlyStart } from "@/lib/early-door.mjs"
import { projects } from "../../../_libs/projects"
import { plural } from "../../../_libs/words"
import { TgPlaceData } from "./marks.client"
import { TgPlaceNumbers } from "./numbers.client"
import { groupRow } from "./rows"
import { TgOrderedRows, TgPlaceSortTabs } from "./sorts.client"
import { projectsUi } from "./ui.i18n"
import { TgWaiting } from "./waiting.client"

export function Widget({ lang }: { lang: string }) {
  const ui = projectsUi(lang)
  const sections = projects(lang)
  const groups = sections.flatMap((s) => s.groups)
  return (
    <div className="flex flex-col gap-4 pb-10" data-block="tg-projects" data-app-column="">
      <script dangerouslySetInnerHTML={{ __html: earlyStart([{ url: `/${lang}/tg/api/level?at=projects` }, { url: `/${lang}/tg/api/choice?open=1` }]) }} />
      <TgHead line={plural(ui.line, groups.length, lang)} title={ui.title} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-projects-lists">
        <TgWaiting lang={lang} ui={ui.waiting} yesterday={ui.tree.yesterday} />
        <TgPlaceData at="projects" lang={lang}>
          <TgPlaceNumbers lang={lang} ui={ui.tree.numbers} />
          <TgPlaceSortTabs dialogUi={appDialogUi(lang)} ui={ui.tree} />
          <TgGroup>
            <TgOrderedRows
              empty={<TgNote>{ui.homeEmpty}</TgNote>}
              media
              only
              rows={groups.map((g) => ({ key: g.slug, pages: g.pages, node: <TgRow {...groupRow(g, ui, lang)} divided={false} /> }))}
            />
          </TgGroup>
        </TgPlaceData>
        <nav aria-label={ui.allDirections} className="flex flex-col gap-2" data-block="tg-projects-all">
          <Eyebrow data-block="tg-projects-all-title" className="px-1 text-muted-foreground tracking-wider">{ui.allDirections}</Eyebrow>
          <div className="flex flex-wrap gap-2" data-block="tg-projects-all-sections">
            {sections.map((s) => (
              <Link className={buttonVariants({ variant: "secondary", size: "sm", className: "rounded-full bg-[var(--tg-card)]" })} href={s.href} key={s.slug}>{s.title}</Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
