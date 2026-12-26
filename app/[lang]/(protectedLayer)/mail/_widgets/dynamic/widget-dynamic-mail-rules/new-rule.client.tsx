"use client"
// @local — a rule in the person's own words (core step 1015; Roma, 2026-12-26, Telegram 4896: «текст ереа внизу кнопку для голосового ввода»): said, then shown as it was understood and with the letters it fits. Until «Сохранить правило»
// nothing is marked and nothing is kept; «Изменить» says it once more about the same draft.
import { useState } from "react"
import { VoiceControl } from "@/components/form/voice-control.client"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgDock } from "@/components/tg/tg-dock"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { actMail } from "@/lib/mail/door.client"
import type { Letter, RuleDraft } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { plural } from "@/lib/words"
import { Label } from "../../../_components/label.client"
import { Label as FieldLabel } from "@/components/ui/label"
import type { RulesWords } from "../../../_libs/rules.i18n"

const BIG = "h-12 w-full rounded-[13px] font-semibold text-[length:var(--fs-body)]", ROW = "flex items-center gap-3 px-3.5 py-3 text-[length:var(--fs-body)] leading-snug", NOTE = "text-pretty px-1.5 text-[length:var(--fs-small)] text-muted-foreground leading-snug"
type Got = { draft: RuleDraft; fits: { count: number; list: Letter[] }; unclear?: string | null }

export function NewRule({ lang, r, onBack, onKept }: { lang: string; r: RulesWords; onBack: () => void; onKept: () => void }) {
  const [text, setText] = useState(""), [got, setGot] = useState<Got | null>(null), [changing, setChanging] = useState(false)
  const [chat, setChat] = useState(true), [busy, setBusy] = useState(false), [note, setNote] = useState("")
  const [asking, setAsking] = useState<string | null>(null) // the mail did not understand and asked back: the answer goes to that very draft
  const saying = !got || changing, g = r.got, f = r.fresh

  const check = async () => {
    setNote("")
    setBusy(true)
    const a = await actMail<Got>(lang, { do: "rule-try", text: text.trim(), ...(got || asking ? { draft: got?.draft.id ?? asking } : {}) })
    setBusy(false)
    if (!a.ok || !a.draft || !a.fits) { setNote(a.unclear ?? a.why ?? r.failed); return }
    if (a.unclear) { setNote(a.unclear); if (!got) setAsking(a.draft.id); return }
    setGot({ draft: a.draft, fits: a.fits }); setAsking(null); setChanging(false); setText(""); window.scrollTo({ top: 0 })
  }
  const keep = async () => {
    if (!got) return
    setNote("")
    setBusy(true)
    const a = await actMail(lang, { do: "rule-keep", id: got.draft.id, chat })
    setBusy(false)
    if (a.ok) onKept(); else setNote(a.why ?? r.failed)
  }
  const back = changing ? () => { setChanging(false); setText(""); setNote("") } : onBack
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-rule-new" data-step={saying ? "say" : "got"}>
      <TgBranchHead back={{ onPress: back, label: r.back }} line={f.line} title={r.title} />
      <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-rule-new-body">
        <p className="px-1.5 pt-1 font-bold text-[length:var(--fs-h3-md)] leading-tight" data-block="mail-rule-new-title" id="mail-rule-title" role="heading" aria-level={2}>{!saying ? g.title : changing ? g.changeTitle : f.title}</p>
        {saying ? (
          <>
            <div className={cn(TG_SETTING, "p-3")} data-block="mail-rule-say"><VoiceControl describedBy="mail-rule-hint" disabled={busy} id="mail-rule-text" labelledBy="mail-rule-title" lang={lang} onChange={setText} placeholder={changing ? g.changeHint : f.hint} rows={5} value={text} variant="textarea" /></div>
            <p className={NOTE} data-block="mlrn1" id="mail-rule-hint">{f.note}</p>
          </>
        ) : got ? (
          <>
            <div className={cn(TG_SETTING, "divide-y divide-border")} data-block="mail-rule-got">
              <p className={ROW} data-block="mlrn2"><span className="w-20 shrink-0 text-muted-foreground">{g.letters}</span><span className="min-w-0 break-words">{got.draft.letters}</span></p>
              <div className={ROW} data-block="mlrn3"><span className="w-20 shrink-0 text-muted-foreground">{g.label}</span><Label color={got.draft.label.color} name={got.draft.label.name} /></div>
              <div className={cn(ROW, "justify-between")} data-block="mlrn4"><FieldLabel className="font-normal text-[length:var(--fs-body)] leading-snug" htmlFor="mail-rule-chat">{r.tellNew}</FieldLabel><Switch checked={chat} className="h-[30px] w-[50px] [&_[data-slot=switch-thumb]]:size-[26px] [&_[data-slot=switch-thumb]]:data-[state=checked]:translate-x-[21px]" id="mail-rule-chat" onCheckedChange={setChat} /></div>
            </div>
            <p className="px-1.5 font-semibold text-[length:var(--fs-body)]" data-block="mail-rule-fits">{got.fits.count ? plural(g.fits, got.fits.count, lang) : g.none}</p>
            {got.fits.list.length ? <ul className={cn(TG_SETTING, "divide-y divide-border")} data-block="mail-rule-letters">{got.fits.list.map((l) => <li className="px-3.5 py-2.5" data-block="mail-rule-letter" key={l.id}><b className="block truncate font-semibold text-[length:var(--fs-body)]">{l.who ?? l.address}</b><span className="block truncate text-[length:var(--fs-small)] text-muted-foreground">{l.line}</span></li>)}</ul> : null}
            <p className={NOTE} data-block="mlrn5">{g.notRight}</p>
          </>
        ) : null}
        {note ? <p className="text-pretty px-1.5 text-[length:var(--fs-small)] text-destructive" data-block="mail-rule-note" role="alert">{note}</p> : null}
      </div>
      <div className="mt-auto px-3" data-block="mlrn6">
        <TgDock name="mail-rule">
          <Button aria-busy={busy} className={BIG} disabled={busy || (saying && text.trim().length < 3)} onClick={() => void (saying ? check() : keep())} type="button">{busy ? <Spinner aria-hidden /> : null}{saying ? (busy ? f.checking : f.check) : busy ? g.saving : g.save}</Button>
          {saying ? null : <Button className="h-10 w-full font-normal text-[length:var(--fs-body)]" disabled={busy} onClick={() => { setNote(""); setChanging(true); window.scrollTo({ top: 0 }) }} type="button" variant="link">{g.change}</Button>}
        </TgDock>
      </div>
    </div>
  )
}
