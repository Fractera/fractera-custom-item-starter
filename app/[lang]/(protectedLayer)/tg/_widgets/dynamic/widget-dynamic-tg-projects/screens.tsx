// @local — the catalog's own screens of the Mini App's projects (node step 821): a section, a direction (group), its item and (912-2) every
// node of the tree below the item, drawn at addresses that have no folder (`childRoute({ virtual })` in lib/branch-page.tsx). 826: a
// direction's screen ends its card with «＋ Добавить» and the page with «Справка» (the owner, Telegram 503, 505, 506). 912-2 (Roma, Telegram
// 3614): below an item a tree of any depth — the item and every folder are ONE level screen, a file has «Перейти в чат» and
// «Артефакты»; the three numbers (records · with tasks · today) on top of every screen, loaded by its island («вместо цифр вращаются
// индикаторы загрузки»). 917 (Roma 4032): the four orders on every screen, «Актуальные» first.

import Link from "@/components/tg/tg-link.client"
import { notFound } from "next/navigation"
import { threadTimelineUi } from "@/_tools/thread-timeline/types/thread-timeline.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Eyebrow, Small } from "@/components/ui/typography"
import type { VirtualScreen } from "@/lib/branch-page"
import { TgAddItem } from "../../../_components/tg-add-item.client"
import { TgHelp } from "../../../_components/tg-help.client"
import { TgHead } from "../../../_components/tg-head.client"
import { TgGroup, TgRow } from "@/components/tg/tg-list"
import { type ProjectGroup, type ProjectItem, type ProjectSection, projectPlace } from "../../../_libs/projects"
import { elementName } from "../../../_libs/element-name"
import { artifactFor, nodeHead } from "../../../_libs/threads"
import { TgArtifactBadge, TgArtifactMode } from "./artifact-mode.client"
// 995-2 (Roma 3467): the matter and the artifact load lazily — their code comes with their screen only (lazy.client.tsx says why)
import { tgClaudeStopUi } from "../../../_components/tg-claude-stop.i18n"
import { tgWaitUi } from "../../../_components/tg-wait.i18n"
import { TgArtifactLazy as TgArtifact, TgFileLazy as TgFile } from "./lazy.client"
import { TgLevel } from "./level.client"
import { TgPlaceData, TgRowMarks } from "./marks.client"
import { TgPlaceNumbers } from "./numbers.client"
import { TgOrderedRows, TgPlaceSortTabs } from "./sorts.client"
import { fill, plural } from "../../../_libs/words"
import { groupRow } from "./rows"
import { TgThemes } from "./themes.client"
import { themesOf } from "./themes"
import { type ProjectsUi, projectsUi } from "./ui.i18n"

/** The screen of a catalog address, or null — then the address is not the branch's (404). */
export function projectScreen(slug: string, lang: string): VirtualScreen | null {
  const place = projectPlace(slug, lang)
  if (!place) return null
  const ui = projectsUi(lang)
  if (place.kind === "section") return { title: place.section.title, draw: () => <SectionScreen lang={lang} section={place.section} ui={ui} /> }
  if (place.kind === "group") return { title: place.group.title, draw: () => <GroupScreen group={place.group} lang={lang} section={place.section} ui={ui} /> }
  if (place.kind === "item") return { title: place.item.title, draw: () => <ItemScreen group={place.group} item={place.item} lang={lang} section={place.section} ui={ui} /> }
  if (place.kind === "artifact") return { title: place.item.title, draw: () => <ArtifactScreen artifact={place.artifact} group={place.group} id={place.id} item={place.item} lang={lang} ui={ui} /> }
  return { title: place.item.title, draw: () => <NodeScreen group={place.group} id={place.id} item={place.item} lang={lang} section={place.section} ui={ui} /> }
}

