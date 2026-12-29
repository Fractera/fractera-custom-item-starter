"use client"

// @local — the secretary's morning question inside ONE matter's chat (core steps 990-2 and 993-11-4; Roma, Telegram 3104: «нажимаю на
// эту кнопку открывается чат с этим делом и внутри чата есть две кнопки закрыть или отложить. Отложить подсвечивает … один день два дня
// три дня неделю и месяц»; 3499: every button of the Telegram feed works inside Projects too; 3598: one set of buttons in a talk).
// The question is a MESSAGE of the talk — the secretary's run keeps it there (lib/projects/review.mjs) — and its two keys are Telegram's
// keyboard under it; where it stands — lib/projects/review-place.mjs. This hook catches the tap: «Закрыть» presses at once, «Отложить» opens
// the sheet of times; both go through the matter's one door `tg/api/next` with the question's id, so the question here and the core's card
// in the bot's chat become the outcome (990-3). The tap is answered on the screen before the door is; a refusal gives the keys back and says
// so. Opened from the card (`?review=`) the Mini App closes after the press — the person is back in the morning message.
// Core step 1016 (Roma, 2026-12-26, Telegram 4778): what was dealt with — by a key here, by words, anywhere — stands as the matter's small card; its deed is kept by the engine, whichever road closed the matter.
// Bound to this widget: its sheet is the matter's own.
import { type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react"
import type { ChatMessage, ChatSmall } from "@/_tools/chat/types/chat"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { smallCard } from "@/lib/chat/small-card.mjs"
import { dayOn } from "@/lib/clock-wall.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import { placeQuestion } from "@/lib/projects/review-place.mjs"
import type { MatterFace } from "@/components/tg/tg-chat-message"
import { TgMatterSheet } from "./matter-window.client"
import type { TreeUi } from "./ui.i18n"

/** What the matter's screen gives its talk: the words, whether the matter is finished, what to read again after a decision. */
export type MatterReview = { ui: TreeUi["review"]; closed: boolean; onDone: () => void }
type Kept = { metadata?: { review?: string } }

const TIMES = [["d1", 1], ["d2", 2], ["d3", 3], ["week", 7], ["month", 30]] as const
const NOTICE = /^[A-Za-z0-9_-]{1,64}$/

/** The question's notice id when the screen was opened from it, else null (read once, after mount — the page itself is static). */
function useAsked(): string | null {
  const [id, setId] = useState<string | null>(null)
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("review")
    if (v && NOTICE.test(v)) setId(v)
  }, [])
  return id
}

/** 10:00 on the wall of this element's person, `days` after today — the hour a postponed matter comes back, ms. */
const laterAt = (days: number, clock = theClock()) => clock.momentOf(dayOn(clock.today(), days), "10:00")
/** The day as the talk's own bubbles say it. */
const dayWords = (at: number, lang: string) => theClock().say(at, lang, { weekday: "short", day: "numeric", month: "long" })

export function useMatterReview({ file, matter, face, inside, lang, review, reload }: {
  file: string; matter: string; /** its cover, when the talk knows it already */ face: MatterFace | null; /** a branch is open — the question belongs to the matter's own talk */ inside: boolean; lang: string; review: MatterReview; reload: () => void
}): {
  place: (rows: Kept[], talk: ChatMessage[], stand: ChatMessage | null) => ChatMessage[]
  onOpen: (e: MouseEvent) => void; failed: ReactNode; sheet: ReactNode
} {
  const { ui, closed, onDone } = review
  const asked = useAsked()
  const [settled, setSettled] = useState<{ id: string; small: ChatSmall } | null>(null)
  const [sheet, setSheet] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)

  const press = useCallback(async (id: string, act: Record<string, unknown>, to: number | null = null) => {
    if (busy.current) return
    busy.current = true
    setSheet(null)
    setFailed(false)
    setSettled({ id, small: smallCard({ title: matter, ...face, at: theClock().now(), to }, { lang }) })
    try {
      const r = await fetch(`/${lang}/tg/api/next`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file, review: id, ...act }) })
      if (!((await r.json()) as { ok?: boolean }).ok) throw new Error("refused")
      reload()
      onDone()
      // back to the morning message: its line for this matter is already rewritten by the core
      if (id === asked) tgPost("web_app_close")
    } catch {
      setSettled(null)
      setFailed(true)
    } finally {
      busy.current = false
    }
  }, [file, matter, face, lang, asked, reload, onDone])

  const onOpen = useCallback((e: MouseEvent) => {
    const link = (e.target as HTMLElement).closest?.("a[data-chat-key]") as HTMLAnchorElement | null
    if (!link) return
    const to = new URL(link.href)
    const id = to.searchParams.get("review")
    const act = to.searchParams.get("do")
    if (!id || !NOTICE.test(id) || (act !== "close" && act !== "later") || to.pathname.split("/").at(-1) !== file) return
    e.preventDefault()
    if (busy.current) return
    setFailed(false)
    if (act === "later") setSheet(id)
    else void press(id, { do: "close", said: ui.closedSaid })
  }, [file, press, ui])

  const move = (days: number) => {
    const at = laterAt(days)
    if (sheet) void press(sheet, { do: "move", when: Math.floor(at / 1000), said: ui.movedSaid.replace("{when}", dayWords(at, lang)) }, at)
  }

  return {
    onOpen,
    place: (rows, talk, stand) => {
      const mine = inside ? null : asked
      const key = (label: string, act: string) => ({ label, href: `${window.location.pathname}?review=${mine}&do=${act}` })
      const made: ChatMessage | null = mine ? { id: `review:${mine}`, from: "assistant", text: ui.ask, who: ui.who, buttons: [[key(ui.close, "close"), key(ui.later, "later")]] } : null
      return placeQuestion({ talk, reviews: rows.map((m) => m.metadata?.review), stand, asked: mine, settled, closed, who: ui.who, made })
    },
    failed: failed ? <Alert className="bg-[var(--tg-card)]" data-block="tg-review-failed" variant="destructive"><AlertDescription>{ui.failed}</AlertDescription></Alert> : null,
    sheet: (
      <TgMatterSheet count={null} matter={matter} onClose={() => setSheet(null)} open={sheet !== null} title={ui.when}>
        <div className="grid grid-cols-2 gap-2" data-block="tg-review-times">
          {TIMES.map(([id, days]) => (
            <Button className="h-12 rounded-xl" data-tg-review-time={id} key={id} onClick={() => move(days)} type="button" variant="secondary">{ui.days[id]}</Button>
          ))}
        </div>
      </TgMatterSheet>
    ),
  }
}
