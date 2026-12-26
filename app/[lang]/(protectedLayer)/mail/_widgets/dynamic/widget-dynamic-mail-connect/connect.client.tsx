"use client"
// @local — the mail is connected in two steps (core step 1015, the agreed screens 5 and 6). First: what the agent will do, who sees the letters, what it never does — nothing begins without the person's tick. Then: what to do on
// Google's side and the address; the 16 letters are typed only in the core's secure window, this page never holds them. Back from the window the sign-in is checked at once and said in the mail's own words.
import { ChevronRight } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgDock } from "@/components/tg/tg-dock"
import { openOutside } from "@/components/tg/tg-outside.client"
import { TG_SETTING } from "@/components/tg/tg-settings.client"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { actMail, launchData } from "@/lib/mail/door.client"
import { reasonOf, type MailState } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { MailGone } from "../../../_components/mail-gone.client"
import { useMail } from "../../../_components/use-mail.client"
import type { MailWords } from "../../../_libs/words.i18n"

const GOOGLE = "https://myaccount.google.com/apppasswords"
const FIELD = "h-12 rounded-xl text-base placeholder:opacity-50 md:text-base", BIG = "h-12 w-full rounded-[13px] font-semibold text-[length:var(--fs-body)]", TICK = "size-5 rounded-[6px]"
/** What was ticked and typed outlives the trip to Google's page and to the secure window; never a password — there is none here. */
const KEPT = "mail-connect"
type Kept = { agreed?: boolean; twoStep?: boolean; made?: boolean; address?: string; asked?: boolean }
const kept = (): Kept => { try { return (JSON.parse(sessionStorage.getItem(KEPT) ?? "{}") as Kept) ?? {} } catch { return {} } }

