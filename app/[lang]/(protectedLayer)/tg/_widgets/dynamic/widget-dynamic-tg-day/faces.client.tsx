"use client"
// @local — the faces of «План» (core step 1006-4; Roma, 2026-12-18, Telegram 2525: «три кнопки: чат, артефакты, карты … артефакт … преимущественно
// белого цвета … читаемо текста … название дела включающее небольшую иллюстрацию и фрагмент карты»; the still agreed 2026-12-23). «Артефакты» —
// the matter's sheet: the fragment of the map, when and where, the words of this step, its freshest artifact whole. «Чат» — the last lines of its
// talk, drawn by the chat tool, read only: the person writes in the talk itself. «Карты» — the road, large. Each is drawn again only for another
// matter: the minutes that run by under the needle do not touch it.

import Link from "next/link"
import { memo } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatUi } from "@/_tools/chat/types/chat"
import { ArtifactCard } from "@/components/artifacts/artifact-card.client"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { oneKeyboard } from "@/lib/chat/one-keyboard.mjs"
import { clockOf } from "@/lib/day-words.mjs"
import { type ChatMessageWords, type StoredMessage, toChatMessage } from "../../../_components/tg-chat-message"
import type { OwnArtifact } from "../../../_libs/threads"
import { fill, plural } from "../../../_libs/words"
import type { DayMatter } from "./matters"
import { useRested } from "./rested.client"
import type { DayUi } from "./ui.i18n"
import { type Stop, Way } from "./way.client"

export type TalkWords = ChatMessageWords & ChatUi
/** The road a face draws: the matter's own stop and the one before it this day. */
export type Road = { to: Stop; before: Stop | null }

const LAST = 6 // the messages a glance needs
const QUIET = "text-[length:var(--fs-small)] text-(--tg-quiet)"
const talks = new Map<string, StoredMessage[]>()
const artifacts = new Map<string, OwnArtifact>()

function Lines() {
  return <div className="flex flex-col gap-3" data-block="tg-moment-lines"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>
}

export const ArtifactFace = memo(function ArtifactFace({ lang, matter: m, road, ui }: { lang: string; matter: DayMatter; road: Road | null; ui: DayUi }) {
  const at = m.art ? `${m.chat.split("/tg/projects/")[1]}/${m.art}` : null
  const { value: art, failed } = useRested(artifacts, at, async () => {
    const r = await fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at ?? "")}`, { cache: "no-store" })
    return ((await r.json()) as { artifact?: OwnArtifact }).artifact ?? null
  })
  const more = (m.arts ?? 0) - 1
  return (
    <div className="flex flex-col gap-4" data-block="tg-moment-artifact" data-artifact={!at ? "none" : art ? "ready" : failed ? "failed" : "wait"}>
      {road ? <Way before={road.before} lang={lang} to={road.to} ui={ui.way} /> : null}
      <div className="flex flex-col gap-3 text-[length:var(--fs-body)] leading-snug" data-block="tg-moment-facts">
        <p data-block="hd2fz" className="tabular-nums"><b>{ui.when}</b> {m.assumed ? fill(ui.about, { a: clockOf(m.from), b: clockOf(m.to) }) : `${clockOf(m.from)}–${clockOf(m.to)}`}</p>
        {m.place ? <p data-block="rbrvx"><b>{ui.where}</b> {m.place}</p> : null}
        {m.text ? <p data-block="hvxvu" className="whitespace-pre-line">{m.text}</p> : null}
      </div>
      {art ? <ArtifactCard artifact={art} className="-mx-4 -mt-3 rounded-none" lang={lang} media={`/${lang}/tg/api/artifact?media={id}`} unknown={ui.artUnknown} /> : failed ? <p data-block="lb6ka" className={QUIET} role="status">{ui.artFailed}</p> : at ? <Lines /> : null}
      {more > 0 ? <Link className={buttonVariants({ variant: "secondary", className: "h-11 w-full" })} href={`${m.chat}?sheet=artifacts`}>{plural(ui.more, more, lang)}</Link> : null}
    </div>
  )
})

export const TalkFace = memo(function TalkFace({ lang, matter, talk, ui }: { lang: string; matter: DayMatter; talk: TalkWords; ui: DayUi }) {
  const chat = matter.file ?? null
  const { value: rows, failed } = useRested(talks, chat, async () => {
    const r = await fetch(`/${lang}/tg/api/chat?${new URLSearchParams({ chat: chat ?? "", limit: String(LAST), trunk: "1" })}`, { cache: "no-store" })
    if (r.status === 404) return []
    return r.ok ? ((await r.json()) as { messages?: StoredMessage[] }).messages ?? [] : null
  })
  if (!rows) return failed ? <p data-block="ekfsz" className={QUIET} role="status">{ui.talkFailed}</p> : <Lines />
  if (!rows.length) return <p className={QUIET} data-block="tg-moment-talk-none">{ui.talkNone}</p>
  return (
    // the talk stands on its last words by itself: a reversed column keeps its end in view, whatever loads above
    <div className="-mx-4 -mb-4 flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain px-3 py-3 [background:var(--chat-wallpaper)]" data-block="tg-moment-talk">
      <Chat className="shrink-0" look="bubbles" messages={oneKeyboard(rows.map((m) => toChatMessage(m, lang, talk)))} photos="large" size="large" ui={talk} />
    </div>
  )
})

export const MapFace = memo(function MapFace({ lang, road, ui }: { lang: string; road: Road; ui: DayUi }) {
  return <Way before={road.before} big lang={lang} to={road.to} ui={ui.way} />
})
