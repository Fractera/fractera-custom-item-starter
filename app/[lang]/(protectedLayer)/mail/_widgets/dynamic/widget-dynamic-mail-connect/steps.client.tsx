"use client"
// @local — the steps of the connection that only tell and ask (core step 1015; the agreed drawings of 26 December 2026): why and for which address, the two ways to the key, the instruction for whoever does it alone.
import { Bot, ChevronDown, ChevronRight, UserRound } from "lucide-react"
import type { ReactNode } from "react"
import Link from "@/components/tg/tg-link.client"
import { openOutside } from "@/components/tg/tg-outside.client"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { ConnectWords } from "../../../_libs/connect.i18n"
import type { MailWords } from "../../../_libs/words.i18n"

export const GOOGLE = "https://myaccount.google.com/apppasswords"
const HELP = "https://support.google.com/accounts/answer/185833"
export const CARD = cn(TG_SETTING, "flex flex-col gap-3 px-3.5 py-3.5"), BODY = "text-[length:var(--fs-body)] leading-snug", SMALL = "text-pretty text-[length:var(--fs-small)] text-muted-foreground leading-snug"
export const StepTitle = ({ children }: { children: ReactNode }) => <p className="text-balance px-1.5 pt-1 font-bold text-[length:var(--fs-h3-md)] leading-tight" data-block="mail-step-title" role="heading" aria-level={2}>{children}</p>

export function Why({ lang, w, s, address, agreed, onAddress, onAgree }: { lang: string; w: MailWords; s: ConnectWords["why"]; address: string; agreed: boolean; onAddress: (v: string) => void; onAgree: (v: boolean) => void }) {
  return (
    <>
      <StepTitle>{s.title}</StepTitle>
      <ul className={CARD} data-block="mail-why-points">{s.points.map((p) => <li className={cn("flex gap-3", BODY)} data-block="mail-why-point" key={p.text}><span aria-hidden>{p.sign}</span><span>{p.text}</span></li>)}</ul>
      <div className={CARD} data-block="mail-password-address">
        <Field data-block="mlcn3"><FieldLabel className="font-semibold text-[length:var(--fs-body)]" htmlFor="mail-address">{s.address}</FieldLabel>
          <Input autoCapitalize="none" autoComplete="email" autoCorrect="off" className="h-12 rounded-xl text-base placeholder:opacity-50 md:text-base" id="mail-address" inputMode="email" lang={lang} maxLength={254} onChange={(e) => onAddress(e.target.value)} placeholder={s.hint} spellCheck={false} type="email" value={address} />
          <FieldDescription>{s.only}</FieldDescription></Field>
      </div>
      <Collapsible className={CARD} data-block="mail-allow-terms">
        <Field className="items-center gap-3" data-block="mail-allow-agree" orientation="horizontal"><Checkbox checked={agreed} className="size-5 rounded-[6px]" id="mail-agree" onCheckedChange={(v) => onAgree(v === true)} /><FieldLabel className={cn("flex-1 font-normal", BODY)} htmlFor="mail-agree">{s.agree}</FieldLabel></Field>
        <CollapsibleTrigger asChild><Button className="group h-8 w-fit gap-1 px-0 font-normal text-[length:var(--fs-small)]" type="button" variant="link">{s.more}<ChevronDown aria-hidden className="size-4 transition-transform group-data-[state=open]:rotate-180" /></Button></CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-2.5" data-block="mail-allow-more">{[w.allow.does, w.allow.sees, w.allow.never].map((t) => <p className={SMALL} data-block="mail-allow-term" key={t.title}><b className="font-semibold text-foreground">{t.title}.</b> {t.text}</p>)}<p className={SMALL} data-block="mlcn1">{w.allow.note}</p></CollapsibleContent>
      </Collapsible>
    </>
  )
}

/** One of the two ways: a press leads to its own window. */
function Way({ icon, title, tag, text, tone, onPress }: { icon: ReactNode; title: string; tag?: string; text: string; tone: string; onPress: () => void }) {
  return (
    <Button className={cn(TG_SETTING, "h-auto w-full items-start justify-start gap-3 whitespace-normal px-3.5 py-3.5 text-left font-normal hover:bg-[var(--tg-card)] active:bg-muted", tag && "ring-2 ring-primary")} data-block="mail-way" onClick={onPress} type="button" variant="ghost">
      <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-[11px] text-(--tg-tile-fg) [&_svg]:size-6", tone)}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1"><span className="font-semibold text-[length:var(--fs-body)] leading-tight">{title}</span>{tag ? <Badge className="bg-primary/10 text-primary" data-block="mail-way-tag" variant="secondary">{tag}</Badge> : null}<span className={SMALL}>{text}</span></span>
      <ChevronRight aria-hidden className="mt-3 size-4 shrink-0 text-muted-foreground opacity-60" />
    </Button>
  )
}

export function Ways({ lang, s, browser, onAgent, onSelf }: { lang: string; s: ConnectWords["way"]; browser: boolean; onAgent: () => void; onSelf: () => void }) {
  const row = "flex h-auto min-h-[47px] w-full items-center justify-between gap-2 px-3.5 text-[length:var(--fs-body)] text-primary"
  return (
    <>
      <StepTitle>{s.title}</StepTitle>
      <p className={cn("text-pretty px-1.5", BODY)} data-block="mlcn2">{s.text}</p>
      {browser ? <Way icon={<Bot />} onPress={onAgent} tag={s.first} text={s.agentText} title={s.agent} tone="bg-(--tg-tile-blue)" /> : null}
      <Way icon={<UserRound />} onPress={onSelf} text={s.selfText} title={s.self} tone="bg-(--tg-tile-orange)" />
      <div className={cn(TG_SETTING, "divide-y divide-border overflow-hidden")} data-block="mail-way-help">
        <Button className={cn(row, "justify-between rounded-none border-b-border font-normal hover:no-underline")} onClick={() => openOutside(`${HELP}?hl=${lang}`)} type="button" variant="link">{s.what}<ChevronRight aria-hidden className="size-4 opacity-60" /></Button>
        {browser ? <Link className={row} href={`/${lang}/browser/connect`}>{s.how}<ChevronRight aria-hidden className="size-4 opacity-60" /></Link> : null}
      </div>
    </>
  )
}

export function Self({ s }: { s: ConnectWords["self"] }) {
  return (
    <>
      <StepTitle>{s.title}</StepTitle>
      <ol className={CARD} data-block="mail-self-steps">{s.steps.map((t, i) => <li className={cn("flex items-center gap-3", BODY)} data-block="mail-self-step" key={t}><span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-[length:var(--fs-small)] text-primary tabular-nums">{i + 1}</span><span>{t}</span></li>)}</ol>
      <div className={cn(CARD, "gap-1.5")} data-block="mail-self-no"><p className="font-semibold text-[length:var(--fs-body)]" data-block="mlcn4">{s.no}</p><p className={SMALL} data-block="mlcn5">{s.noText}</p></div>
    </>
  )
}
