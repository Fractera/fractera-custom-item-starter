"use client"
// @local — the mail of a day with its two sides (core step 1015, the agreed screens 7, 8 and 10; Roma, 2026-12-26, Telegram 4750, 4764): «Письма» to look at, «Чат» to say what to do with them. One head for both — where the person is, the
// menu of the mail behind ☰, the calendar of days from the first one the mail knows until today. No box yet — the connection opens; the mail that cannot be read now says why above its letters.
import { FileText, Menu, MessageCircle } from "lucide-react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { TgDayActs } from "@/components/tg/tg-day-pick.client"
import { type TgSideTab, TgSidesHead } from "@/components/tg/tg-sides.client"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useClock } from "@/lib/clock.client"
import { dayLine } from "@/lib/day-words.mjs"
import { askMail } from "@/lib/mail/door.client"
import { type MailDay, stepOf } from "@/lib/mail/face"
import { MailGone } from "../../../_components/mail-gone.client"
import { useMail } from "../../../_components/use-mail.client"
import type { MailWords } from "../../../_libs/words.i18n"
import { DayLetters } from "./letters.client"
import type { TalkUi } from "./talk.i18n"
import { DayWait } from "./wait"

const MailTalk = dynamic(() => import("./talk.client").then((m) => m.MailTalk), { ssr: false, loading: () => <DayWait /> })
type Side = "chat" | "letters"
const DAY = /^\d{4}-\d{2}-\d{2}$/
/** What the address asked for at the opening: `?side=chat` — from the connection and from the bot, `?day=…` — another day. Read once, then the address forgets it. */
const asked = (name: string) => new URLSearchParams(window.location.search).get(name)

export function MailDayScreen({ lang, words: w, talk }: { lang: string; words: MailWords; talk: TalkUi }) {
  const today = useClock().today()
  const { state, setState, load } = useMail(lang)
  const [side, setSide] = useState<Side>(() => (asked("side") === "chat" ? "chat" : "letters"))
  // the day they chose; none — today, and today again after their midnight, as in the Mini App (`useTgDay`): a window left open overnight stood on yesterday
  const [chosen, choose] = useState<string | null>(() => { const d = asked("day"); return d && DAY.test(d) && d < today ? d : null })
  const day = chosen ?? today
  const [got, setGot] = useState<Record<string, MailDay | null>>({})
  const router = useRouter(), base = `/${lang}/mail`
  useEffect(() => { const url = new URL(window.location.href); for (const k of ["side", "day"]) url.searchParams.delete(k); window.history.replaceState(window.history.state, "", url) }, [])

  const step = state === "wait" ? "wait" : stepOf(state)
  // «no box» is asked once more before it leads away: the first answer may be seconds old, from before the sign-in (✗ 26 Dec 2026, on the bench: a box just connected sent the person back to connect it)
  useEffect(() => { if (step === "connect") void load().then((s) => { if (stepOf(s) === "connect") router.replace(`${base}/connect`) }) }, [step, base, router, load])
  const read = useCallback(async (fresh = true) => { const d = await askMail<MailDay>(lang, `day=${day}`, { fresh }); setGot((g) => ({ ...g, [day]: d?.waiting ? d : null })) }, [lang, day])
  useEffect(() => {
    if (step !== "day") return
    void read(false)
    const back = () => { if (document.visibilityState === "visible") void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [step, read])
  // the first pass goes on: its number moves on the open screen, and with its end the letters are here
  const reading = step === "day" && state !== "wait" && state?.state === "first_pass"
  useEffect(() => {
    if (!reading) return
    let over = false
    const t = setInterval(() => { if (!document.hidden && !over) void load().then((s) => { if (!over && s?.state !== "first_pass") void read() }) }, 4000)
    return () => { over = true; clearInterval(t) }
  }, [reading, load, read])

  if (step === "wait" || step === "connect") return <DayWait whole />
  const known = state !== "wait" && state?.here ? state : null, data = got[day]
  const sides: TgSideTab<Side>[] = [{ key: "chat", label: w.sides.chat, Icon: MessageCircle }, { key: "letters", label: w.sides.letters, Icon: FileText }]
  const turn = (s: Side) => { setSide(s); window.scrollTo({ top: 0 }); if (s === "letters") void read() }
  const ways = [{ label: w.letters.topics, href: `${base}/topics` }, { label: w.box.title, href: `${base}/box` }, { label: w.home, href: `/${lang}/tg` }]
  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button aria-label={w.menu} className="size-11 shrink-0 rounded-none" size="icon" type="button" variant="ghost"><Menu aria-hidden className="size-5" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">{ways.map((x) => <DropdownMenuItem className="min-h-11 text-[length:var(--fs-body)]" key={x.href} onClick={() => router.push(x.href)}>{x.label}</DropdownMenuItem>)}</DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-day" data-day={day} data-side={side} data-tg-wallpaper={side === "chat" && known ? "" : undefined}>
      <TgSidesHead
        acts={known ? <TgDayActs day={day} from={known.first?.since ?? null} lang={lang} onPick={(d) => choose(d === today ? null : d)} planned={[]} till={today} today={today} words={w.day} /> : null}
        crumb={w.title}
        label={w.sides.label}
        menu={menu}
        onChange={turn}
        sides={known ? sides : []}
        title={day === today ? w.today : dayLine(day, today, lang)}
        value={side}
      />
      {!known ? <MailGone absent={state !== "wait" && state?.here === false} onAgain={() => { setState("wait"); void load() }} words={w} />
        : side === "chat" ? <MailTalk data={data ?? null} day={day} key={day} lang={lang} onLetters={() => turn("letters")} onSettings={() => void load()} onToday={() => choose(null)} state={known} talk={talk} today={today} words={w} />
        : <DayLetters data={data} day={day} lang={lang} onAgain={() => void read()} state={known} today={today} words={w} />}
    </div>
  )
}
