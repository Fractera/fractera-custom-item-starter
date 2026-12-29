"use client"
// @local — the clock in the settings, of the tool `tool-person-clock` (core step 1036-5; Roma, 2026-12-29, Telegram 5900: «на вкладке настройка оставь карточку где-нибудь внизу: ваше текущее время продолжаю тикать … инструмент в
// настройках позволит легко переключить часовой пояс»; the screens 5–7 agreed in 5939). The door that never goes away: the same clock, smaller, running; «Изменить» opens the clocks of the world under it; a clock taken says what
// follows before anything is written, and the same as done after «Да, совпадает». Until the first yes the question of the home stands here too.
import { CalendarClock, Check, type LucideIcon, Repeat } from "lucide-react"
import { type ReactNode, useCallback, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Skeleton } from "@/components/ui/skeleton"
import { fill, plural } from "@/lib/words"
import { faceOf } from "../types/face.mjs"
import type { Change, PersonClockUi, Wall } from "../types/person-clock"
import { Asked, AskedTwice, deviceNow, signOf } from "./person-clock.client"
import { TgClockKey } from "./tg-clock.client"
import { TgZoneList } from "./tg-zone-list.client"
import { type Seen, useMoment, usePersonClock } from "./use-person-clock.client"

/** The part of the list that scrolls: six clocks of it, fewer on a low screen. */
const REST = "min(18rem, max(12rem, calc(100dvh - 21rem)))"
const FACT = "text-[length:calc(0.9375rem*var(--type-scale))] leading-5"
/** From edge to edge under the clock. */
const BELOW = "-mx-4 mt-3 border-border border-t"

/** A city never breaks at its hyphen: «Нью-Йорк». */
const whole = (city: string) => city.replaceAll("-", "\u2011")

/** Lines with their signs, a hairline between two: what follows a choice, or what was done. */
function Lines({ rows, sign, block }: { rows: { icon: LucideIcon; text: ReactNode }[]; sign: string; block: string }) {
  return (
    <ul className={BELOW} data-block={block}>
      {rows.map(({ icon: Icon, text }, i) => (
        <li className={`relative flex gap-2.5 px-4 py-2.5 ${FACT}${i ? " before:absolute before:top-0 before:right-0 before:left-11 before:h-px before:bg-border" : ""}`} data-block="tg-clock-line-row" key={i}>
          <Icon aria-hidden className={`mt-px size-[18px] shrink-0 ${sign}`} />
          <span className="min-w-0 flex-1 text-pretty">{text}</span>
        </li>
      ))}
    </ul>
  )
}

const doneRows = (d: Change, ui: PersonClockUi["card"], lang: string) => [
  { icon: Check, text: whole(fill(ui.goes, d)) },
  { icon: Check, text: d.repeats ? plural(ui.repeats, d.repeats, lang) : ui.repeatsNone },
  ...(d.left ? [{ icon: Check, text: whole(fill(plural(ui.left, d.left, lang), d)) }] : []),
]
const thenRows = (d: Change, ui: PersonClockUi["card"], lang: string) => [
  { icon: Repeat, text: whole(fill(d.repeats ? plural(ui.willRepeat, d.repeats, lang) : ui.willRepeatNone, d)) },
  ...(d.left ? [{ icon: CalendarClock, text: whole(fill(plural(ui.willStay, d.left, lang), d)) }] : []),
]

export function PersonClockCard({ door, lang, ui }: { door: string; lang: string; ui: PersonClockUi }) {
  const c = usePersonClock(door)
  if (!c.seen) return c.silent ? <p className="px-4 py-3.5 text-[length:var(--fs-small)] leading-5" data-block="tg-clock-card-silent">{ui.failed}</p> : <div aria-hidden className="h-[6.625rem]" data-block="tg-clock-card-wait" />
  return c.seen.ask ? <Asked c={c} lang={lang} seen={c.seen} ui={ui} /> : <Card data-block="nxia0" c={c} lang={lang} seen={c.seen} ui={ui} />
}

