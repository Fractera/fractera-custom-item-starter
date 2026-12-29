"use client"
// @part tool-person-clock — shows a person a running clock, asks whether the hour is theirs, lets them choose the clock of the place they are in (core step 1036-4; Roma, 2026-12-29, Telegram 5894, 5896: «начинаться он должен с
// того что показывает текущее серверное время … совпадает с вашим? И кнопка да совпадает либо кнопка изменить»; the screens 1–4 agreed in 5939). It knows no page: the address of its door, its words and where the thin line
// leads come from outside, and what a press means is said by the door. 🔒 The large hour is the SERVER'S and never the phone's: the phone's stands in the list, under its own name.
import { ClockAlert, Globe, Laptop, Smartphone, Tablet } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { fill, plural, unbroken } from "@/lib/words"
import { faceOf, hourOf, partedBy } from "../types/face.mjs"
import type { PersonClockUi, Wall, Wrong } from "../types/person-clock"
import { TgClock, TgClockKey, TgClockLine } from "./tg-clock.client"
import { TgZoneList } from "./tg-zone-list.client"
import { CLOCK_PLACE, type Seen, useMoment, usePersonClock } from "./use-person-clock.client"

/** The part of the list that scrolls: down to the foot of the screen once the clock has come to its top. */
const REST = "max(12rem, calc(100dvh - 19.5rem))"
/** The same under a sentence of alarm. */
const REST_LOW = "max(12rem, calc(100dvh - 25.5rem))"
const SIGN = { phone: Smartphone, tablet: Tablet, computer: Laptop }
export type Device = keyof typeof SIGN
export const signOf = (device: Device) => SIGN[device]
/** What they hold: a finger or a mouse, a phone or something larger. */
export const deviceNow = (): Device => (!window.matchMedia("(pointer: coarse)").matches ? "computer" : Math.min(window.screen.width, window.screen.height) < 600 ? "phone" : "tablet")

/** «Часы сервера отстают на 7 минут». */
function wrongWords(w: Wrong, device: Device, ui: PersonClockUi, lang: string): string {
  const { hours, minutes } = partedBy(w.by)
  const by = [hours ? plural(ui.hours, hours, lang) : null, minutes ? plural(ui.minutes, minutes, lang) : null].filter(Boolean).join(" ")
  return fill(w.whose === "server" ? (w.by > 0 ? ui.serverAhead : ui.serverBehind) : w.whose === "phone" ? (w.by > 0 ? ui.deviceAhead : ui.deviceBehind) : ui.apart, { by, of: ui[device].of })
}

type Got = ReturnType<typeof usePersonClock>
type Props = { door: string; lang: string; settings: string; ui: PersonClockUi }

export function PersonClock({ door, lang, settings, ui }: Props) {
  const c = usePersonClock(door)
  if (!c.seen) {
    if (c.silent) return null
    return (
      <div aria-hidden className="h-[13.875rem] rounded-xl bg-(--tg-card) [:root[data-tg-clock=line]_&]:h-12 [:root[data-tg-clock=moved]_&]:h-[22.375rem] [:root[data-tg-clock=none]_&]:hidden" data-block="tg-clock-wait">
        <script dangerouslySetInnerHTML={{ __html: CLOCK_PLACE }} />
      </div>
    )
  }
  if (c.seen.ask || c.seen.moved) return <Asked c={c} lang={lang} seen={c.seen} ui={ui} />
  return c.seen.today ? <Kept lang={lang} seen={c.seen} settings={settings} ui={ui} /> : null
}

function Kept({ seen, lang, settings, ui }: { seen: Seen; lang: string; settings: string; ui: PersonClockUi }) {
  const now = useMoment(seen)
  return <TgClockLine href={settings} text={fill(ui.kept, { city: seen.city, time: faceOf(now, seen.off, lang).time })} />
}

