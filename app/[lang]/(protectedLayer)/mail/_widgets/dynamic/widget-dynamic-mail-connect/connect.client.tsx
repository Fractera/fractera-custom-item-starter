"use client"
// @local — the mail is connected in five steps (core step 1015; Roma, 2026-12-26, Telegram 4888, 4896, 4907): why and for which address — nothing begins without the person's tick; the two ways to the key; the window with the agent, or the
// instruction; the key, typed only in the core's secure window — this page never holds it; the rules, a page of their own. Back from the window the sign-in is checked at once and said in the mail's own words.
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgDock } from "@/components/tg/tg-dock"
import { openOutside } from "@/components/tg/tg-outside.client"
import { Button, buttonVariants } from "@/components/ui/button"
import Link from "@/components/tg/tg-link.client"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { actMail, launchData } from "@/lib/mail/door.client"
import { reasonOf, type MailState } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { fill } from "@/lib/words"
import { MailGone } from "../../../_components/mail-gone.client"
import { useMail } from "../../../_components/use-mail.client"
import type { ConnectWords } from "../../../_libs/connect.i18n"
import type { MailWords } from "../../../_libs/words.i18n"
import { useGuide, WithAgent } from "./agent.client"
import { GOOGLE, Self, Ways, Why } from "./steps.client"

const BIG = "h-12 w-full rounded-[13px] font-semibold text-[length:var(--fs-body)]"
/** What was ticked and typed outlives the trip to Google's page and to the secure window; never a password — there is none here. */
const KEPT = "mail-connect"
type Step = "why" | "way" | "agent" | "self"
type Kept = { agreed?: boolean; address?: string; asked?: boolean; step?: Step; opened?: boolean }
const kept = (): Kept => { try { return (JSON.parse(sessionStorage.getItem(KEPT) ?? "{}") as Kept) ?? {} } catch { return {} } }
const BEFORE: Record<Step, Step | null> = { why: null, way: "why", agent: "way", self: "way" }, NUMBER: Record<Step, number> = { why: 1, way: 2, agent: 3, self: 3 }