function SectionScreen({ section, ui, lang }: { section: ProjectSection; ui: ProjectsUi; lang: string }) {
  const started = section.groups.filter((g) => g.pages + g.active > 0).length
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-section-screen" data-app-column="">
      <TgHead back={{ href: `/${lang}/tg/projects`, label: ui.title }} line={`${plural(ui.directions, section.groups.length, lang)} · ${fill(ui.started, { n: started, of: section.groups.length })}`} title={section.title} />
      <TgThemes active={section.href} label={ui.allDirections} themes={themesOf(lang, ui)} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-section-list">
        <TgPlaceData at={section.slug} lang={lang}>
          <TgPlaceNumbers lang={lang} ui={ui.tree.numbers} />
          <TgPlaceSortTabs dialogUi={appDialogUi(lang)} ui={ui.tree} />
          <TgGroup>
            <TgOrderedRows media rows={section.groups.map((g) => ({ key: g.slug, pages: g.pages, node: <TgRow {...groupRow(g, ui, lang)} divided={false} /> }))} />
          </TgGroup>
        </TgPlaceData>
      </div>
    </div>
  )
}

function GroupScreen({ section, group, ui, lang }: { section: ProjectSection; group: ProjectGroup; ui: ProjectsUi; lang: string }) {
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-group-screen" data-app-column="">
      <TgHead back={{ href: section.href, label: section.title }} line={group.line} title={group.title} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-group-body">
        <TgPlaceData at={group.slug} lang={lang}>
          <TgPlaceNumbers lang={lang} ui={ui.tree.numbers} />
          <TgPlaceSortTabs dialogUi={appDialogUi(lang)} ui={ui.tree} />
          <TgGroup>
            <TgOrderedRows rows={group.items.map((it) => ({ key: it.slug, pages: it.pages, node: <TgRow divided={false} hint={it.line} href={it.href} marks={<TgRowMarks k={it.slug} ui={ui.tree} />} title={it.title} /> }))} />
            <TgAddItem dialogUi={appDialogUi(lang)} divided={group.items.length > 0} group={group.slug} groupTitle={group.title} lang={lang} ui={ui.add} />
          </TgGroup>
        </TgPlaceData>
        <TgHelp dialogUi={appDialogUi(lang)} label={ui.help.button} title={fill(ui.help.title, { group: group.title })}>
          <GroupHelp group={group} ui={ui} />
        </TgHelp>
      </div>
    </div>
  )
}

