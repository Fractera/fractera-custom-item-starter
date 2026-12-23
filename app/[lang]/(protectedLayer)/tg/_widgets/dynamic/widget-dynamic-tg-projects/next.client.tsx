"use client"
// @local — the next contact's two buttons of a matter in the Mini App's Projects (node step 917-8; the card Roma approved, Telegram 4004,
// its look asked again in 4056): «Другое время» opens a small window of quick minutes or the person's own, on their own clock; «Не
// напоминать» makes the matter quiet. Both press the door `tg/api/next`, whose rule is the agent's command's (lib/projects/next.mjs);
// the press stays in the matter as its decided step. Bound to this widget: `useNextContact` gives the tool its buttons and the window.

import { useRouter } from "next/navigation"
import { useCallback, useMemo, useState } from "react"
import type { TimelineNextAction } from "@/_tools/thread-timeline/client/timeline-next"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { TreeUi } from "./ui.i18n"

type Ui = TreeUi["contact"]
type Quick = keyof Ui["soon"]
type Choice = Quick | "own"

const atHour = (d: Date, days: number, h: number) => { const x = new Date(d); x.setDate(x.getDate() + days); x.setHours(h, 0, 0, 0); return x }

/** The quick minutes from now on the person's own clock; «tonight at 19:00» only while it is before 18:00. */
export function quickMinutes(now = new Date()): { id: Quick; at: Date }[] {
  const hour = new Date(now.getTime() + 3_600_000)
  hour.setSeconds(0, 0)
  const list: { id: Quick; at: Date }[] = [{ id: "hour", at: hour }]
  if (now.getHours() < 18) list.push({ id: "evening", at: atHour(now, 0, 19) })
  list.push({ id: "tomorrow", at: atHour(now, 1, 10) }, { id: "days3", at: atHour(now, 3, 10) }, { id: "week", at: atHour(now, 7, 10) })
  return list
}

const pad = (n: number) => String(n).padStart(2, "0")
/** A datetime-local field's value: «2026-12-08T10:00». */
const fieldValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const wordsOf = (d: Date, lang: string) => new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d)

async function pressNext(lang: string, body: object): Promise<{ ok?: boolean; error?: string; ask?: string }> {
  try {
    const r = await fetch(`/${lang}/tg/api/next`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    return (await r.json()) as { ok?: boolean; error?: string; ask?: string }
  } catch {
    return { ok: false, error: "failed" }
  }
}

function TgNextDialog({ open, onOpenChange, onMove, busy, error, lang, ui, dialogUi }: {
  open: boolean; onOpenChange: (o: boolean) => void; onMove: (to: Date) => void; busy: boolean; error: string | null; lang: string; ui: Ui; dialogUi: AppDialogUi
}) {
  const [choice, setChoice] = useState<Choice>("tomorrow")
  const [own, setOwn] = useState("")
  const quick = useMemo(() => (open ? quickMinutes() : []), [open])
  const ownAt = own ? new Date(own) : null
  const target = choice === "own" ? (ownAt && !Number.isNaN(ownAt.getTime()) ? ownAt : null) : quick.find((q) => q.id === choice)?.at ?? null
  return (
    <AppDialog
      description={ui.text}
      footer={
        <>
          <Button disabled={busy} onClick={() => onOpenChange(false)} variant="outline">{ui.cancel}</Button>
          <Button data-tg-next-save="" disabled={!target || busy} onClick={() => { if (target) onMove(target) }}>{busy ? ui.saving : ui.save}</Button>
        </>
      }
      onOpenChange={(o) => { if (!busy) onOpenChange(o) }}
      open={open}
      size="sm"
      title={ui.title}
      ui={dialogUi}
    >
      <div className="flex flex-col gap-4" data-block="tg-next-dialog">
        <RadioGroup disabled={busy} onValueChange={(v) => setChoice(v as Choice)} value={choice}>
          {quick.map((q) => (
            <Field data-block="tg-next-quick" key={q.id} orientation="horizontal">
              <RadioGroupItem id={`tg-next-${q.id}`} value={q.id} />
              <FieldContent>
                <FieldLabel htmlFor={`tg-next-${q.id}`}>{ui.soon[q.id]}</FieldLabel>
                <FieldDescription>{wordsOf(q.at, lang)}</FieldDescription>
              </FieldContent>
            </Field>
          ))}
          <Field data-block="tg-next-own" orientation="horizontal">
            <RadioGroupItem id="tg-next-own" value="own" />
            <FieldContent>
              <FieldLabel htmlFor="tg-next-own">{ui.own}</FieldLabel>
            </FieldContent>
          </Field>
        </RadioGroup>
        {choice === "own" ? (
          <Input aria-label={ui.own} data-tg-next-own="" disabled={busy} min={fieldValue(new Date())} onChange={(e) => setOwn(e.target.value)} type="datetime-local" value={own} />
        ) : null}
        {error ? <Alert data-block="tg-next-error" variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
      </div>
    </AppDialog>
  )
}

/** The next contact's buttons for the tool (`actions`), the window of «Другое время» to draw beside it (`dialog`) and what went wrong
 *  with «Не напоминать» (`error`); `onDone` reloads the matter after a press that worked. */
export function useNextContact({ file, lang, ui, dialogUi, onDone }: { file: string | null; lang: string; ui: Ui; dialogUi: AppDialogUi; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<"move" | "quiet" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const quiet = useCallback(async () => {
    if (!file) return
    setBusy("quiet")
    setError(null)
    const r = await pressNext(lang, { file, do: "quiet", said: ui.quieted })
    setBusy(null)
    if (r.ok) onDone()
    else setError(ui.failed)
  }, [file, lang, ui, onDone])

  const move = useCallback(async (to: Date) => {
    if (!file) return
    setBusy("move")
    setError(null)
    const r = await pressNext(lang, { file, do: "move", when: Math.floor(to.getTime() / 1000), said: ui.moved.replace("{when}", wordsOf(to, lang)) })
    setBusy(null)
    if (r.ok) {
      setOpen(false)
      onDone()
      // core step 1009: they do not make it at that minute — the hours that fit open at once, and lead back here
      if (r.ask) router.push(`/${lang}/tg/day/${r.ask}?in=app`)
    } else setError(r.error === "past" ? ui.past : ui.failed)
  }, [file, lang, ui, onDone, router])

  const actions: TimelineNextAction[] = [
    { id: "other", label: ui.other, onPress: () => { setError(null); setOpen(true) }, busy: busy !== null },
    { id: "quiet", label: ui.quiet, onPress: () => { void quiet() }, busy: busy !== null },
  ]
  const dialog = <TgNextDialog busy={busy === "move"} dialogUi={dialogUi} error={open ? error : null} lang={lang} onMove={(to) => { void move(to) }} onOpenChange={setOpen} open={open} ui={ui} />
  return { actions, dialog, error: open ? null : error }
}
