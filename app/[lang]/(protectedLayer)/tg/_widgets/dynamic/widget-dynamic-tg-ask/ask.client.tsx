"use client"
// @local — the planner's question (core step 1011-6; Roma, 2026-12-24, Telegram 4105, 4110): the person is in the chat and pressed a button under the question. With `?v=<number>` the press is done already: the
// window says what was written down and closes by itself, the talk goes on in the chat. Without it, or when that press could not be done, the choices stand here. One door — `tg/api/ask`. Bound to this window.

import { X } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgSheet } from "@/components/tg/tg-sheet"
import { Button } from "@/components/ui/button"
import { H2, Small } from "@/components/ui/typography"
import { fill } from "../../../_libs/words"
import type { AskUi } from "./ui.i18n"

type Ask = { id: string; open: boolean; text: string; title: string; href: string | null; options: { v: number; label: string; quiet?: boolean; /** a screen of its own answers it */ href?: string }[] }
type Answer = { ok?: boolean; error?: string; label?: string; ask?: Ask }

const BIG = "h-auto min-h-12 w-full whitespace-normal rounded-xl py-3 text-[length:var(--fs-body)]"
/** Long enough to read two words, short enough not to stand between the person and the chat. */
const SEEN_MS = 1100
const close = () => tgPost("web_app_close")

async function call(url: string, init?: RequestInit): Promise<Answer> {
  try {
    const r = await fetch(url, { cache: "no-store", ...init })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Answer
  } catch { return { ok: false, error: "offline" } }
}

export function TgAsk({ id, lang, ui }: { id: string; lang: string; ui: AskUi }) {
  const [ask, setAsk] = useState<Ask | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const door = `/${lang}/tg/api/ask`

  const press = useCallback(async (v: number) => {
    setBusy(v)
    setError(null)
    const r = await call(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, v }) })
    setBusy(null)
    if (r.ok) { setDone(r.label ?? ""); return }
    if (r.error === "answered" || r.error === "gone") { setOver(true); return }
    setError(r.error === "past" ? ui.past : r.error === "no-hour" ? ui.noHour : fill(ui.failed, { reason: r.error ?? "?" }))
  }, [door, id, ui])
  const load = useCallback(async () => {
    setError(null)
    const r = await call(`${door}?id=${encodeURIComponent(id)}`)
    if (r.ask) { setAsk(r.ask); if (!r.ask.open) setOver(true) }
    else if (r.error === "no-ask") setOver(true)
    else setError(fill(ui.failed, { reason: r.error ?? "?" }))
    return r.ask ?? null
  }, [door, id, ui])
  // the pressed button is taken once, whatever draws this window again
  const opened = useRef(false)
  useEffect(() => {
    if (opened.current) return
    opened.current = true
    void load().then((a) => {
      const v = Number(new URLSearchParams(window.location.search).get("v") ?? "none")
      const own = a?.open ? a.options.find((o) => o.v === v) : null
      if (own?.href) window.location.replace(own.href)
      else if (own) void press(v)
    })
  }, [load, press])
  useEffect(() => {
    if (done === null) return
    const t = setTimeout(close, SEEN_MS)
    return () => clearTimeout(t)
  }, [done])

  const body = () => {
    if (done !== null) return (
      <div className="flex flex-col items-center gap-2 pb-6 text-center" data-block="tg-ask-done" role="status">
        <span aria-hidden className="text-5xl leading-none">✅</span>
        <H2 className="text-balance" data-block="ta1h2" variant="ui">{done}</H2>
        <Small className="text-pretty" data-block="ta2sm">{ui.next}</Small>
      </div>
    )
    if (over) return (
      <>
        <div className="flex flex-col gap-1.5" data-block="tg-ask-none"><H2 data-block="ta3h2" variant="ui">{ui.none}</H2><Small className="text-pretty" data-block="ta4sm">{ui.noneLine}</Small></div>
        {ask?.href ? <Button className={BIG} onClick={() => { window.location.href = ask.href ?? "" }} type="button">{ui.open}</Button> : null}
      </>
    )
    if (!ask) return (
      <div className="flex flex-col gap-3 pb-4" data-block="tg-ask-wait"><Small data-block="ta5sm">{error ?? ui.loading}</Small>{error ? <Button onClick={() => void load()} type="button" variant="secondary">{ui.again}</Button> : null}</div>
    )
    return (
      <>
        <div className="flex flex-col gap-1.5" data-block="tg-ask-words">
          <H2 className="text-balance" data-block="ta6h2" variant="ui">{ask.text}</H2>
          <Small className="truncate text-muted-foreground" data-block="ta7sm">{busy === null ? ask.title : ui.taking}</Small>
        </div>
        {error ? <Small className="text-pretty text-destructive" data-block="ta8sm" role="alert">{error}</Small> : null}
        {/* no choice stands out: a colour would advise a shop */}
        <div className="flex flex-col gap-2" data-block="tg-ask-options">
          {ask.options.map((o) => <Button className={BIG} disabled={busy !== null} key={o.v} onClick={() => { if (o.href) window.location.href = o.href; else void press(o.v) }} type="button" variant={o.quiet ? "ghost" : "secondary"}>{o.label}</Button>)}
        </div>
        <Small className="text-pretty text-muted-foreground" data-block="ta9sm">{ui.words}</Small>
      </>
    )
  }
  return (
    <TgSheet name="tg-ask">
      <div className="flex items-start justify-between gap-3" data-block="tg-ask-head">
        <Small className="truncate pt-2" data-block="ta10sm">{ui.title}</Small>
        <Button aria-label={ui.close} className="-mr-2 shrink-0" onClick={close} size="icon" type="button" variant="ghost"><X /></Button>
      </div>
      {body()}
    </TgSheet>
  )
}
