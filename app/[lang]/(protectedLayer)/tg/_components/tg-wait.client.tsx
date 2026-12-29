"use client"
// @local — the Mini App's two carousels and the card's window (core step 893-9). The owner of the node, 2026-12-02, Telegram 2860: «должно
// быть кнопка которой вызывает то самое приложение … в случае успешного … карточка исчезает»; 2864: «две карусели это нормально»; 2880:
// the custom element gets the same tools as the core's Pult. A card shows its kind · time, its words and ONE button named by its act; the
// button opens its window (the one modal, AppDialog): the full text and the act. Only a checked success closes a card — the key's form
// (the core's door: the key never passes this element's code), or this element's agent's verdict after «Я выполнил — проверить»
// («Проверяю…»). A notice's window shows its whole text; «Понятно» closes it here and in the core's Pult (one store). `?open=ask:<id>` /
// `?open=notice:<id>` — the bot's «📲 Открыть» opens a window directly. The window itself — tg-wait-window.client.tsx (a matter's chat opens it too).
// Core step 1015 (Roma, 2026-12-26, Telegram 4857, 4860): whatever cannot go on without the person stands in this one row — the node's cards, the
// questions about their matters, the letters somebody waits an answer to; a notice only tells.
import { useEffect, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Small } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import Link from "@/components/tg/tg-link.client"
import { hourOf as mailHour } from "@/lib/mail/face"
import { useClock } from "@/lib/clock.client"
import { rowsOf, type WaitRow, type Waits } from "@/lib/waits/face"
import type { TgWaitUi } from "./tg-wait.i18n"
import { fill, hourOf, kindOf, TgWaitWindow, type WaitAsk, type WaitNotice } from "./tg-wait-window.client"

export type { WaitAsk, WaitNotice } from "./tg-wait-window.client"

type Win = { kind: "ask" | "notice"; id: string } | null

const ROW = "flex gap-2 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
const TILE = "flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-xl bg-[var(--tg-card)] px-4 py-3 text-left"

/** So many matters and letters stand in the row; the others — behind «Ещё». */
const MOST = 6

