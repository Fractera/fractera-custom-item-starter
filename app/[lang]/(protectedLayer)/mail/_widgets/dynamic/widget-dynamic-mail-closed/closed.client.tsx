"use client"
// @local — whose letters are not read (core step 1015, the agreed screen 47): code drops them before the model sees a word. A switch opens a sender back on any day; one more is added by an address, a domain or a folder of Gmail.
import { useCallback, useEffect, useState } from "react"
import { TG_SETTING, TgTurn, TgWay } from "@/components/tg/tg-settings.client"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useClock } from "@/lib/clock.client"
import { actMail, askMail } from "@/lib/mail/door.client"
import type { Closed } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { fill } from "@/lib/words"
import { MailGone } from "../../../_components/mail-gone.client"
import type { MailWords } from "../../../_libs/words.i18n"

const FIELD = "h-12 rounded-xl text-base placeholder:opacity-50 md:text-base", BIG = "h-12 flex-1 rounded-[13px] font-semibold text-[length:var(--fs-body)]"

export function ClosedList({ lang, words: w }: { lang: string; words: MailWords }) {
  const [list, setList] = useState<Closed[] | null | "wait">("wait"), [absent, setAbsent] = useState(false)
  const [moving, setMoving] = useState<string | null>(null), [note, setNote] = useState("")
  const [adding, setAdding] = useState(false), [value, setValue] = useState(""), [name, setName] = useState("")
  const clock = useClock(), c = w.closed
  const load = useCallback(async () => { const r = await askMail<{ list: Closed[]; here?: boolean }>(lang, "closed=1", { fresh: true }); setAbsent(r?.here === false); setList(r?.list ?? null) }, [lang])
  useEffect(() => { void load() }, [load])

  if (list === "wait") return <div aria-busy="true" className="px-3 pt-3.5" data-block="mail-closed-wait"><Skeleton className="h-44 rounded-xl" /></div>
  if (!list) return <MailGone absent={absent} onAgain={() => { setList("wait"); void load() }} words={w} />
  const day = (at: number) => clock.say(at * 1000, lang, { day: "numeric", month: "short" }).replace(".", "")
  const turn = async (one: Closed, on: boolean) => {
    setNote("")
    setMoving(one.id)
    const r = await actMail<{ list: Closed[] }>(lang, { do: "switch", id: one.id, on })
    setMoving(null)
    if (r.ok && r.list) setList(r.list); else setNote(r.why ?? w.box.failed)
  }
  const add = async () => {
    setNote("")
    setMoving("new")
    const r = await actMail<{ list: Closed[] }>(lang, { do: "close", value: value.trim(), ...(name.trim() ? { name: name.trim() } : {}) })
    setMoving(null)
    if (!r.ok || !r.list) { setNote(r.error === "bad_input" ? c.bad : r.why ?? w.box.failed); return }
    setList(r.list); setAdding(false); setValue(""); setName("")
  }
  const said = note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="mail-closed-note" role="alert">{note}</p> : null
  return (
    <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-closed-list">
      {list.length ? (
        <ul className={cn(TG_SETTING, "px-3.5")} data-block="mail-closed-rows">
          {list.map((one, i) => (
            <li className={cn("py-3", i > 0 && "border-border border-t")} data-block="mail-closed-row" data-kind={one.kind} key={one.id}>
              <TgTurn
                disabled={moving !== null}
                media={<span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-(--tg-tile-gray) font-semibold text-(--tg-tile-fg)">{(one.name ?? one.value).replace(/^@/, "").charAt(0).toUpperCase()}</span>}
                on={one.on}
                onTurn={(v) => void turn(one, v)}
                sub={one.on ? fill(c.by, { day: day(one.closedAt) }) : null}
                text={one.kind === "folder" ? `${one.value} · ${c.folder}` : one.value}
                title={one.name ?? one.value}
              />
            </li>
          ))}
        </ul>
      ) : <p className={cn(TG_SETTING, "px-3.5 py-3.5 text-[length:var(--fs-small)] text-muted-foreground")} data-block="mail-closed-none">{c.empty}</p>}
      {adding ? null : said}
      <TgWay onPress={() => { setNote(""); setAdding(true) }} title={c.add} />
      <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mlcl1">{c.note}</p>
      <Sheet onOpenChange={setAdding} open={adding}>
        <SheetContent aria-describedby={undefined} className="gap-0 rounded-t-[22px] px-[18px] pt-2.5 pb-7" data-block="mail-closed-sheet" showCloseButton={false} side="bottom">
          <span aria-hidden className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-border" />
          <SheetTitle className="mb-3 font-bold text-[length:var(--fs-h3)] leading-tight">{c.add}</SheetTitle>
          <form className="flex flex-col gap-4" data-block="mail-closed-form" onSubmit={(e) => { e.preventDefault(); if (value.trim() && !moving) void add() }}>
            <FieldGroup className="gap-3" data-block="mlcl2">
              <Field data-block="mlcl3"><FieldLabel htmlFor="mail-closed-value">{c.value}</FieldLabel><Input autoCapitalize="none" autoCorrect="off" className={FIELD} id="mail-closed-value" maxLength={200} onChange={(e) => setValue(e.target.value)} placeholder={c.valueHint} spellCheck={false} value={value} /></Field>
              <Field data-block="mlcl4"><FieldLabel htmlFor="mail-closed-name">{c.name}</FieldLabel><Input className={FIELD} id="mail-closed-name" maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={c.nameHint} value={name} /></Field>
            </FieldGroup>
            {said}
            <div className="flex gap-2" data-block="mail-closed-acts"><Button className={BIG} onClick={() => setAdding(false)} type="button" variant="secondary">{c.cancel}</Button><Button className={BIG} disabled={!value.trim() || moving !== null} type="submit">{c.save}</Button></div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
