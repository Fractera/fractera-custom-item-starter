// @local — the widget «Projects» of this element's Telegram Mini App (node step 821; the owner, Telegram 412, 416–417, 424): four
// sections, 46 directions, all visible from the first day. 917 (Roma, Telegram 4032, the mock approved in 4043): the home lists the
// directions that hold something, in one of the four orders of every screen (🔥 Актуальные by default · 🕘 Последние · 📈 Популярные ·
// 📍 Рядом); the whole catalog is reached by the strip of themes under the head (1017, Roma 4823), a key per section. Drawn here on the server; the order
// and the numbers come from the screen's one island (`TgPlaceData`). core step 993-11-4: what waits for the person's decision stands first.

import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list"
import { earlyStart } from "@/lib/early-door.mjs"
import { projects } from "../../../_libs/projects"
import { plural } from "../../../_libs/words"
import { TgPlaceData } from "./marks.client"
import { TgPlaceNumbers } from "./numbers.client"
import { groupRow } from "./rows"
import { TgOrderedRows, TgPlaceSortTabs } from "./sorts.client"
import { TgThemes } from "./themes.client"
import { themesOf } from "./themes"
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
      <TgThemes active={`/${lang}/tg/projects`} label={ui.allDirections} themes={themesOf(lang, ui)} />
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
      </div>
    </div>
  )
}