export function Connect({ lang, words: w, steps: s }: { lang: string; words: MailWords; steps: ConnectWords }) {
  const { state, load } = useMail(lang), guide = useGuide(lang), router = useRouter(), checked = useRef(false)
  const [have, setHave] = useState<Kept>({}), [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState<string | null>(null)
  // 🔒 written at once, not with the next frame: the very next line may leave for the secure window (✗ 26 Dec 2026, on the bench: back from it nothing was checked)
  const keep = useCallback((more: Kept) => { const next = { ...kept(), ...more }; try { sessionStorage.setItem(KEPT, JSON.stringify(next)) } catch { /* no storage: only this opening remembers */ } setHave((h) => ({ ...h, ...more })) }, [])
  const c = w.connect, step = have.step ?? "why"
  const known = state !== "wait" && state?.here ? state : null, address = (have.address ?? known?.box?.address ?? "").trim()
  const to = (next: Step) => { setNote(null); keep({ step: next }); window.scrollTo({ top: 0 }) }

  /** The mail signs in with what it has. In — to the rules; no key yet — the next step; anything else — its own words. */
  const signIn = useCallback(async (box: string): Promise<"in" | "no_password" | "said"> => {
    setNote(null)
    setBusy(c.checking)
    const r = await actMail<MailState & { check?: { signedIn?: boolean } }>(lang, { do: "name", address: box, consent: true })
    setBusy(null)
    if (r.ok && r.check?.signedIn !== false) { try { sessionStorage.removeItem(KEPT) } catch { /* none */ } await load(); router.replace(`/${lang}/mail/rules?first=1`); return "in" }
    if (r.error === "no_password") return "no_password"
    setNote(r.error === "servers_unknown" ? s.why.only : r.why ?? reasonOf(r as MailState)?.why ?? (r.error === "silent" ? w.silent : c.failed))
    return "said"
  }, [c, s.why.only, lang, load, router, w.silent])

  // the opening: what was begun goes on; «Дайте новый пароль» of another screen comes straight to the two ways
  useEffect(() => {
    const had = kept(), asked = new URLSearchParams(window.location.search).get("step") === "password"
    setHave(asked && (!had.step || had.step === "why") ? { ...had, step: "way" } : had)
  }, [])
  useEffect(() => {
    if (checked.current || !known?.password || !have.asked || !address) return
    checked.current = true
    keep({ asked: false })
    void signIn(address)
  }, [known, have.asked, address, keep, signIn])

  /** The address and the consent are named to the mail at once: it says then and there when no key will ever fit this box. */
  const named = async () => {
    if (!/^\S+@\S+\.\S+$/.test(address)) { setNote(s.why.bad); return }
    if (await signIn(address) === "no_password") { keep({ address }); await load(); to("way") }
  }
  /** Step 4: the core's secure window, above this page. */
  const key = async () => {
    const init = launchData()
    setNote(null)
    if (!init) { setNote(c.inBot); return }
    setBusy(c.opening)
    const r = await actMail<{ url: string }>(lang, { do: "password" })
    if (r.ok && r.url) { checked.current = false; keep({ asked: true, address }); window.location.href = `${r.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setBusy(null)
    setNote(c.failed)
  }

  const back = BEFORE[step], side = step === "agent" ? s.withAgent : step === "self" ? s.alone : null, line = `${fill(s.step, { n: NUMBER[step] })}${side ? ` · ${side}` : ""}`
  const head = <TgBranchHead back={back ? { onPress: () => to(back), label: w.back } : { href: `/${lang}/tg`, label: w.back }} line={line} title={s.title} />
  if (state === "wait") return <div aria-busy="true" className="flex flex-col gap-3" data-app-column="" data-block="mail-connect-wait">{head}<div className="flex flex-col gap-3 px-3" data-block="mlcn0"><Skeleton className="h-44 rounded-xl" /><Skeleton className="h-32 rounded-xl" /></div></div>
  if (!known) return <MailGone absent={state?.here === false} onAgain={() => void load()} words={w} />

  const main = (words: string, press: () => void, off = false) => <Button aria-busy={busy !== null} className={BIG} disabled={busy !== null || off} onClick={press} type="button">{busy ? <Spinner aria-hidden /> : null}{busy ?? words}</Button>
  const second = (words: string, press: () => void) => <Button className={cn(BIG, "font-normal")} disabled={busy !== null} onClick={press} type="button" variant="secondary">{words}</Button>
  const a = s.agent, at = guide.stand
  const acts = step === "why" ? main(s.next, () => void named(), !address || !have.agreed)
    : step === "self" ? (have.opened ? <>{main(s.self.next, () => void key())}{second(s.self.open, () => openOutside(known.box?.passwordPage ?? GOOGLE))}</> : main(s.self.open, () => { keep({ opened: true }); openOutside(known.box?.passwordPage ?? GOOGLE) }))
    : step === "way" ? null
    : at === "idle" ? main(a.start, () => void guide.go())
    : at === "opening" ? null
    : at === "sign_in" ? main(a.signed, () => void guide.go({ go: true }))
    : at === "create" ? main(a.copied, () => void key())
    : at === "not_ready" ? <><Link className={cn(buttonVariants(), BIG)} href={`/${lang}/browser/work`}>{a.settings}</Link>{second(a.self, () => to("self"))}</>
    : at === "not_offered" ? main(a.self, () => to("self"))
    : <>{main(a.again, () => void guide.go())}{second(a.self, () => to("self"))}</>
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="mail-connect" data-step={step}>
      {head}
      <div className="flex flex-col gap-3 px-3 pt-3.5 pb-6" data-block="mail-password">
        {step === "why" ? <Why address={have.address ?? known.box?.address ?? ""} agreed={have.agreed === true} lang={lang} onAddress={(v) => keep({ address: v })} onAgree={(v) => keep({ agreed: v })} s={s.why} w={w} />
          : step === "way" ? <Ways browser={guide.browser?.here === true} lang={lang} onAgent={() => to("agent")} onSelf={() => to("self")} s={s.way} />
          : step === "agent" ? <WithAgent browser={guide.browser} s={a} stand={at} /> : <Self s={s.self} />}
        {note ? <p className="text-pretty px-3.5 text-[length:var(--fs-small)] text-destructive first-letter:uppercase" data-block="mail-connect-note" role="alert">{note}</p> : null}
      </div>
      {acts ? <div className="mt-auto px-3" data-block="mlcn6"><TgDock name="mail-password">{acts}</TgDock></div> : null}
    </div>
  )
}
