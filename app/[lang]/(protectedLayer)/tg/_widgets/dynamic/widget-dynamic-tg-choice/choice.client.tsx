"use client"
// @local — a matter's start choice, the one-message window of the Mini App (node step 972-2; Roma, Telegram 1446: «вывести Telegram
// приложение в котором нет ничего кроме этого одного единственного сообщения»; 1456: «…переработанный … этого вопроса и три варианта
// ответа если пользователь выбирает позже то добавляются ещё эти ответы»). The matter retold at the bottom of the screen like a sheet;
// «В работу / Позже / Обсудить», the agent's pick filled; «Позже» turns the same place into six times; a choice says what happens and
// closes the window by itself. Bound to this screen only: its door is `tg/api/choice`.

import { useRouter } from "next/navigation"
import { X } from "lucide-react"
import { type ReactNode, useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { H2, Small } from "@/components/ui/typography"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgSheet } from "@/components/tg/tg-sheet"
import { dayOn, monthLater } from "@/lib/clock-wall.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import { fill } from "../../../_libs/words"
import type { ChoiceUi, LaterId } from "./ui.i18n"

type Pick = "work" | "later" | "talk" | "drop"
type Matter = { id: string; title: string; place: string; href: string | null; retold: string; recommend: Exclude<Pick, "drop">; chosen: Pick | null; element?: boolean }
type Done = { title: string; line: string; mark?: string }
const PICKS: Exclude<Pick, "drop">[] = ["work", "later", "talk"]
const LATER: LaterId[] = ["m30", "h1", "h4", "tomorrow", "week", "month"]

