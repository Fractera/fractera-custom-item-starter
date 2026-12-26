"use client"
// @local — the rules of the mail (core step 1015; the drawings agreed in Telegram 4896–4907): the first one is always there and only its word to the chat is switched, a rule of the person's own can be deleted. A new one is said in
// their words, shown as it was understood with the letters it fits, and kept only by «Сохранить правило».
import { Lock, Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgDock } from "@/components/tg/tg-dock"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { actMail, askMail } from "@/lib/mail/door.client"
import type { MailRule } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { Label } from "../../../_components/label.client"
import { Label as FieldLabel } from "@/components/ui/label"
import { MailGone } from "../../../_components/mail-gone.client"
import type { RulesWords } from "../../../_libs/rules.i18n"
import type { MailWords } from "../../../_libs/words.i18n"
import { NewRule } from "./new-rule.client"

const BIG = "h-12 w-full rounded-[13px] font-semibold text-[length:var(--fs-body)]", MOST = 20

function RuleCard({ rule, r, busy, onTell, onRemove }: { rule: MailRule; r: RulesWords; busy: boolean; onTell: (v: boolean) => void; onRemove: () => void }) {
  const id = `mail-rule-${rule.id}`
  return (
    <li className={cn(TG_SETTING, "flex flex-col gap-2 px-3.5 pt-3.5 pb-3")} data-block="mail-rule" data-rule={rule.id}>
      <div className="flex min-h-9 items-center justify-between gap-2" data-block="mlrl1">
        <Label color={rule.label.color} name={rule.label.name} />
        {rule.fixed ? <span className="flex items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground"><Lock aria-hidden className="size-3.5" />{r.fixed}</span>
          : <Button aria-label={`${r.remove}: ${rule.name}`} className="-mr-2 size-11 text-destructive hover:text-destructive" disabled={busy} onClick={onRemove} size="icon" type="button" variant="ghost"><Trash2 aria-hidden className="size-5" /></Button>}
      </div>
      <p className="text-balance break-words font-semibold text-[length:var(--fs-body)] leading-tight" data-block="mlrl2">{rule.name}</p>
      <p className="text-pretty break-words text-[length:var(--fs-small)] leading-snug" data-block="mlrl3">{rule.text}</p>
      <div className="flex items-center justify-between gap-3 border-border border-t pt-3" data-block="mlrl4">
        <FieldLabel className="flex-1 font-normal text-[length:var(--fs-body)] leading-snug" htmlFor={id}>{r.tell}</FieldLabel>
        <Switch checked={rule.chat} className="h-[30px] w-[50px] [&_[data-slot=switch-thumb]]:size-[26px] [&_[data-slot=switch-thumb]]:data-[state=checked]:translate-x-[21px]" disabled={busy} id={id} onCheckedChange={onTell} />
      </div>
    </li>
  )
}

