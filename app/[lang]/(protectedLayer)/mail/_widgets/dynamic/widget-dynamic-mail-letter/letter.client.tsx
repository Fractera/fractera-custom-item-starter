"use client"
// @local — one letter (core step 1015, the agreed screen 9): the gist in the person's language, the sender's own text as it is, four things to do with it. The text is read from the box at this minute and kept nowhere. Links in it are
// words, not links: «Почта» opens none. What has no code behind it yet says «скоро».
import { Ban, CalendarPlus, FileBox, Send } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgGroup } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { isoOf } from "@/lib/day-words.mjs"
import { actMail, mailDoor } from "@/lib/mail/door.client"
import { hourOf, type Letter } from "@/lib/mail/face"
import { fill } from "@/lib/words"
import { MailGone } from "../../../_components/mail-gone.client"
import type { MailWords } from "../../../_libs/words.i18n"
import { LetterReminder } from "./reminder.client"

type Text = { id: string; mine: boolean; from: string | null; address: string | null; at: number; text: string; cut?: boolean; files?: string[]; spam?: boolean }
type Got = { ok?: boolean; here?: boolean; error?: string; why?: string; card?: Letter; letters?: Text[]; remind?: string }
const I = "size-[18px]"

export function LetterScreen({ lang, id, words: w }: { lang: string; id: string; words: MailWords }) {
  const [got, setGot] = useState<Got | null | "wait">("wait"), [said, setSaid] = useState(""), [busy, setBusy] = useState(false)
  const l = w.letter, router = useRouter()
  const read = useCallback(async () => {
    setGot("wait")
    try { const r = await fetch(`${mailDoor(lang)}?letter=${encodeURIComponent(id)}`, { cache: "no-store" }); setGot((await r.json().catch(() => null)) as Got | null) } catch { setGot(null) }
  }, [lang, id])
  useEffect(() => { void read() }, [read])

  const card = got !== "wait" ? got?.card : undefined
  const head = <TgBranchHead back={{ href: `/${lang}/mail`, label: l.back }} line={card?.address ?? ""} plain title={card?.who ?? card?.address ?? "…"} />
  // it stands in one place whatever the letter does: read, still being read, not in the box any more
  const reminder = <div className="px-3 pt-3.5 empty:hidden" data-block="mllt5" key="reminder"><LetterReminder id={id} lang={lang} stands={got !== "wait" ? got?.remind ?? null : null} words={l.remind} /></div>
  if (got === "wait") return <div aria-busy="true" className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-letter-wait">{head}{reminder}<div className="flex flex-col gap-6 px-3 pt-3.5" data-block="mllt0"><Skeleton className="h-56 rounded-xl" /><Skeleton className="h-60 rounded-xl" /></div></div>
  if (!got?.ok || !card || !got.letters) return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-letter-none">
      {head}
      {reminder}
      {got?.error && got.error !== "silent" ? <p className="px-6 pt-10 text-center text-[length:var(--fs-body)]" data-block="mllt1" role="alert">{got.error === "closed" ? l.closed : got.why ?? l.gone}</p> : <MailGone absent={got?.here === false} onAgain={() => void read()} words={w} />}
    </div>
  )
  const today = isoOf(new Date()), [last, ...older] = [...got.letters].sort((a, b) => b.at - a.at)
  const when = (at: number) => { const d = new Date(at * 1000), t = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit" }).format(d); return isoOf(d) === today ? fill(l.todayAt, { t }) : `${hourOf(at, today, lang)}, ${t}` }
  const quiet = async () => {
    setBusy(true)
    const r = await actMail(lang, { do: "mark", id: card.id, state: "know", remember: "sender" })
    setBusy(false)
    setSaid(r.ok ? l.quietDone : r.why ?? w.box.failed)
    if (r.ok) setGot({ ...got, card: { ...card, state: "know" } })
  }
  // «Ответить»: the chat of today asks what to say, the letter goes along
  const reply = async () => {
    setBusy(true)
    const r = await fetch(`/${lang}/mail/api/talk`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ day: today, reply: card.id }) }).then((x) => x.json() as Promise<{ ok: boolean }>).catch(() => null)
    if (r?.ok) return router.push(`/${lang}/mail?side=chat`)
    setBusy(false)
    setSaid(w.box.failed)
  }
  const row = (name: string, value: string) => <div className="flex gap-3" data-block="mail-letter-row" key={name}><dt data-block="yyii9" className="w-14 shrink-0 text-muted-foreground">{name}</dt><dd data-block="bdvsz" className="min-w-0 break-words">{value}</dd></div>
  // the line of an act goes on two lines when it must: it says what will happen
  const under = (words: string) => <span className="text-pretty text-[length:var(--fs-small)] text-muted-foreground leading-snug">{words}</span>
  const body = (t: Text) => (
    <div className="flex flex-col gap-2.5 rounded-xl bg-[var(--tg-page)] px-3.5 py-3 text-[length:var(--fs-small)] leading-snug" data-block="mail-letter-text" key={t.id}>
      <dl className="flex flex-col gap-1 border-border border-b pb-2.5" data-block="mail-letter-facts">{row(l.from, t.mine ? l.mine : t.from || t.address || "—")}{row(l.when, when(t.at))}{t.files?.length ? row(l.files, t.files.join(", ")) : null}</dl>
      <p className="select-text whitespace-pre-wrap break-words" data-block="mllt2">{t.text}</p>
      {t.cut ? <p className="text-muted-foreground" data-block="mllt3">{l.cut}</p> : null}
    </div>
  )
  return (
    <div className="flex min-h-dvh flex-col pb-10" data-app-column="" data-block="mail-letter" data-state={card.state}>
      {head}
      {reminder}
      <div className="flex flex-col gap-6 px-3 pt-3.5" data-block="mail-letter-body">
        <section className="flex flex-col gap-3 rounded-xl bg-[var(--tg-card)] p-3.5" data-block="mail-letter-card">
          <p className="flex items-start gap-2 text-balance font-semibold text-[length:var(--fs-lead)] leading-snug" data-block="mail-letter-gist"><span className="min-w-0 flex-1">{card.line ?? card.who}</span>{last.spam ? <Badge data-block="mllt4" variant="secondary">{l.spam}</Badge> : null}</p>
          {body(last)}
        </section>
        <TgGroup foot={said ? <p className="px-4 text-[length:var(--fs-small)]" data-block="mail-letter-said" role="status">{said}</p> : null} title={l.what}>
          <TgRowView media={<Send aria-hidden className={I} />} onPress={() => { if (!busy) void reply() }} title={l.reply.title} tone="blue">{under(l.reply.text)}</TgRowView>
          <TgRowView divided media={<CalendarPlus aria-hidden className={I} />} soon={l.soon} title={l.plan.title} tone="indigo">{under(l.plan.text)}</TgRowView>
          <TgRowView divided media={<FileBox aria-hidden className={I} />} soon={l.soon} title={l.matter.title} tone="orange">{under(l.matter.text)}</TgRowView>
          <TgRowView divided hint={l.quiet.text} media={<Ban aria-hidden className={I} />} onPress={() => { if (!busy) void quiet() }} pressed={card.state === "know" || card.state === "noise"} title={l.quiet.title} tone="gray" />
        </TgGroup>
        {older.length ? <TgGroup title={l.earlier}><div className="flex flex-col gap-2 p-2" data-block="mail-letter-older">{older.map(body)}</div></TgGroup> : null}
      </div>
    </div>
  )
}
