"use client"
// @local — a file (a chat) of the Mini App's Projects tree (node steps 912-2, 912-3; Roma, Telegram 3614: «Кнопки перейти в чат, открыть
// сайт должны быть видны только … когда мы провалились в файл. Перейти в чат сохраняется а открыть сайт будет называться артефакты»): its
// three numbers (its records, steps with a Cron task, today's), «Артефакты» and its timeline — the core's tool `thread-timeline` (3624,
// the mockup 4b approved in 3630: every step with its status, folding open into the task · what came back · the result; a branch deeper
// than one level as a diagram, 3570). «Перейти в чат» lives at the bottom of EVERY opened step (Roma 3650: «я открываю каждую вкладку
// хронологии увидеть внизу кнопку в чат … ты молодец что оставил только кнопку артефакта но кнопка в чат все же должна существовать у
// каждого шага»): it carries the chat and the step — the door writes their brief for the agent, the bot writes where the person was
// (912-3). 912-7 (Roma 3614: «Нажатие на артефакт покажет результат тех случаях которых он существует во всех остальных случаях будет
// показан просто диалог»): «Артефакты» with none keeps the dialog and says so; with one it opens that artifact's page; with several it
// unfolds their list, each opening its own page. The data comes from the tree's door after the screen. 916 (Roma, Telegram 3994): an
// open matter's next contact — its time from the calendar, its words the file's next step — stands on top of the timeline, by code.
// 917-8 (the card Roma approved, Telegram 4004, its look asked again in 4056): that card carries the mock's two buttons — «Другое время»
// and «Не напоминать» (next.client.tsx); the way to the chat stays at the bottom of every opened step (3650). 918: a matter whose next
// contact is a PLACE shows the timeline's third face — «когда будешь рядом» with the place and its circle (tool 1.4.0).
// 968-B1 (Roma 1151, the mock 1156): the matter's screen IS its chat — the talk kept in the element's chat store stands on top; the
// numbers, «Артефакты» and the timeline fold under «Шаги · N» until 968-G3 puts the steps into the chat itself. A matter with no kept
// talk shows this screen as before, never an empty chat.
// 968-B4 (Roma 1209, the mock round 3 approved 23:54; 1225 — Telegram's look): the fold goes — a strip «Шаги N | Артефакты N» sticks on
// top of the talk and opens each as a sheet from below (matter-strip); the screen under a talk wears the chat's wallpaper
// (`data-tg-wallpaper`, globals.css). Inside a branch — its talk alone, no strip.
// 968-B3: every matter opens as its talk with the field, an empty one too.
// core step 1011-11 (Roma, 2026-12-24, Telegram 4293: «каждое дело именно тут имеет переключатель: чат, артефакт, карта»): the strip and its sheets gave way to the three sides. «Артефакт» — the sheet of paper counted
// from the matter's events (matter-paper), under it the artifacts it holds and its records; «Карта» — its places (matter-map). The talk stays mounted behind them: what is being written in its field is not lost.

