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
// 968-B3: every matter opens as its talk with the field, an empty one too — its steps stand in the strip's sheet.

import Link from "next/link"
import { ChevronDown, ChevronRight, FileText } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { ThreadTimeline } from "@/_tools/thread-timeline/client/thread-timeline.client"
import type { ThreadTimelineUi, TimelineStep } from "@/_tools/thread-timeline/types/thread-timeline"
import { whenOf } from "@/_tools/thread-timeline/types/when"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { TgRowView } from "@/components/tg/tg-row"
import { TgToChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import type { Numbers, TreeArtifact, TreeFile, TreeStep } from "../../../_libs/threads"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { far } from "@/lib/projects/geo.mjs"
import { lightOnly } from "@/lib/tg-light-only.mjs"
import { useNextContact } from "./next.client"
import { TgNumbers } from "./numbers.client"
import { TgMarkPlace, TgStepMap } from "./step-place.client"
import { TgMatterChat, type MatterChatState } from "./matter-chat.client"
import type { StandWords } from "./matter-stands.client"
import { TgReviewDecide, useReviewOf } from "./review.client"
import { useBranchHash } from "./matter-branches.client"
import { TgMatterSheet, TgMatterStrip, type StripSide } from "./matter-strip.client"
import type { TreeUi } from "./ui.i18n"

type Data = { numbers: Numbers; file: TreeFile; artifacts: TreeArtifact[]; steps: TreeStep[] }
const BIG = "h-12 w-full justify-start rounded-xl px-4 text-[length:var(--fs-body)]"

/** «Артефакты» (912-7): none — the press keeps the dialog and says so; one — its page; several — their list. */
function Artifacts({ list, href, lang, ui }: { list: TreeArtifact[] | null; href: string; lang: string; ui: TreeUi }) {
  const [asked, setAsked] = useState(false)
  const count = list?.length ? <Badge data-block="ounyf" className="ml-auto tabular-nums" variant="outline">{list.length}</Badge> : null
  const head = <><FileText aria-hidden className="size-5" />{ui.artifacts}{count}</>
  if (list && list.length === 1) {
    return (
      <Link className={buttonVariants({ variant: "secondary", className: BIG })} data-tg-artifacts="1" href={`${href}/${list[0].id}`}>
        {head}<ChevronRight aria-hidden className="size-4 text-muted-foreground" />
      </Link>
    )
  }
  if (list && list.length > 1) {
    return (
      <Collapsible className="flex flex-col gap-2" data-block="tg-file-artifacts">
        <CollapsibleTrigger asChild>
          <Button className={`${BIG} group`} data-tg-artifacts={String(list.length)} variant="secondary">
            {head}<ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent data-block="bdlp7">
          <nav aria-label={ui.artifact.list} className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-file-artifacts-list">
            {list.map((a, i) => (
              <TgRowView divided={i > 0} href={`${href}/${a.id}`} key={a.id} media={<FileText aria-hidden className="size-[18px]" />} stamp={whenOf(a.updatedAt, lang, ui.yesterday)} title={a.title} />
            ))}
          </nav>
        </CollapsibleContent>
      </Collapsible>
    )
  }
  return (
    <div className="flex flex-col gap-3" data-block="tg-file-artifacts-none">
      <Button className={BIG} data-tg-artifacts="0" disabled={!list} onClick={() => setAsked(true)} variant="secondary">{head}</Button>
      {asked ? <Alert data-block="tg-file-no-artifacts" role="status"><AlertDescription>{ui.noArtifacts}</AlertDescription></Alert> : null}
    </div>
  )
}

export function TgFile({ lang, at, path, href, ui, timeline, toChat, dialogUi, stands }: {
  lang: string; at: string; path: string[]; href: string; ui: TreeUi; timeline: ThreadTimelineUi; toChat: string; dialogUi: AppDialogUi; stands: StandWords
}) {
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
        if (j.ok && j.numbers && j.file && j.steps) setData({ numbers: j.numbers, file: j.file, artifacts: j.artifacts ?? [], steps: j.steps })
        else setFailed(true)
      })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [lang, at])
  useEffect(() => load(), [load])
  // Roma 2026-12-17 (through kub97): a matter's screen is light only — the element's dark theme stays off while it is open
  useEffect(() => lightOnly(), [])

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

  const [sheet, setSheet] = useState<StripSide | null>(null)
  // 971-2 (Roma 1348): the card's «📄 В артефакты» of a matter with several artifacts opens their list — `?sheet=artifacts` in its address
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("sheet")
    if (asked === "artifacts" || asked === "steps") setSheet(asked)
  }, [])
  const chronology =failed ? <Alert data-block="tg-file-failed"><AlertDescription>{ui.failed}</AlertDescription></Alert> : (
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
  // no kept talk — the screen as before: the numbers, «Артефакты» and the timeline in the page itself
  const steps = (
    <>
      <TgNumbers numbers={data?.numbers ?? null} ui={ui.numbers} />
      <Artifacts href={href} lang={lang} list={data ? data.artifacts : null} ui={ui} />
      {chronology}
    </>
  )
  const chat = talk === "ready"
  const next = data?.file.late ? "late" : data?.file.soon || data?.file.nextPlace ? "planned" : null
  const title = data?.file.title ?? ""
  // 990-2: opened from the secretary's morning question (`?review=`) and still open — «Закрыть» / «Отложить» above the field
  const review = useReviewOf()
  const decide = review && data && !["done", "cancelled"].includes(data.file.state)
    ? <TgReviewDecide file={data.file.id} lang={lang} matter={title} onDone={reload} review={review} ui={ui.review} /> : null

  return (
    <div className={chat ? "flex flex-1 flex-col gap-2" : "flex flex-col gap-5"} data-block="tg-file" data-tg-file={data ? "ready" : failed ? "failed" : "loading"} data-tg-talk={talk} data-tg-wallpaper={chat ? "" : undefined}>
      {chat && !inBranch ? (
        <TgMatterStrip artifacts={data ? data.artifacts.length : null} matter={title} next={next} onOpen={setSheet} steps={data ? data.steps.length : null} ui={{ ...ui.chat.strip, steps: ui.chat.steps, artifacts: ui.artifacts }} />
      ) : null}
      <TgMatterChat chat={thread} decide={decide} dialogUi={dialogUi} lang={lang} matter={title} onState={setTalk} stands={stands} ui={ui.chat} />
      {inBranch || chat || talk === "loading" ? null : steps}
      <TgMatterSheet count={data ? data.steps.length : null} matter={title} onClose={() => setSheet(null)} open={sheet === "steps"} title={ui.chat.steps}>
        {chronology}
      </TgMatterSheet>
      <TgMatterSheet count={data ? data.artifacts.length : null} matter={title} onClose={() => setSheet(null)} open={sheet === "artifacts"} title={ui.artifacts}>
        {data?.artifacts.length ? (
          <nav aria-label={ui.artifact.list} className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-file-sheet-artifacts">
            {data.artifacts.map((a, i) => (
              <TgRowView divided={i > 0} href={`${href}/${a.id}`} key={a.id} media={<FileText aria-hidden className="size-[18px]" />} stamp={whenOf(a.updatedAt, lang, ui.yesterday)} title={a.title} />
            ))}
          </nav>
        ) : (
          <p className="px-1 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-file-sheet-none">{ui.chat.strip.none}</p>
        )}
      </TgMatterSheet>
      {contact.dialog}
    </div>
  )
}