export function Connect({ lang, words: w }: { lang: string; words: MailWords }) {
  const { state, load } = useMail(lang)
  const [have, setHave] = useState<Kept>({})
  const [step, setStep] = useState<"allow" | "password">("allow")
  const [host, setHost] = useState<string | null>(null) // null — the address itself says where its mail lives
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const router = useRouter(), checked = useRef(false)
  // 🔒 written at once, not with the next frame: the very next line may leave for the secure window (✗ 26 Dec 2026, on the bench: back from it nothing was checked)
  const keep = useCallback((more: Kept) => { const next = { ...kept(), ...more }; try { sessionStorage.setItem(KEPT, JSON.stringify(next)) } catch { /* no storage: only this opening remembers */ } setHave((h) => ({ ...h, ...more })) }, [])
  const c = w.connect

  const known = state !== "wait" && state?.here ? state : null, address = (have.address ?? known?.box?.address ?? "").trim()
  /** The mail signs in with what it has. In — to the first check; no password yet — the window; anything else — its own words. */
  const signIn = useCallback(async (box: string, server: string | null, agreed: boolean): Promise<"in" | "no_password" | "said"> => {
    setNote(null)
    setBusy(c.checking)
    const r = await actMail<MailState & { check?: { signedIn?: boolean } }>(lang, { do: "name", address: box, consent: agreed, ...(server ? { host: server } : {}) })
    setBusy(null)
    if (r.ok && r.check?.signedIn !== false) { try { sessionStorage.removeItem(KEPT) } catch { /* none */ } await load(); router.replace(`/${lang}/mail?side=chat`); return "in" }
    if (r.error === "no_password") return "no_password"
    if (r.error === "servers_unknown") setHost((h) => h ?? "")
    if (r.error === "no_consent") setStep("allow")
    setNote(r.why ?? reasonOf(r as MailState)?.why ?? (r.error === "silent" ? w.silent : c.failed))
    return "said"
  }, [c, lang, load, router, w.silent])

  // the opening: what was begun goes on — a tick given before leads to the second step, letters given in the window are checked at once
  useEffect(() => {
    const had = kept(), asked = new URLSearchParams(window.location.search).get("step") === "password"
    setHave(had)
    if (asked || had.agreed) setStep("password")
  }, [])
  useEffect(() => {
    if (checked.current || !known?.password || !have.asked || !address) return
    checked.current = true
    keep({ asked: false })
    void signIn(address, host, true)
  }, [known, have.asked, address, host, keep, signIn])

  const enter = async () => {
    if (!/^\S+@\S+\.\S+$/.test(address)) { setNote(c.badAddress); return }
    const init = launchData()
    const said = await signIn(address, host?.trim() || null, true)
    if (said !== "no_password") return
    if (!init) { setNote(c.inBot); return }
    setBusy(c.opening)
    const r = await actMail<{ url: string }>(lang, { do: "password" })
    if (r.ok && r.url) { checked.current = false; keep({ asked: true, address }); window.location.href = `${r.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setBusy(null)
    setNote(c.failed)
  }

  if (state === "wait") return <div aria-busy="true" className="flex flex-col gap-3" data-app-column="" data-block="mail-connect-wait"><TgBranchHead back={{ href: `/${lang}/tg`, label: w.back }} line={w.allow.line} title={w.allow.title} /><div className="flex flex-col gap-3 px-3" data-block="mlcn0"><Skeleton className="h-60 rounded-xl" /><Skeleton className="h-14 rounded-xl" /></div></div>
  if (!known) return <MailGone absent={state?.here === false} onAgain={() => void load()} words={w} />

  if (step === "allow") {
    const a = w.allow
    return (
      <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-connect" data-step="allow">
        <TgBranchHead back={{ href: `/${lang}/tg/settings`, label: w.back }} line={a.line} title={a.title} />
        <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-allow">
          <dl className={cn(TG_SETTING, "px-3.5 py-1")} data-block="mail-allow-terms">
            {[a.does, a.sees, a.never].map((s, i) => <div className={cn("flex flex-col gap-0.5 py-3 leading-snug", i > 0 && "border-border border-t")} data-block="mail-allow-term" key={s.title}><dt data-block="cynzh" className="text-[length:var(--fs-small)] text-muted-foreground">{s.title}</dt><dd data-block="g0kub" className={cn("text-pretty text-[length:var(--fs-body)]", i === 0 && "font-semibold")}>{s.text}</dd></div>)}
          </dl>
          <Field className={cn(TG_SETTING, "min-h-14 items-center gap-3 px-3.5")} data-block="mail-allow-agree" orientation="horizontal">
            <Checkbox checked={have.agreed === true} className={TICK} id="mail-agree" onCheckedChange={(v) => keep({ agreed: v === true })} />
            <FieldLabel className="flex-1 py-3 font-normal text-[length:var(--fs-body)] leading-snug" htmlFor="mail-agree">{a.agree}</FieldLabel>
          </Field>
          <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mlcn1">{a.note}</p>
          {note ? <p className="px-3.5 text-[length:var(--fs-small)] text-destructive" data-block="mail-connect-note" role="alert">{note}</p> : null}
        </div>
        <div className="mt-auto px-3" data-block="mlcn2"><TgDock name="mail-allow"><Button className={BIG} disabled={!have.agreed} onClick={() => { setNote(null); setStep("password"); window.scrollTo({ top: 0 }) }} type="button">{a.go}</Button></TgDock></div>
      </div>
    )
  }

  const tick = (id: string, on: boolean, set: (v: boolean) => void, title: string, line?: string) => (
    <Field className="items-start gap-3" data-block="mail-connect-tick" orientation="horizontal">
      <Checkbox checked={on} className={cn(TICK, "mt-0.5")} id={id} onCheckedChange={(v) => set(v === true)} />
      <FieldLabel className="flex flex-1 flex-col items-start gap-0.5 font-normal leading-snug" htmlFor={id}><span className={cn("text-[length:var(--fs-body)]", line && "font-semibold")}>{title}</span>{line ? <span className="text-[length:var(--fs-small)] text-muted-foreground">{line}</span> : null}</FieldLabel>
    </Field>
  )
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-connect" data-step="password">
      <TgBranchHead back={{ onPress: () => { setNote(null); setStep("allow") }, label: w.back }} line={c.line} title={c.title} />
      <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-password">
        <div className={cn(TG_SETTING, "flex flex-col gap-3.5 px-3.5 py-3.5")} data-block="mail-password-google">
          {tick("mail-two-step", have.twoStep === true, (v) => keep({ twoStep: v }), c.twoStep)}
          {tick("mail-made", have.made === true, (v) => keep({ made: v }), c.create, c.createHint)}
          <Button className="h-9 w-fit gap-0.5 px-0 font-normal text-[length:var(--fs-body)] ml-8" onClick={() => openOutside(known.box?.passwordPage ?? GOOGLE)} type="button" variant="link">{c.open}<ChevronRight aria-hidden className="size-4" /></Button>
        </div>
        <div className={cn(TG_SETTING, "flex flex-col gap-3 px-3.5 py-3.5")} data-block="mail-password-address">
          <Field data-block="mlcn3"><FieldLabel className="font-normal text-[length:var(--fs-small)] text-muted-foreground" htmlFor="mail-address">{c.address}</FieldLabel><Input autoCapitalize="none" autoComplete="email" autoCorrect="off" className={FIELD} id="mail-address" inputMode="email" maxLength={254} onChange={(e) => { keep({ address: e.target.value }); setHost(null); setNote(null) }} placeholder={c.addressHint} spellCheck={false} type="email" value={have.address ?? known.box?.address ?? ""} /></Field>
          {host !== null ? <Field data-block="mlcn4"><FieldLabel className="font-normal text-[length:var(--fs-small)] text-muted-foreground" htmlFor="mail-host">{c.host}</FieldLabel><Input autoCapitalize="none" autoCorrect="off" className={FIELD} id="mail-host" maxLength={253} onChange={(e) => setHost(e.target.value)} placeholder="imap.example.com" spellCheck={false} value={host} /><FieldDescription>{c.hostHint}</FieldDescription></Field> : null}
        </div>
        <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mlcn5">{c.note}</p>
        {note ? <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-destructive first-letter:uppercase" data-block="mail-connect-note" role="alert">{note}</p> : null}
      </div>
      <div className="mt-auto px-3" data-block="mlcn6"><TgDock name="mail-password"><Button aria-busy={busy !== null} className={BIG} disabled={busy !== null || !address} onClick={() => void enter()} type="button">{busy ? <Spinner aria-hidden /> : null}{busy ?? c.enter}</Button></TgDock></div>
    </div>
  )
}