import { ChevronDown, FileText, ListChecks } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { ThreadTimeline } from "@/_tools/thread-timeline/client/thread-timeline.client"
import type { ThreadTimelineUi, TimelineStep } from "@/_tools/thread-timeline/types/thread-timeline"
import { whenOf } from "@/_tools/thread-timeline/types/when"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { useClock } from "@/lib/clock.client"
import { far } from "@/lib/projects/geo.mjs"
import { type TgSide, TgSides } from "../../../_components/tg-sides.client"
import { toTalkEnd } from "@/components/tg/tg-talk-end.client"
import { TgToChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import type { TreeArtifact, TreeFile, TreeStep } from "../../../_libs/threads"
import { useBranchHash } from "./matter-branches.client"
import { type MatterChatState, TgMatterChat } from "./matter-chat.client"
import { useMatterPaper } from "./matter-door.client"
import { MatterMapSide } from "./matter-map.client"
import { MatterPaperSide } from "./matter-paper.client"
import type { StandWords } from "./matter-stands.client"
import { useNextContact } from "./next.client"
import { TgMarkPlace, TgStepMap } from "./step-place.client"
import type { TreeUi } from "./ui.i18n"

type Data = { file: TreeFile; artifacts: TreeArtifact[]; steps: TreeStep[] }

/** What the address asked for: `?side=artifact|map` — a card's key; `?sheet=artifacts|steps` — the keys kept in Telegram before 1011-11. */
function sideAsked(): TgSide {
  const q = new URLSearchParams(window.location.search), side = q.get("side")
  return side === "map" || side === "artifact" ? side : ["artifacts", "steps"].includes(q.get("sheet") ?? "") ? "artifact" : "chat"
}

export function TgFile({ lang, at, path, title, crumb, where, href, ui, timeline, toChat, dialogUi, stands }: {
  lang: string; at: string; path: string[]; title: string; crumb: string; where: string; href: string; ui: TreeUi; timeline: ThreadTimelineUi; toChat: string; dialogUi: AppDialogUi; stands: StandWords
}) {
  useClock() // its hours are drawn again when the clock is changed
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const inside = useInsideTelegram()
  const thread = at.split("/").at(-1) ?? ""

  const load = useCallback(() => {
    let live = true
    setFailed(false)
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean } & Partial<Data>) => {
        if (!live) return
        if (j.ok && j.file && j.steps) setData({ file: j.file, artifacts: j.artifacts ?? [], steps: j.steps })
        else setFailed(true)
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [lang, at])
  useEffect(() => load(), [load])

  // 916: a step's photo or video through the Mini App's locked door (the same one as an artifact's pictures)
  const mediaSrc = useCallback((id: string) => `/${lang}/tg/api/artifact?media=${encodeURIComponent(id)}`, [lang])

  // 912-3: at the bottom of every opened step — the way to the chat about it (drawn only inside Telegram, where the chat is); 917: and
  // «Отметить место здесь» — the person's point becomes the step's place (Telegram's LocationManager, a browser's own outside it)
  const toStep = useCallback((s: TimelineStep) => (
    <div className="flex flex-col gap-2" data-block="tg-file-step-actions">
      <TgMarkPlace lang={lang} onDone={() => { load() }} step={s} ui={ui.map} />
      {inside ? <TgToChat compact hint="" label={toChat} lang={lang} section={{ path, href, thread, event: s.id }} /> : null}
    </div>
  ), [toChat, lang, path, href, thread, inside, ui.map, load])
  // 917 (Roma 4030): a step's place on the map — Google Maps, or Telegram's own place in the chat
  const placeAction = useCallback((s: TimelineStep) => <TgStepMap inside={inside} lang={lang} step={s} ui={ui.map} />, [inside, lang, ui.map])
  // 917-8: the next contact's «Другое время» and «Не напоминать»; a press that worked reloads the matter
  const reload = useCallback(() => { load() }, [load])
  const contact = useNextContact({ file: data?.file.id ?? null, lang, ui: ui.contact, dialogUi, onDone: reload })
  const [talk, setTalk] = useState<MatterChatState>("loading")
  // 968-D2: inside a branch the screen is that branch's talk alone — the matter's steps belong to the matter's own level
  const inBranch = useBranchHash() !== null

  const [side, setSide] = useState<TgSide>("chat")
  useEffect(() => { setSide(sideAsked()) }, [])
  const paper = useMatterPaper(lang, thread, side !== "chat" && !inBranch)
  const turn = useCallback((v: TgSide) => {
    setSide(v)
    if (v === "chat") requestAnimationFrame(toTalkEnd)
    else { window.scrollTo({ top: 0 }); load() } // what the talk has just agreed stands there
  }, [load])
  const chronology = failed ? <Alert data-block="tg-file-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : (
    <ThreadTimeline
      action={toStep}
      className="bg-[var(--tg-card)]"
      lang={lang}
      mediaSrc={mediaSrc}
      placeAction={placeAction}
      next={data?.file.nextPlace ? { at: null, text: data.file.nextStep, place: { name: data.file.nextPlace.name, radius: far(data.file.nextPlace.radius, lang) } }
        : data?.file.late ? { at: data.file.late, text: data.file.nextStep, late: true, again: data.file.soon } : data?.file.soon ? { at: data.file.soon, text: data.file.nextStep } : null}
      nextAction={contact.error ? <Alert data-block="tg-file-next-failed" variant="destructive"><AlertDescription>{contact.error}</AlertDescription></Alert> : undefined}
      nextActions={contact.actions}
      steps={data?.steps ?? null}
      ui={timeline}
    />
  )
  const shown = inBranch ? "chat" : side
  // 990-2, 993-11-4: the secretary's morning question lives in the talk; a finished matter is never asked again
  const closed = Boolean(data && ["done", "cancelled"].includes(data.file.state))
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="tg-file" data-tg-file={data ? "ready" : failed ? "failed" : "loading"} data-tg-side={shown} data-tg-talk={talk} data-tg-wallpaper={shown === "chat" ? "" : undefined}>
      <TgSides crumb={crumb} onChange={turn} tabs={!inBranch} title={title} value={shown} words={ui.chat.sides} />
      <div className={shown === "chat" ? "flex flex-1 flex-col px-3 pt-1" : "hidden"} data-block="tg-file-talk">
        {talk === "failed" ? <Alert data-block="tg-file-talk-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null}
        <TgMatterChat chat={thread} dialogUi={dialogUi} lang={lang} matter={title} onState={setTalk} review={{ closed, onDone: reload, ui: ui.review }} stands={stands} ui={ui.chat} />
      </div>
      {shown === "map" ? <div className="flex flex-1 flex-col px-3 pt-1" data-block="tg-file-map"><MatterMapSide lang={lang} paper={paper.paper} ui={ui.chat.sides} /></div> : null}
      {shown === "artifact" ? (
        <div className="flex flex-1 flex-col px-3 pt-1" data-block="tg-file-artifact">
          <MatterPaperSide data={paper} lang={lang} title={title} ui={ui.chat.sides} where={where}>
            <TgGroup title={ui.artifacts}>
              {data?.artifacts.length ? data.artifacts.map((a, i) => (
                <TgRowView divided={i > 0} href={`${href}/${a.id}`} key={a.id} media={<FileText aria-hidden className="size-[18px]" />} stamp={whenOf(a.updatedAt, lang, ui.yesterday)} title={a.title} />
              )) : <TgNote>{data ? ui.chat.sides.none : ui.chat.loading}</TgNote>}
            </TgGroup>
            <Collapsible className="flex flex-col gap-3" data-block="tg-file-steps">
              <CollapsibleTrigger asChild>
                <Button className="group h-12 w-full justify-start rounded-xl bg-[var(--tg-card)] px-4 text-[length:var(--fs-body)]" type="button" variant="ghost">
                  <ListChecks aria-hidden className="size-[18px] text-muted-foreground" />{ui.chat.sides.history}
                  <span className="ml-auto flex items-center gap-2 text-muted-foreground tabular-nums">{data?.steps.length ?? "…"}<ChevronDown aria-hidden className="size-4 transition-transform group-data-[state=open]:rotate-180" /></span>
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent data-block="tg-file-steps-list">{chronology}</CollapsibleContent>
            </Collapsible>
          </MatterPaperSide>
        </div>
      ) : null}
      {contact.dialog}
    </div>
  )
}