const MINUTE = 60_000
/** The moment (ms) each «later» stands for: so many minutes on, or this very hour of another day on the wall of this element's person. */
export function laterAt(id: LaterId, clock = theClock()): number {
  const now = Math.floor(clock.now() / MINUTE) * MINUTE, day = clock.dayAt(now), on = (d: string) => clock.momentOf(d, clock.timeAt(now))
  if (id === "m30") return now + 30 * MINUTE
  if (id === "h1") return now + 60 * MINUTE
  if (id === "h4") return now + 240 * MINUTE
  return on(id === "tomorrow" ? dayOn(day, 1) : id === "week" ? dayOn(day, 7) : monthLater(day))
}
const wordsOf = (at: number, lang: string) => theClock().say(at, lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

type Pressed = { ok?: boolean; error?: string; queued?: number; href?: string | null }
async function press(lang: string, body: object): Promise<Pressed> {
  try {
    const r = await fetch(`/${lang}/tg/api/choice`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return (await r.json().catch(() => ({ ok: false, error: String(r.status) }))) as Pressed
  } catch {
    return { ok: false, error: "offline" }
  }
}

export function TgChoice({ id, lang, ui }: { id: string; lang: string; ui: ChoiceUi }) {
  const router = useRouter()
  const [matter, setMatter] = useState<Matter | null>(null)
  const [missing, setMissing] = useState(false)
  const [later, setLater] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)

  const load = useCallback(async () => {
    setError(null)
    const r = await fetch(`/${lang}/tg/api/choice?id=${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null)
    const j = r ? ((await r.json().catch(() => null)) as { ok?: boolean; matter?: Matter; error?: string } | null) : null
    if (j?.ok && j.matter) setMatter(j.matter)
    else if (r && (r.status === 404 || r.status === 400)) setMissing(true)
    else setError(fill(ui.failed, { reason: j?.error ?? (r ? String(r.status) : "offline") }))
  }, [id, lang, ui])
  useEffect(() => { void load() }, [load])
  // a choice made — the window says it and closes itself (outside Telegram nothing closes; the words stay)
  useEffect(() => { if (!done) return; const t = setTimeout(() => tgPost("web_app_close"), 1800); return () => clearTimeout(t) }, [done])

  const choose = async (pick: Pick, at?: number) => {
    if (!matter) return
    setBusy(at ? String(at) : pick)
    setError(null)
    const r = await press(lang, { id: matter.id, do: pick, ...(at ? { when: Math.floor(at / 1000) } : {}) })
    setBusy(null)
    if (!r.ok) { setError(fill(ui.failed, { reason: r.error ?? "?" })); return }
    if (pick === "talk") { if (r.href) router.push(r.href); return }
    if (pick === "drop") { setDone({ title: ui.dropped, line: ui.droppedLine, mark: "🗑" }); return }
    if (pick === "later" && at) setDone({ title: fill(ui.planned, { when: wordsOf(at, lang) }), line: ui.plannedLine })
    else setDone(r.queued ? { title: ui.queued, line: ui.queuedLine } : { title: ui.started, line: ui.startedLine })
  }

  const closeButton = (
    <Button aria-label={ui.close} className="-mr-2 shrink-0" onClick={() => tgPost("web_app_close")} size="icon" type="button" variant="ghost"><X /></Button>
  )
  // `data-tg-head`: the window draws its own head (the place and ✕) — the Mini App's bar hides, the sheet fits the phone (972-5, eyes on «Рома 2»)
  const sheet = (body: ReactNode) => <TgSheet name="tg-choice">{body}</TgSheet>

  if (done) {
    return sheet(
      <div className="flex flex-col items-center gap-2 py-6 text-center" data-block="tg-choice-done" data-tg-choice-done="">
        <span aria-hidden className="text-5xl leading-none">{done.mark ?? "✅"}</span>
        <H2 data-block="v40iv" variant="ui" className="text-balance">{done.title}</H2>
        <Small data-block="hcwyl" className="text-pretty">{done.line}</Small>
      </div>,
    )
  }
  if (missing) {
    return sheet(
      <div className="flex flex-col gap-3" data-block="tg-choice-none" data-tg-choice-none="">
        <div className="flex items-start justify-between gap-3" data-block="tg-choice-none-head"><H2 data-block="fi6z5" variant="ui">{ui.none}</H2>{closeButton}</div>
        <Small data-block="p23e3">{ui.noneLine}</Small>
      </div>,
    )
  }
  if (!matter) {
    return sheet(
      <div className="flex flex-col gap-3" data-block="tg-choice-wait">
        <Small data-block="hka2w">{error ?? ui.loading}</Small>
        {error ? <Button onClick={() => { void load() }} type="button" variant="secondary">{ui.again}</Button> : null}
      </div>,
    )
  }
  if (matter.chosen) {
    const dropped = matter.chosen === "drop"
    return sheet(
      <div className="flex flex-col gap-3" data-block="tg-choice-decided" data-tg-choice-decided="">
        <div className="flex items-start justify-between gap-3" data-block="tg-choice-decided-head"><H2 data-block="e4ray" variant="ui">{dropped ? ui.dropped : ui.decided}</H2>{closeButton}</div>
        <Small data-block="w7e69">{dropped ? ui.droppedLine : fill(ui.decidedLine, { choice: ui.chosenWords[matter.chosen] })}</Small>
        {!dropped && matter.href ? <Button onClick={() => { if (matter.href) router.push(matter.href) }} type="button" variant="secondary">{ui.open}</Button> : null}
      </div>,
    )
  }

  const big = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
  return sheet(
    <>
      <div className="flex items-start justify-between gap-3" data-block="tg-choice-head">
        {later ? (
          <Button className="-ml-3" onClick={() => setLater(false)} type="button" variant="ghost">‹ {ui.back}</Button>
        ) : (
          <Small data-block="e3iiy" className="truncate pt-2">{matter.place}</Small>
        )}
        {closeButton}
      </div>
      <div className="flex flex-col gap-1.5" data-block="tg-choice-words">
        <H2 data-block="np05f" variant="ui" className="text-balance">{later ? ui.when : matter.title}</H2>
        <Small data-block="xufip" className="text-pretty text-foreground">{later ? matter.title : matter.retold}</Small>
      </div>
      {later ? (
        <div className="grid grid-cols-2 gap-2" data-block="tg-choice-times" data-tg-choice-times="">
          {LATER.map((id) => {
            const at = laterAt(id)
            return (
              <Button className="h-12 rounded-xl" disabled={busy !== null} key={id} onClick={() => { void choose("later", at) }} type="button" variant="secondary">
                {ui.times[id]}
              </Button>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-2" data-block="tg-choice-picks">
          {PICKS.map((pick) => (
            <Button
              className={big}
              data-tg-choice={pick}
              data-tg-recommended={pick === matter.recommend ? "" : undefined}
              disabled={busy !== null}
              key={pick}
              onClick={() => { if (pick === "later") setLater(true); else void choose(pick) }}
              type="button"
              variant={pick === matter.recommend ? "default" : "secondary"}
            >
              {pick === "work" && matter.element ? ui.workElement : ui[pick]}
            </Button>
          ))}
          <Button className="h-11 w-full rounded-xl text-muted-foreground" data-tg-choice="drop" disabled={busy !== null} onClick={() => { void choose("drop") }} type="button" variant="ghost">
            {ui.drop}
          </Button>
        </div>
      )}
      {error ? <Small data-block="q679n" className="text-destructive" role="alert">{error}</Small> : null}
    </>,
  )
}
