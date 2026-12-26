"use client"
// @local — the rows of «Ждут вас» (core step 1015, the agreed screen 3): what the person decides now — a matter that stands, a letter with a day to it, — then the letters that can wait, the freshest first. A press leads to where it is
// decided: the letter, the matter's chat, the chat of the day a question was asked in. Decided there — the row is gone at the next look: when the screen opens and when the person comes back. Never on a timer. Bound to this widget.
import { ListChecks, Mail } from "lucide-react"
import { type MouseEvent, type ReactNode, useCallback, useEffect, useState } from "react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { isoOf } from "@/lib/day-words.mjs"
import { hourOf } from "@/lib/mail/face"
import { openedBy } from "@/lib/tg-back.mjs"
import { askWaits, type Heard, lastWaits } from "@/lib/waits/door.client"
import { rowsOf, type WaitRow } from "@/lib/waits/face"
import { fill } from "@/lib/words"
import { useTgDay } from "../../../_components/tg-day.client"
import type { WaitsUi } from "./ui.i18n"

const I = "size-[18px]"

/** As high as two groups of rows, so the first letters come into their own places. */
const Wait = () => (
  <div aria-busy="true" className="flex flex-col gap-5 px-3" data-block="tg-waits-wait" role="status">
    {[2, 1].map((n) => (
      <div className="flex flex-col gap-1.5" data-block="tg-waits-wait-group" key={n}>
        <Skeleton className="ml-4 h-[1.1rem] w-32" />
        <div className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-waits-wait-card">{Array.from({ length: n }, (_, i) => <div className="flex h-[81px] items-center gap-3 px-4" data-block="tg-waits-wait-row" key={i}><Skeleton className="size-9 rounded-[10px]" /><div className="flex flex-1 flex-col gap-2" data-block="tg-waits-wait-words"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-52" /></div></div>)}</div>
      </div>
    ))}
  </div>
)

export function WaitsFeed({ lang, ui, icons }: { lang: string; ui: WaitsUi; icons: Record<string, ReactNode> }) {
  const [got, setGot] = useState<Heard | null | "wait">(() => lastWaits() ?? "wait"), { pick } = useTgDay(), today = isoOf(new Date())
  const [bare, setBare] = useState<ReadonlySet<string>>(new Set()) // the covers that did not come: their rows wear the icon of their group
  const read = useCallback(async (fresh = true) => { const w = await askWaits(lang, fresh); setGot((had) => w ?? (had === "wait" ? null : had)) }, [lang])
  useEffect(() => {
    void read(lastWaits() !== null) // what the home has just counted is on the screen already, and may have been decided since
    const back = () => { if (document.visibilityState === "visible") void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [read])
  if (got === "wait") return <Wait />
  if (!got) return <div className="px-3" data-block="tg-waits-failed" role="alert"><EmptyState action={<Button className="mt-2 h-11" onClick={() => { setGot("wait"); void read() }} type="button" variant="secondary">{ui.again}</Button>} data-block="tgwt1" title={ui.failed} /></div>

  const { now, later } = rowsOf(got, lang, ui), days = new Map(got.matters.flatMap((m) => (m.day ? [[m.href, m.day] as const] : [])))
  const onGo = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest?.("a"), day = days.get(a?.getAttribute("href") ?? "")
    if (!a) return
    openedBy(new URL(a.href).pathname, window.location.pathname) // Telegram's Back is here again: one thing is decided after another
    if (day) pick(day) // the day chosen in this window belongs to every screen of a day: the question's own is chosen before its chat opens
  }
  const row = (r: WaitRow, i: number, quiet: boolean) => {
    const m = r.matter, cover = m?.cover && !bare.has(m.cover) ? m.cover : null
    // eslint-disable-next-line @next/next/no-img-element -- the person's own picture behind the Mini App's locked door
    const picture = cover ? <img alt="" data-block="tg-waits-cover" decoding="async" draggable={false} onError={() => setBare((had) => new Set(had).add(cover))} src={`/${lang}/tg/api/artifact?media=${encodeURIComponent(cover)}`} /> : null
    return (
      <TgRowView clamp divided={i > 0} hint={r.hint} href={r.href} key={r.key} media={picture ?? (m ? icons[m.icon] ?? <ListChecks aria-hidden className={I} /> : <Mail aria-hidden className={I} />)} middle picture={Boolean(cover)} title={r.title} tone={m ? m.tone : quiet ? "gray" : "blue"}>
        <span className="text-[length:var(--fs-small)] text-muted-foreground tabular-nums">{[hourOf(r.at, today, lang), r.till].filter(Boolean).join(" · ")}</span>
      </TgRowView>
    )
  }
  const more = got.more > 0 ? <TgRowView divided={later.length > 0} href={`/${lang}/mail`} media={<Mail aria-hidden className={I} />} title={fill(ui.more, { n: got.more })} tone="gray" /> : null
  return (
    <div className="flex flex-col gap-5 px-3" data-block="tg-waits-feed" data-waits={now.length + later.length + got.more} onClickCapture={onGo}>
      {now.length ? <TgGroup title={`${ui.now} · ${now.length}`}>{now.map((r, i) => row(r, i, false))}</TgGroup> : null}
      {later.length || more ? <TgGroup title={`${ui.later} · ${later.length + got.more}`}>{later.map((r, i) => row(r, i, true))}{more}</TgGroup> : null}
      {now.length || later.length || more ? <p className="-mt-2 text-pretty px-4 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="tgwt2">{ui.foot}</p> : <EmptyState data-block="tgwt3" hint={ui.none.text} title={ui.none.title} />}
      {got.silent ? <p className="-mt-2 text-pretty px-4 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="tgwt4" role="status">{ui.silent}</p> : null}
    </div>
  )
}
