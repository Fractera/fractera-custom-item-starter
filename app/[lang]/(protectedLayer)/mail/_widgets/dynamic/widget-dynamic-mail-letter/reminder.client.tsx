"use client"
// @local — «Напомнить вечером» on the letter it belongs to (core step 1015, the agreed screen 21, its third mark: «Напомнит один раз»). The key of the bot opens the letter with `?remind=1`: the reminder is set at once and this strip
// says when, above the letter that is still being read; «Не надо» takes it back. A letter opened another way shows the strip only while a reminder of it stands. Bound to this widget.
import { useCallback, useEffect, useRef, useState } from "react"
import { TgStateLine } from "@/components/tg/tg-state-line"
import { Button } from "@/components/ui/button"
import { actMail } from "@/lib/mail/door.client"
import type { MailWords } from "../../../_libs/words.i18n"

type State = "none" | "busy" | "on" | "off" | "failed"
const DOT = { none: "gray", busy: "gray", on: "green", off: "gray", failed: "orange" } as const

/** `stands` — the words of a reminder that is in the calendar already, as the letter's door says them. */
export function LetterReminder({ lang, id, stands, words: w }: { lang: string; id: string; stands: string | null; words: MailWords["letter"]["remind"] }) {
  const [state, setState] = useState<State>("none"), [when, setWhen] = useState("")
  const pressed = useRef(false)
  const turn = useCallback(async (on: boolean) => {
    setState("busy")
    const r = await actMail<{ when: string | null }>(lang, { do: on ? "remind" : "unremind", id })
    if (r.ok && on) setWhen(r.when ?? "")
    setState(!r.ok ? "failed" : on ? "on" : "off")
  }, [lang, id])
  useEffect(() => {
    const at = new URL(window.location.href)
    if (pressed.current || at.searchParams.get("remind") !== "1") return
    pressed.current = true
    // the press is done once: the page read again, or come back to, sets nothing
    at.searchParams.delete("remind")
    window.history.replaceState(window.history.state, "", at)
    void turn(true)
  }, [turn])

  const now: State = state === "none" && stands ? "on" : state
  if (now === "none") return null
  const said = { busy: { title: w.busy, text: w.on }, on: { title: when || stands || w.on, text: w.on }, off: w.off, failed: w.failed }[now]
  return (
    <section aria-live="polite" className="flex min-h-[4.25rem] items-center gap-3 rounded-xl bg-[var(--tg-card)] px-3.5 py-3" data-block="mail-letter-reminder" data-state={now}>
      <TgStateLine busy={now === "busy"} dot={DOT[now]} text={said.text} title={said.title} />
      {now === "busy" ? null : <Button className="h-10 shrink-0 rounded-[11px] px-3.5 text-[length:var(--fs-small)]" onClick={() => void turn(now !== "on")} type="button" variant="secondary">{now === "on" ? w.stop : now === "off" ? w.again : w.retry}</Button>}
    </section>
  )
}
