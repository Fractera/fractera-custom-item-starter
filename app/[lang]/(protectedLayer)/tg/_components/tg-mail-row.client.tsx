"use client"
// @local — the ways from the Mini App into the person's mail (core step 1015; Roma, 2026-12-26, Telegram 4761: no new button on the home, «сегодня почта, завтра Messenger»; 4764: the day's mail is the first row of «Дела»). `TgMailDay` —
// «Почта за сегодня», how many letters and how many wait; no box, or it was turned off — nothing stands there. `TgMailSetting` — the row of «Настройки»: is it connected, does it work.
// 🔒 The Mini App pays for the mail with this file alone: the screens live in the branch `mail/` and load when they are opened.
import { Mail } from "lucide-react"
import { startTransition, useEffect, useState } from "react"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { useClock } from "@/lib/clock.client"
import { askMail, readMail } from "@/lib/mail/door.client"
import { type MailDay, type MailState, reasonOf, stepOf } from "@/lib/mail/face"
import { fill, plural } from "../_libs/words"
import type { MailRowUi } from "./tg-mail-row.i18n"

const I = <Mail aria-hidden className="size-[18px]" />
/** The last line, numbers only: the row stands from the first frame of the next opening and nothing jumps. */
const KEPT = "tg-mail-day"
type Line = { day: string; hint: string }
const kept = (day: string): Line | null => { try { const l = JSON.parse(localStorage.getItem(KEPT) ?? "null") as Line | null; return l?.day === day ? l : null } catch { return null } }

function lineOf(s: MailState, d: MailDay | null, ui: MailRowUi, lang: string): string {
  const why = reasonOf(s)
  if (why) return why.title
  if (s.state === "first_pass" && s.first) return fill(ui.reading, { done: s.first.done, total: s.first.total })
  if (!d) return s.box?.address ?? ui.hint
  const n = plural(ui.letters, d.letters, lang), k = d.waiting.length + (d.more?.waiting ?? 0)
  return k ? fill(ui.waits, { n, k }) : d.letters ? fill(ui.nobody, { n }) : ui.none
}

export function TgMailDay({ lang, ui }: { lang: string; ui: MailRowUi }) {
  const today = useClock().today(), [line, setLine] = useState<Line | null>(() => kept(today))
  useEffect(() => {
    let gone = false
    const read = async (fresh: boolean) => {
      const s = await readMail(lang, fresh), on = stepOf(s) === "day" && s?.settings?.on !== false
      const d = on && s?.state !== "first_pass" ? await askMail<MailDay>(lang, `day=${today}`, { fresh }) : null
      if (gone || !s) return // silent this minute: what stood there stands
      const next = on ? { day: today, hint: lineOf(s, d?.waiting ? d : null, ui, lang) } : null
      startTransition(() => setLine(next))
      try { if (next) localStorage.setItem(KEPT, JSON.stringify(next)); else localStorage.removeItem(KEPT) } catch { /* no storage */ }
    }
    void read(false)
    const back = () => { if (document.visibilityState === "visible") void read(true) }
    document.addEventListener("visibilitychange", back)
    return () => { gone = true; document.removeEventListener("visibilitychange", back) }
  }, [lang, today, ui])
  if (!line) return null
  return <TgGroup><TgRowView hint={line.hint} href={`/${lang}/mail`} media={I} title={ui.day} tone="blue" /></TgGroup>
}

export function TgMailSetting({ lang, ui }: { lang: string; ui: MailRowUi }) {
  const [now, setNow] = useState<{ hint: string; href: string }>({ hint: ui.hint, href: `/${lang}/mail/box` })
  useEffect(() => {
    let gone = false
    void readMail(lang).then((s) => {
      if (gone || !s) return
      // a node without «Почта» keeps the older screen: the box letters are only sent from (1011-7)
      if (!s.here) return setNow({ hint: ui.connect, href: `/${lang}/tg/mail` })
      const step = stepOf(s)
      setNow(step === "connect" ? { hint: ui.connect, href: `/${lang}/mail/connect` } : { hint: s.settings?.on === false ? ui.off : reasonOf(s)?.title ?? s.box?.address ?? ui.hint, href: `/${lang}/mail/box` })
    })
    return () => { gone = true }
  }, [lang, ui])
  return <TgRowView divided hint={now.hint} href={now.href} media={I} title={ui.settings} tone="blue" />
}
