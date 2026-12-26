// The keys of the strip of themes (core step 1017): everything first, then a section each.
import { themeLabel } from "@/lib/projects/theme-label.mjs"
import { projects } from "../../../_libs/projects"
import type { Theme } from "./themes.client"
import type { ProjectsUi } from "./ui.i18n"

export const themesOf = (lang: string, ui: ProjectsUi): Theme[] => [{ href: `/${lang}/tg/projects`, title: ui.title, label: ui.everything }, ...projects(lang).map((s) => ({ href: s.href, title: s.title, label: themeLabel(s.title) }))]
