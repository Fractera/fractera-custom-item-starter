"use client"
// @local — the day's question (core step 1009; Roma, 2026-12-23, Telegram 4069): a matter was set to an hour where the person cannot be, and the node's map
// found the hours where they can. Opened by the buttons under that message: with `?to=<hour>` the press is done already — the window says what came of
// it and offers the way back; with `?keep=1` the hour stays and they leave earlier; without either the hours stand here to choose from. One door — `tg/api/day-ask`. Bound to this window.

import { X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgSheet } from "@/components/tg/tg-sheet"
import { Button } from "@/components/ui/button"
import { H2, Small } from "@/components/ui/typography"
import { fill } from "../../../_libs/words"
import type { DayAskUi } from "./ui.i18n"

type Ask = { id: string; state: string; title: string; line: string; at: number; to: number | null; leave: number | null; free: number[] }
type Answer = { ok?: boolean; error?: string; line?: string; to?: number; gone?: boolean; ask?: Ask }
type Done = { mark: string; line: string; to: number | null }

const BIG = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
/** Opened by a button of the chat — back to the chat; from inside the Mini App (`?in=app`) — back to the screen it came from. */
const close = () => { if (new URLSearchParams(window.location.search).get("in") === "app") window.history.back(); else tgPost("web_app_close") }
/** What the door worded, without its first sign: the window draws it large. */
const bare = (line: string) => line.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "")
const markOf = (line: string) => line.match(/^\p{Extended_Pictographic}\uFE0F?/u)?.[0] ?? "✅"

async function call(url: string, init?: RequestInit): Promise<Answer> {
  try {
    const r = await fetch(url, { cache: "no-store", ...init })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Answer
  } catch { return { ok: false, error: "offline" } }
}

export function TgDayAsk({ id, lang, ui }: { id: string; lang: string; ui: DayAskUi }) {
  const [ask, setAsk] = useState<Ask | null>(null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState<number | "keep" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const door = `/${lang}/tg/api/day-ask`
  const hour = (at: number) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(new Date(at * 1000))

  const press = useCallback(async (body: { do: "take"; to: number } | { do: "leave" }) => {
    setBusy(body.do === "take" ? body.to : "keep")
    setError(null)
    const r = await call(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...body }) })
    setBusy(null)
    if (r.ok && r.line) { setDone({ mark: markOf(r.line), line: bare(r.line), to: r.gone ? null : r.to ?? null }); return true }
    setError(r.error === "past" ? ui.behind : fill(ui.failed, { reason: r.error ?? "?" }))
    return false
  }, [door, id, ui])
  const load = useCallback(async () => {
    setError(null)
    const r = await call(`${door}?id=${encodeURIComponent(id)}`)
    if (r.ok && r.ask) setAsk(r.ask)
    else if (r.error === "no-ask") setMissing(true)
    else setError(fill(ui.failed, { reason: r.error ?? "?" }))
    return r.ask ?? null
  }, [door, id, ui])
  // the hour of the pressed button is taken once, whatever draws this window again
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current) return
    opened.current = true
    void load().then((a) => {
      const q = new URLSearchParams(window.location.search)
      const to = Number(q.get("to"))
      if (!a || a.state === "left" || a.state === "gone") return
      if (q.get("keep") === "1") void press({ do: "leave" })
      else if (Number.isInteger(to) && to > 0) void press({ do: "take", to })
    })
  }, [load, press])

  const shut = <Button aria-label={ui.close} className="-mr-2 shrink-0" onClick={close} size="icon" type="button" variant="ghost"><X /></Button>
  const sheet = (body: ReactNode, name: ReactNode = <Small className="truncate pt-2" data-block="da1sm">{ui.title}</Small>) => (
    <TgSheet name="tg-day-ask"><div className="flex items-start justify-between gap-3" data-block="tg-day-ask-head">{name}{shut}</div>{body}</TgSheet>
  )
  const wrong = error ? <Small className="text-pretty text-destructive" data-block="da2sm" role="alert">{error}</Small> : null

  if (done && ask) {
    const [head, ...rest] = done.line.split("\n")
    return sheet(
      <>
        <div className="flex flex-col items-center gap-2 pb-2 text-center" data-block="tg-day-ask-done" data-tg-day-done="">
          <span aria-hidden className="text-5xl leading-none">{done.mark}</span>
          <H2 className="text-balance" data-block="da3h2" variant="ui">{head}</H2>
          {rest.length ? <Small className="text-pretty" data-block="da4sm">{rest.join("\n")}</Small> : null}
        </div>
        {wrong}
        <div className="flex flex-col gap-2" data-block="tg-day-ask-after">
          <Button className={BIG} onClick={close} type="button">{ui.ok}</Button>
          {done.to ? <Button className={BIG} disabled={busy !== null} onClick={() => void press({ do: "leave" })} type="button" variant="ghost">{fill(ui.back, { h: hour(ask.at) })}</Button> : null}
        </div>
      </>,
    )
  }
  if (missing || (ask && (ask.state === "gone" || (!ask.free.length && !ask.leave && ask.state !== "taken")))) {
    return sheet(<div className="flex flex-col gap-1.5 pb-4" data-block="tg-day-ask-none"><H2 data-block="da5h2" variant="ui">{ui.none}</H2><Small className="text-pretty" data-block="da6sm">{ui.noneLine}</Small></div>)
  }
  if (!ask || busy === "keep" || (busy !== null && !ask)) {
    return sheet(<div className="flex flex-col gap-3 pb-4" data-block="tg-day-ask-wait"><Small data-block="da7sm">{error ?? ui.loading}</Small>{error ? <Button onClick={() => void load()} type="button" variant="secondary">{ui.again}</Button> : null}</div>)
  }
  // an hour agreed with others stays: the first press is to leave earlier, another hour — only if it can be moved; one of their own simply moves
  const [first, others] = ask.leave ? [null, ask.free] : [ask.free[0], ask.free.slice(1)]
  const big = (name: string, on: () => void, look: "default" | "ghost" = "default") => <Button className={`${BIG} tabular-nums`} disabled={busy !== null} onClick={on} type="button" variant={look}>{name}</Button>
  return sheet(
    <>
      <div className="flex flex-col gap-1.5" data-block="tg-day-ask-words">
        <H2 className="text-balance" data-block="da8h2" variant="ui">{ask.title}</H2>
        <Small className="text-pretty text-foreground" data-block="da9sm">{bare(ask.line)}</Small>
      </div>
      {wrong}
      <div className="flex flex-col gap-2" data-block="tg-day-ask-hours">
        {first ? big(fill(ui.set, { h: hour(first) }), () => void press({ do: "take", to: first })) : big(fill(ui.off, { h: hour(ask.leave ?? ask.at) }), () => void press({ do: "leave" }))}
        {others.length ? (
          <div className="flex flex-col gap-2 pt-2" data-block="tg-day-ask-others">
            <Small className="text-muted-foreground" data-block="da10sm">{first ? ui.others : ui.shift}</Small>
            <div className="grid grid-cols-2 gap-2" data-block="tg-day-ask-grid">
              {others.map((at) => <Button className="h-12 rounded-xl tabular-nums" disabled={busy !== null} key={at} onClick={() => void press({ do: "take", to: at })} type="button" variant="secondary">{hour(at)}</Button>)}
            </div>
          </div>
        ) : null}
        {first ? big(fill(ui.keep, { h: hour(ask.at) }), () => void press({ do: "leave" }), "ghost") : null}
      </div>
    </>,
  )
}
