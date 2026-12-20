"use client"

// @local — the secretary's morning question's two decisions inside one matter's chat (core step 990-2; Roma, Telegram 3104: «нажимаю на
// эту кнопку открывается чат с этим делом и внутри чата есть две кнопки закрыть или отложить. Отложить подсвечивает … один день два дня
// три дня неделю и месяц»; 3111 on the stills `data/services/<id>/review-screen/tasks-ui` of the core: «прекрасно интерфейс»). Drawn only
// when the matter was opened from that question (`?review=<notice id>`, the core's button of 990-1) and is still open. «Закрыть» and a
// time press the matter's one door `tg/api/next` (close / move) with the question's id, so the core rewrites its card at once (990-3);
// then the Mini App closes and the person is back in the morning message. Bound to this widget: its sheet is the matter's own.
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgMatterSheet } from "./matter-strip.client"
import type { TreeUi } from "./ui.i18n"

type Ui = TreeUi["review"]
const TIMES = [["d1", 1], ["d2", 2], ["d3", 3], ["week", 7], ["month", 30]] as const
const NOTICE = /^[A-Za-z0-9_-]{1,64}$/

/** The question's notice id when the screen was opened from it, else null (read once, after mount — the page itself is static). */
export function useReviewOf(): string | null {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("review")
    if (v && NOTICE.test(v)) setId(v)
  }, [])
  return id
}

/** 10:00 on the person's own clock, `days` after today — the hour a postponed matter comes back. */
export function laterAt(days: number, now = new Date()): Date {
  const d = new Date(now)
  d.setDate(d.getDate() + days)
  d.setHours(10, 0, 0, 0)
  return d
}

const dayWords = (d: Date, lang: string) => d.toLocaleDateString(lang === "ru" ? "ru-RU" : "en-GB", { weekday: "short", day: "numeric", month: "long" })

export function TgReviewDecide({ file, review, matter, lang, ui, onDone }: {
  file: string; review: string; matter: string; lang: string; ui: Ui; onDone: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [failed, setFailed] = useState(false)

  const press = useCallback(async (body: Record<string, unknown>) => {
    setBusy(true)
    setFailed(false)
    try {
      const r = await fetch(`/${lang}/tg/api/next`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file, review, ...body }) })
      const j = (await r.json()) as { ok?: boolean }
      if (!j.ok) throw new Error("refused")
      setSheet(false)
      onDone()
      // back to the morning message: its line for this matter is already rewritten by the core
      tgPost("web_app_close")
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [file, review, lang, onDone])

  return (
    <div className="flex flex-col gap-2" data-block="tg-review" data-tg-review={review}>
      <div className="grid grid-cols-2 gap-2" data-block="tg-review-decide">
        <Button className="h-12 rounded-xl" disabled={busy} onClick={() => { void press({ do: "close", said: ui.closedSaid }) }} type="button">{ui.close}</Button>
        <Button className="h-12 rounded-xl" disabled={busy} onClick={() => { setFailed(false); setSheet(true) }} type="button" variant="secondary">{ui.later}</Button>
      </div>
      {failed && !sheet ? <p className="text-[length:var(--fs-small)] text-destructive" data-block="tg-review-failed" role="alert">{ui.failed}</p> : null}
      <TgMatterSheet count={null} matter={matter} onClose={() => setSheet(false)} open={sheet} title={ui.when}>
        <div className="grid grid-cols-2 gap-2" data-block="tg-review-times">
          {TIMES.map(([id, days]) => {
            const at = laterAt(days)
            return (
              <Button className="h-12 rounded-xl" data-tg-review-time={id} disabled={busy} key={id} type="button" variant="secondary"
                onClick={() => { void press({ do: "move", when: Math.floor(at.getTime() / 1000), said: ui.movedSaid.replace("{when}", dayWords(at, lang)) }) }}>
                {ui.days[id]}
              </Button>
            )
          })}
        </div>
        {failed ? <p className="px-1 text-[length:var(--fs-small)] text-destructive" data-block="tg-review-times-failed" role="alert">{ui.failed}</p> : null}
      </TgMatterSheet>
    </div>
  )
}