/** 826: the window of «Справка» — what lives here, what goes to a neighbour (each a link to it), how the screen works. */
function GroupHelp({ group, ui }: { group: ProjectGroup; ui: ProjectsUi }) {
  return (
    <div className="flex flex-col gap-5" data-block="tg-help-body">
      {group.line ? <Small data-block="dg03b" className="text-foreground">{group.line}</Small> : null}
      {group.neighbours.length ? (
        <div className="flex flex-col gap-2" data-block="tg-help-not-here">
          <Eyebrow data-block="lsg7b" className="text-muted-foreground tracking-wider">{ui.help.notHere}</Eyebrow>
          <ul className="flex flex-col gap-2" data-block="tg-help-not-here-list">
            {group.neighbours.map((n) => (
              <li className="flex flex-wrap items-baseline gap-x-1.5 text-[length:var(--fs-small)] leading-snug" data-block="tg-help-neighbour" key={`${n.href}-${n.what}`}>
                <span>{n.what}</span>
                <span aria-hidden className="text-muted-foreground">→</span>
                <Link className="text-primary underline-offset-2 hover:underline" href={n.href}>{n.title ?? ui.help.cron}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-col gap-2" data-block="tg-help-how">
        <Eyebrow data-block="w94it" className="text-muted-foreground tracking-wider">{ui.help.how}</Eyebrow>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[length:var(--fs-small)] leading-snug text-muted-foreground" data-block="tg-help-points">
          {ui.help.points.map((p) => <li data-block="tg-help-point" key={p}>{p}</li>)}
        </ul>
      </div>
    </div>
  )
}

/** 912-2: the item — the first level of its tree: the three numbers, the sorts, folders and chats, «＋ Добавить». */
function ItemScreen({ section, group, item, ui, lang }: { section: ProjectSection; group: ProjectGroup; item: ProjectItem; ui: ProjectsUi; lang: string }) {
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-item-screen" data-app-column="">
      <TgHead back={{ href: group.href, label: group.title }} line={item.line ?? `${section.title} › ${group.title}`} title={item.title} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-item-body">
        <TgLevel at={`${group.slug}/${item.slug}`} base={item.href} dialogUi={appDialogUi(lang)} lang={lang} place={item.title} ui={ui.tree} />
      </div>
    </div>
  )
}

/** 912-2: a folder (the same level screen, one step deeper) or a file (its numbers, «Перейти в чат», «Артефакты», its steps). The head
 *  is read here — the node's name and the folders above it; everything else its island asks of the tree's door. */
async function NodeScreen({ section, group, item, id, ui, lang }: { section: ProjectSection; group: ProjectGroup; item: ProjectItem; id: string; ui: ProjectsUi; lang: string }) {
  const project = `${group.slug}/${item.slug}`
  let head: Awaited<ReturnType<typeof nodeHead>> | undefined
  try { head = await nodeHead(project, id) } catch (err) { console.error("[tg] the node", id, "is not read:", err) }
  if (head === null) notFound()
  const above = head ? head.path.slice(0, -1) : []
  const parent = above.at(-1)
  const back = parent ? { href: `${item.href}/${parent.id}`, label: parent.title } : { href: item.href, label: item.title }
  const line = [item.title, ...above.map((p) => p.title)].join(" › ")
  const at = `${project}/${id}`
  const isFile = head?.kind === "file"
  // 1011-11 (Roma 4293): a matter is a screen of its own head — its talk, its artifact, its map
  if (isFile && head) {
    return <TgFile at={at} crumb={elementName(lang)} dialogUi={appDialogUi(lang)} href={`${item.href}/${id}`} key={id} lang={lang} path={[ui.title, section.title, group.title, item.title, ...head.path.map((p) => p.title)]} stands={{ wait: tgWaitUi(lang), stop: tgClaudeStopUi(lang) }} timeline={threadTimelineUi(lang)} title={head.title} toChat={ui.toChat} ui={ui.tree} where={`${line} · ${ui.tree.states[head.state as keyof typeof ui.tree.states] ?? head.state}`} />
  }
  return (
    <div className="flex flex-col gap-5 pb-10" data-block="tg-node-screen" data-app-column="">
      <TgHead back={back} line={line} title={head?.title ?? item.title} />
      <div className="flex flex-col gap-5 px-3" data-block="tg-node-body">
        <TgLevel at={at} base={item.href} dialogUi={appDialogUi(lang)} lang={lang} place={head?.title ?? item.title} ui={ui.tree} />
      </div>
    </div>
  )
}

/** 912-7: an artifact of a file — the file's result (Roma, Telegram 3569, 3614). 968-G1a-1 (Roma, Telegram 1288: «На странице артефакта нет
 *  никакого признака что этой страницы артефакта»): the word «Артефакт» is the big title, the matter's name a quiet line under it, the way
 *  back says «Вернуться в чат». The head is read here; the artifact and its panel — by the island from the tree's door. 972-6 (Roma, Telegram
 *  1509): a coloured badge on the title's line says what it is now — public green, private orange — and follows the panel's press. */
async function ArtifactScreen({ group, item, id, artifact, ui, lang }: { group: ProjectGroup; item: ProjectItem; id: string; artifact: string; ui: ProjectsUi; lang: string }) {
  const project = `${group.slug}/${item.slug}`
  let head: Awaited<ReturnType<typeof nodeHead>> | undefined
  let art: Awaited<ReturnType<typeof artifactFor>> | undefined
  try { [head, art] = await Promise.all([nodeHead(project, id), artifactFor(project, id, artifact)]) } catch (err) { console.error("[tg] the artifact", artifact, "is not read:", err) }
  if (head === null || head?.kind === "folder" || art === null) notFound()
  return (
    <TgArtifactMode initial={art?.isPublic ?? null}>
      <div className="flex flex-col gap-4 pb-10" data-block="tg-artifact-screen" data-app-column="">
        <TgHead back={{ href: `${item.href}/${id}`, label: ui.tree.artifact.back }} badge={<TgArtifactBadge ui={ui.tree.artifact} />} line={head?.title ?? item.title} title={ui.tree.artifact.title} />
        <div className="px-3" data-block="tg-artifact-body-wrap">
          <TgArtifact at={`${project}/${id}/${artifact}`} dialogUi={appDialogUi(lang)} lang={lang} ui={ui.tree} />
        </div>
      </div>
    </TgArtifactMode>
  )
}
