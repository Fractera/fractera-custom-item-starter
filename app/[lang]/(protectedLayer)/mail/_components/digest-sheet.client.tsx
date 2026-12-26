"use client"
// @local — the hour of the morning digest (core step 1015, the button «Когда присылать сводку» of the agreed screen 7 and the switch of 46): a sheet with four hours and «Не присылать». The hour is kept by «Почта» itself.
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { actMail } from "@/lib/mail/door.client"
import type { MailSettings } from "@/lib/mail/face"
import type { MailWords } from "../_libs/words.i18n"

const HOURS = ["07:00", "08:00", "09:00", "10:00"]

export function DigestSheet({ open, onOpenChange, lang, settings, words: w, onSaved }: { open: boolean; onOpenChange: (v: boolean) => void; lang: string; settings: MailSettings; words: MailWords; onSaved: () => void }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState("")
  const pick = async (on: boolean, at: string) => {
    setBusy(true)
    setNote("")
    const r = await actMail(lang, { do: "set", digest: { on, at } })
    setBusy(false)
    if (!r.ok) { setNote(r.why ?? w.box.failed); return }
    onSaved()
    onOpenChange(false)
  }
  const now = settings.digest
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="gap-0 rounded-t-[22px] px-[18px] pt-2.5 pb-7" data-block="mail-digest-sheet" showCloseButton={false} side="bottom">
        <span aria-hidden className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-border" />
        <SheetTitle className="font-bold text-[length:var(--fs-h3)] leading-tight">{w.digest.title}</SheetTitle>
        <SheetDescription className="mt-1 mb-3.5 text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug">{w.digest.text}</SheetDescription>
        <div className="grid grid-cols-4 gap-2" data-block="mail-digest-hours">
          {HOURS.map((h) => <Button aria-pressed={now.on && now.at === h} className="h-12 rounded-[13px] text-[length:var(--fs-body)] tabular-nums" disabled={busy} key={h} onClick={() => void pick(true, h)} type="button" variant={now.on && now.at === h ? "default" : "secondary"}>{h}</Button>)}
        </div>
        <Button aria-pressed={!now.on} className="mt-2 h-12 rounded-[13px] text-[length:var(--fs-body)]" disabled={busy} onClick={() => void pick(false, now.at)} type="button" variant={now.on ? "secondary" : "default"}>{w.digest.off}</Button>
        {note ? <p className="mt-3 text-[length:var(--fs-small)] text-destructive" data-block="mldg1" role="alert">{note}</p> : settings.notYet?.includes("digest") ? <p className="mt-3 text-pretty text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mldg2">{w.digest.soon}</p> : null}
      </SheetContent>
    </Sheet>
  )
}