export function TgWait({ lang, ui, dialogUi, asks, notices, waits, reload, title }: { waits: Waits | null; lang: string; ui: TgWaitUi; dialogUi: AppDialogUi; asks: WaitAsk[]; notices: WaitNotice[]; reload: () => void; title: (n: number) => React.ReactNode }) {
  const clock = useClock(), [win, setWin] = useState<Win>(null)
  const [msg, setMsg] = useState("")
  useEffect(() => {
    const m = /^(ask|notice):([a-f0-9]{8})$/.exec(new URLSearchParams(window.location.search).get("open") ?? "")
    if (m) setWin({ kind: m[1] as "ask" | "notice", id: m[2] })
  }, [])
  const hm = (iso: string) => hourOf(iso, lang)
  const ask = win?.kind === "ask" ? asks.find((a) => a.id === win.id) ?? null : null
  const note = win?.kind === "notice" ? notices.find((n) => n.id === win.id) ?? null : null
  const tile = (a: WaitAsk, many: boolean) => {
    const k = kindOf(a)
    return (
      <div className={cn(TILE, many ? "flex-[0_0_85%] snap-start" : "flex-1")} data-block="tg-home-ask" key={a.id} onClick={() => setWin({ kind: "ask", id: a.id })} role="button">
        <Small data-block="tgw01">{ui.kinds[k]} · {hm(a.at)}</Small>
        {/* core step 945 (the owner of the node, Telegram 239; the mock he accepted, 245): ✅ done, 🔴 not yet, the current step in bold */}
        {a.checklist ? (
          <div className="my-1 flex flex-col gap-0.5 rounded-lg bg-[var(--tg-page)] px-3 py-2" data-block="tgw20">
            <Small data-block="tgw21" className="font-semibold">📋 {a.checklist.title} · {fill(ui.stepOf, { n: a.checklist.step, of: a.checklist.of })}</Small>
            {a.checklist.steps.map((s, i) => <p key={i} data-block="tgw22" className={cn("text-sm", i + 1 === a.checklist?.step && "font-bold")}>{s.done ? "✅" : "🔴"} {i + 1}. {s.text}</p>)}
          </div>
        ) : null}
        <p className="line-clamp-2 font-semibold text-pretty" data-block="tgh11">{a.text}</p>
        {a.claimedAt ? <Small data-block="tgw02">{ui.checking}</Small> : a.again ? <Small data-block="tgw03" className="text-destructive">{ui.againWas}: {a.again}</Small> : a.why ? <Small data-block="tgw04" className="line-clamp-2">{a.why}</Small> : null}
        <Button className="self-start" size="sm" type="button">{a.claimedAt ? ui.checking : k === "key" ? ui.actKey : ui.actOpen}</Button>
        {a.more ? <Small data-block="tgw23">{fill(ui.moreAfter, { n: a.more })}</Small> : null}
      </div>
    )
  }
  const { now, later } = waits ? rowsOf(waits, lang, ui) : { now: [], later: [] }, rows = [...now, ...later], left = Math.max(0, rows.length - MOST) + (waits?.more ?? 0), all = asks.length + rows.length + (waits?.more ?? 0)
  const many = asks.length + Math.min(rows.length, MOST) + (left ? 1 : 0) > 1, size = many ? "flex-[0_0_85%] snap-start" : "flex-1", today = clock.today()
  // a matter's question, or a letter: whose it is, the question itself, one key that leads where it is answered
  const waiting = (r: WaitRow) => (
    <div className={cn(TILE, "cursor-default", size)} data-block="tg-home-waits" key={r.key}>
      <Small data-block="tgw27" className="truncate">{r.matter ? `${ui.question} · ${r.title}` : `${ui.letter1} · ${[mailHour(r.at, today, lang), r.till].filter(Boolean).join(" · ")}`}</Small>
      <p className="line-clamp-2 font-semibold text-pretty" data-block="tgw28">{r.matter ? r.hint : r.title}</p>
      {r.matter ? null : <Small className="line-clamp-2" data-block="tgw29">{r.hint}</Small>}
      <Link className={cn(buttonVariants({ size: "sm" }), "mt-auto self-start")} href={r.href}>{r.matter ? ui.answer : ui.actOpen}</Link>
    </div>
  )
  return (
    <div className="flex flex-col gap-6" data-block="tg-wait">
      {msg ? <Small data-block="tgw05" className="px-4 font-semibold">{msg}</Small> : null}
      <section className="flex flex-col gap-1.5" data-block="tg-home-group">
        <Small data-block="tgw06" className="px-4 uppercase tracking-wide">{title(all)}</Small>
        {all ? (
          <div className={many ? ROW : "flex"} data-block="tg-home-asks">
            {asks.map((a) => tile(a, many))}
            {rows.slice(0, MOST).map(waiting)}
            {left ? <Link className={cn(TILE, size, "items-start justify-center font-semibold text-primary")} data-block="tgw30" href={`/${lang}/tg/waits`}>{fill(ui.moreWaits, { n: left })}</Link> : null}
          </div>
        ) : <Small className="px-4" data-block="tgh12">{ui.none}</Small>}
      </section>
      {notices.length ? (
        <section className="flex flex-col gap-1.5" data-block="tg-home-notices">
          <Small data-block="tgw07" className="px-4 uppercase tracking-wide">{fill(ui.notices, { n: notices.length })}</Small>
          <div className={cn(notices.length > 1 ? ROW : "flex")} data-block="tg-home-notices-row">
            {notices.map((n) => (
              <div className={cn(TILE, notices.length > 1 ? "flex-[0_0_85%] snap-start" : "flex-1")} data-block="tg-home-notice" key={n.id} onClick={() => setWin({ kind: "notice", id: n.id })} role="button">
                <Small data-block="tgw08">{ui.nkinds[n.kind] ?? n.kind}{n.who ? ` · ${n.who}` : ""} · {hm(n.at)}</Small>
                <p className="line-clamp-2 font-semibold text-pretty" data-block="tgw09">{n.text}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <TgWaitWindow ask={ask} dialogUi={dialogUi} lang={lang} note={note} onClose={(done) => { setWin(null); setMsg(done ? ui.closed : "") }} reload={reload} ui={ui} />
    </div>
  )
}
