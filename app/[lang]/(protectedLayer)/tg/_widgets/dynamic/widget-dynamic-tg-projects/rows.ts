// The row of one direction (group) in the Mini App's projects lists (node step 821): its icon, title and the line «what lives here»;
// in a sorted list the line gives way to its numbers (pages on the site · tasks in Cron). 916: on the right its status marks (Roma,
// Telegram 4007) in place of the count of pages, filled by the screen's one answer (`TgPlaceData`).
import { createElement } from "react"
import type { TgRowProps } from "../../../_components/tg-list"
import type { ProjectGroup } from "../../../_libs/projects"
import { plural } from "../../../_libs/words"
import { TgRowMarks } from "./marks.client"
import type { ProjectsUi } from "./ui.i18n"

export function groupRow(g: ProjectGroup, ui: ProjectsUi, lang: string, numbers = false): TgRowProps {
  const facts = [g.pages ? plural(ui.pages, g.pages, lang) : null, g.active ? plural(ui.tasks, g.active, lang) : null].filter(Boolean).join(" · ")
  return { icon: g.icon, title: g.title, hint: numbers ? facts : g.line, href: g.href, marks: createElement(TgRowMarks, { k: g.slug, ui: ui.tree.marks }) }
}