function Card({ c, seen, lang, ui }: { c: ReturnType<typeof usePersonClock>; seen: Seen; lang: string; ui: PersonClockUi }) {
  const now = useMoment(seen), minute = now - (now % 60_000), w = ui.card
  const [device] = useState(deviceNow)
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLElement>(null), yes = useRef<HTMLButtonElement>(null)
  const { choose, askWorld } = c
  const pick = useCallback((wall: Wall) => { choose(wall); setOpen(false); requestAnimationFrame(() => yes.current?.focus({ preventScroll: true })) }, [choose])
  if (c.twice) return <AskedTwice c={c} device={device} now={now} twice={c.twice} ui={ui} />

  const wall: Wall = c.chosen ?? seen, face = faceOf(now, wall.off, lang)
  const turn = (to: boolean) => {
    setOpen(to)
    if (!to) return
    askWorld()
    // the list ends where the screen ends, with what stands under it
    requestAnimationFrame(() => card.current?.scrollIntoView({ block: "end", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }))
  }
  return (
    <Collapsible asChild data-block="tgcc1" onOpenChange={turn} open={open}>
      <section className="overflow-hidden rounded-xl bg-(--tg-card) px-4 py-3 text-foreground [@media(min-height:40rem)]:scroll-mb-34" data-block="tg-clock-card" ref={card}>
        <div className="flex items-center gap-3" data-block="tg-clock-card-head">
          <div className="min-w-0 flex-1" data-block="tg-clock-card-hour">
            <p data-block="tcvda" className="font-medium text-[length:var(--fs-small)] leading-5">{c.chosen ? w.next : seen.confirmed ? w.yours : ui.server}</p>
            <p data-block="zufmv" aria-live="off" className="font-bold text-[length:calc(2.25rem*var(--type-scale))] leading-[1.167] tracking-[-0.02em] tabular-nums" role="timer">{face.time}<span className="font-normal">:{face.seconds}</span></p>
          </div>
          {seen.may && !c.chosen ? (
            <CollapsibleTrigger asChild>
              <Button className="h-10 shrink-0 rounded-[10px] border-0 px-3.5 font-semibold text-[length:calc(0.9375rem*var(--type-scale))]" type="button" variant="secondary">{ui.change}</Button>
            </CollapsibleTrigger>
          ) : null}
        </div>
        <p className="text-[length:var(--fs-small)] leading-5" data-block="tg-clock-card-day">{face.day} · {whole(wall.city)}</p>
        {c.done && !c.chosen && !open ? <div className="-mb-3" data-block="tg-clock-card-done" role="status"><Lines block="tg-clock-done" rows={doneRows(c.done, w, lang)} sign="text-[color-mix(in_oklab,var(--tg-tile-green)_72%,var(--foreground))]" /></div> : null}
        {c.chosen ? (
          <>
            {c.then === "wait" ? <div aria-busy className={`${BELOW} flex flex-col gap-5 px-4 py-2.5`} data-block="tg-clock-then-wait">{[78, 64].map((n) => <Skeleton className="h-5" data-block="tgcc2" key={n} style={{ width: `${n}%` }} />)}</div> : c.then ? <Lines block="tg-clock-then" rows={thenRows(c.then, w, lang)} sign="text-primary" /> : null}
            <div className={`${c.then ? "-mx-4 border-border border-t px-4 pt-2.5" : "mt-2"} pb-1 text-center`} data-block="tg-clock-card-ask">
              <p data-block="plaif" className="text-balance font-semibold text-[length:var(--fs-body-md)] leading-[1.412]">{ui.nowSame}</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5" data-block="tg-clock-card-keys">
                <TgClockKey busy={c.busy !== null} disabled={c.busy !== null} onClick={() => void c.confirm(wall)} ref={yes}>{ui.yes}</TgClockKey>
                <CollapsibleTrigger asChild><TgClockKey disabled={c.busy !== null} quiet>{ui.change}</TgClockKey></CollapsibleTrigger>
              </div>
              {c.failed ? <p className="mt-2 text-[length:var(--fs-small)] leading-5" data-block="tg-clock-card-note" role="alert">{ui.failed}</p> : null}
            </div>
          </>
        ) : null}
        <CollapsibleContent className={`${BELOW} -mb-3`} data-block="tgcc3">
          <TgZoneList height={REST} label={ui.world} mine={w.current} minute={minute} onPick={pick} sign={signOf(device)} word={ui[device].on} world={c.world} />
        </CollapsibleContent>
      </section>
    </Collapsible>
  )
}