export function Rules({ lang, w, r }: { lang: string; w: MailWords; r: RulesWords }) {
  const [list, setList] = useState<MailRule[] | null | "wait">("wait"), [absent, setAbsent] = useState(false), [first, setFirst] = useState(false)
  const [adding, setAdding] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [gone, setGone] = useState<MailRule | null>(null)
  const router = useRouter(), base = `/${lang}/mail`
  const load = useCallback(async () => { const a = await askMail<{ list: MailRule[]; here?: boolean }>(lang, "rules=1", { fresh: true }); setAbsent(a?.here === false); setList(a?.list ?? null); return Boolean(a?.list) }, [lang])
  useEffect(() => {
    const at = new URLSearchParams(window.location.search).get("first") === "1"
    setFirst(at)
    // a mail that knows no rules yet: the connection is over without this step
    void load().then((ok) => { if (at && !ok) router.replace(`${base}?side=chat`) })
  }, [load, router, base])

  const act = async (body: Record<string, unknown>) => {
    setNote("")
    setBusy(true)
    const a = await actMail(lang, body)
    if (a.ok) await load(); else setNote(a.why ?? r.failed)
    setBusy(false)
    return a.ok
  }
  // the ready ones are not counted; the second of them may be deleted, so its way back stands here
  const full = Array.isArray(list) && list.filter((x) => !x.fixed && !x.ready).length >= MOST, bring = Array.isArray(list) && list.some((x) => x.ready) && !list.some((x) => x.id === "offers")
  if (adding) return <NewRule lang={lang} onBack={() => setAdding(false)} onKept={() => { setAdding(false); void load(); window.scrollTo({ top: 0 }) }} r={r} />
  const head = <TgBranchHead back={{ href: first ? `${base}/connect` : `${base}/box`, label: r.back }} line={first ? r.step : r.line} title={first ? r.connecting : r.title} />
  if (list === "wait") return <div aria-busy="true" data-app-column="" data-block="mail-rules-wait">{head}<div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mlrl0"><Skeleton className="h-52 rounded-xl" /><Skeleton className="h-12 rounded-xl" /></div></div>
  if (!list) return <div data-app-column="" data-block="mail-rules-gone">{head}<MailGone absent={absent} onAgain={() => { setList("wait"); void load() }} words={w} /></div>
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-rules" data-first={first || undefined}>
      {head}
      <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-rules-body">
        {first ? <p className="px-1.5 pt-1 font-bold text-[length:var(--fs-h3-md)] leading-tight" data-block="mlrl5" role="heading" aria-level={2}>{r.title}</p> : null}
        {list.length < 2 ? <p className="text-pretty px-1.5 text-[length:var(--fs-body)] leading-snug" data-block="mlrl6">{r.lead}</p> : null}
        <ul className="flex flex-col gap-3" data-block="mail-rules-list">{list.map((rule) => <RuleCard busy={busy} key={rule.id} onRemove={() => setGone(rule)} onTell={(v) => { setList((was) => (Array.isArray(was) ? was.map((x) => (x.id === rule.id ? { ...x, chat: v } : x)) : was)); void act({ do: "rule-chat", id: rule.id, chat: v }) }} r={r} rule={rule} />)}</ul>
        {note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="mail-rules-note" role="alert">{note}</p> : null}
        <Button className="h-[50px] w-full gap-2 rounded-xl border-2 border-primary border-dashed bg-transparent font-semibold text-[length:var(--fs-body)] text-primary hover:bg-primary/5 hover:text-primary" disabled={busy || full} onClick={() => { setNote(""); setAdding(true); window.scrollTo({ top: 0 }) }} type="button" variant="outline"><Plus aria-hidden className="size-5" />{r.add}</Button>
        <p className="text-pretty px-3.5 text-center text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mlrl7">{full ? r.most : r.later}</p>
        {bring ? <Button className="self-center" disabled={busy} onClick={() => void act({ do: "rule-chat", id: "offers", chat: false })} type="button" variant="ghost">{r.bring}</Button> : null}
      </div>
      {first ? <div className="mt-auto px-3" data-block="mlrl8"><TgDock name="mail-rules"><Button className={BIG} onClick={() => router.replace(`${base}?side=chat`)} type="button">{r.done}</Button></TgDock></div> : null}
      <Sheet onOpenChange={(v) => { if (!v) setGone(null) }} open={gone !== null}>
        <SheetContent className="gap-0 rounded-t-[22px] px-[18px] pt-2.5 pb-7" data-block="mail-rule-sheet" showCloseButton={false} side="bottom">
          <span aria-hidden className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-border" />
          <SheetTitle className="font-bold text-[length:var(--fs-h3)] leading-tight">{r.sure.title}</SheetTitle>
          <SheetDescription className="mt-1 mb-3.5 text-pretty text-[length:var(--fs-body)] text-muted-foreground leading-snug">{gone?.id === "offers" ? r.sure.offers : r.sure.text}</SheetDescription>
          <div className="flex gap-2" data-block="mail-rule-acts"><Button className={cn(BIG, "w-auto flex-1")} onClick={() => setGone(null)} type="button" variant="secondary">{r.sure.stay}</Button><Button className={cn(BIG, "w-auto flex-1")} onClick={() => { const id = gone?.id; setGone(null); if (id) void act({ do: "rule-drop", id }) }} type="button" variant="destructive">{r.sure.go}</Button></div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