/** The phone shows another hour than the one they said yes to: both stand on the keys, and the second answer is taken as it is. */
export function AskedTwice({ c, twice, now, device, ui }: { c: Got; twice: NonNullable<Got["twice"]>; now: number; device: Device; ui: PersonClockUi }) {
  const { phone, shown } = twice
  const key = (w: Wall, quiet: boolean) => <TgClockKey busy={c.busy === w.tz} disabled={c.busy !== null} hour={hourOf(now, w.off)} onClick={() => void c.confirm(w, true)} quiet={quiet}>{w.city}</TgClockKey>
  return (
    <TgClock alarm={{ sign: SIGN[device], text: fill(ui.differs, { On: ui[device].On, there: hourOf(now, phone.off), said: hourOf(now, shown.off) }) }} note={c.failed ? ui.failed : null} question={ui.really}>
      {key(phone, false)}
      {key(shown, true)}
    </TgClock>
  )
}

/** The question itself, on the home and in the settings alike: nobody has said whose hour it is yet. On the home it comes back when they were seen where another clock goes (1036-6): that clock stands on it, under «yesterday
 *  there, today here», with one quiet key to live on by the former one. A clock taken from the list is asked about as the first one was. */
export function Asked({ c, seen, lang, ui }: { c: Got; seen: Seen; lang: string; ui: PersonClockUi }) {
  const now = useMoment(seen), minute = now - (now % 60_000)
  const [device] = useState(deviceNow)
  const [open, setOpen] = useState(false)
  const top = useRef<HTMLElement>(null), yes = useRef<HTMLButtonElement>(null)
  const { choose, askWorld } = c
  const pick = useCallback((wall: Wall) => { choose(wall); setOpen(false); yes.current?.focus({ preventScroll: true }) }, [choose])
  const note = c.failed ? ui.failed : null

  if (c.twice) return <AskedTwice c={c} device={device} now={now} twice={c.twice} ui={ui} />

  const moved = c.chosen ? null : seen.moved, wall: Wall = c.chosen ?? seen.moved ?? seen, named = Boolean(c.chosen || moved)
  const turn = (to: boolean) => {
    setOpen(to)
    if (!to) return
    askWorld()
    // the clock goes to the top of the screen, the list takes the rest of it
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }))
  }
  return (
    <Collapsible data-block="vtacc" asChild onOpenChange={turn} open={open}>
      <TgClock
        alarm={moved ? { sign: Globe, text: unbroken(fill(moved.yesterday ? ui.moved : ui.movedNow, { was: moved.was.city, city: moved.city })) } : c.wrong ? { sign: ClockAlert, text: wrongWords(c.wrong, device, ui, lang) } : null}
        below={
          <CollapsibleContent data-block="uo7o8" className="-mx-4 mt-3.5 -mb-4 border-border border-t">
            <TgZoneList height={moved ? REST_LOW : REST} label={ui.world} mine={seen.moved ? ui.card.current : ui.mine} minute={minute} onPick={pick} sign={SIGN[device]} word={ui[device].on} world={c.world} />
          </CollapsibleContent>
        }
        city={named ? wall.city : null}
        face={faceOf(now, wall.off, lang)}
        foot={moved && !open ? <TgClockKey bare busy={c.busy === moved.was.tz} disabled={c.busy !== null} onClick={() => void c.confirm(moved.was, true)}>{fill(ui.stay, { by: moved.was.by })}</TgClockKey> : null}
        label={named ? null : ui.server}
        note={note}
        question={c.chosen ? ui.nowSame : ui.same}
        ref={top}
      >
        <TgClockKey busy={c.busy === wall.tz} disabled={c.busy !== null} onClick={() => void c.confirm(wall)} ref={yes}>{ui.yes}</TgClockKey>
        <CollapsibleTrigger asChild><TgClockKey disabled={c.busy !== null} quiet>{ui.change}</TgClockKey></CollapsibleTrigger>
      </TgClock>
    </Collapsible>
  )
}
