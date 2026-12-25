"use client"
// @local — «Выполнить» asks first (core step 1011-15; Roma, 2026-12-25, Telegram 4506: «нажатие на эту кнопку пусть раскрывает вниз эту форму и требует нажатия кнопки подтверждения»): one touch closed a
// meeting of tomorrow. The form says for when the thing is and what the hour is now; a closed one opens the same form, and it is brought back there. «План», «Дела», «Карта дня» and both sheets of paper wear it.
// 🔒 A word of the past stands only on what is closed. Bound to the /tg branch.

import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { isoOf } from "@/lib/day-words.mjs"
import { fill } from "../_libs/words"
import type { DoneUi } from "./tg-done-form.i18n"

/** The hour a thing is meant for: a moment, or a day alone (`hour` false), or nothing said of it. */
export type DoneWhen = { at: Date; hour: boolean } | null

const dayIn = (d: Date, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(d)
const hourIn = (d: Date, lang: string) => new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d)
const whole = (d: Date, lang: string, hour = true) => (hour ? `${dayIn(d, lang)}, ${hourIn(d, lang)}` : dayIn(d, lang))

/** «Выполнено 04:44»; closed on another day — «Выполнено 24 дек.»; not known when — the word alone. `at` — unix seconds. */
export function doneWords(at: number | null | undefined, lang: string, ui: DoneUi): string {
  if (!at) return ui.done
  const d = new Date(at * 1000)
  return fill(ui.doneAt, { t: isoOf(d) === isoOf(new Date()) ? hourIn(d, lang) : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" }).format(d) })
}

export function TgDoneForm({ when, done, doneAt, lang, ui, busy, error, onYes, onNo }: { when: DoneWhen; done: boolean; doneAt?: number | null; lang: string; ui: DoneUi; busy: boolean; error?: string | null; onYes: () => void; onNo: () => void }) {
  const box = useRef<HTMLDivElement | null>(null)
  useEffect(() => { box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }) }, [])
  const now = whole(new Date(), lang)
  const line = done ? (doneAt ? fill(ui.did, { t: whole(new Date(doneAt * 1000), lang) }) : null) : when ? fill(ui.when, { at: whole(when.at, lang, when.hour), now }) : fill(ui.only, { now })
  return (
    <div aria-label={done ? ui.undo : ui.ask} className="flex w-full flex-col gap-3 rounded-xl bg-muted p-3" data-block="tg-done-form" data-done={done || undefined} ref={box} role="group">
      <div className="flex flex-col gap-1" data-block="tg-done-form-words">
        <p className="font-semibold text-[length:var(--fs-body)] leading-snug" data-block="df1ask">{done ? ui.undo : ui.ask}</p>
        {line ? <p className="text-pretty text-[length:var(--fs-small)] leading-snug tabular-nums" data-block="df2when">{line}</p> : null}
        {error ? <p className="text-[length:var(--fs-small)] text-destructive" data-block="df3err" role="alert">{error}</p> : null}
      </div>
      <div className="flex flex-col gap-2" data-block="tg-done-form-keys">
        <Button className="h-11 w-full" disabled={busy} onClick={onYes}>{busy ? <Spinner className="size-4" /> : null}{done ? ui.back : ui.yes}</Button>
        <Button className="h-11 w-full" disabled={busy} onClick={onNo} variant="outline">{ui.no}</Button>
      </div>
    </div>
  )
}
