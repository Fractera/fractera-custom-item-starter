"use client"
// @local — the island of «Почта» (core step 1011-7): asks the branch's door after hydration, names the box, sends the person to the core's secure form for its password with this launch's signed data (as «Ключи»
// does) and reads the state again when they come back. What works is said by the box itself, at that very minute. Bound to this widget.

import { AtSign, KeyRound, MailCheck, MailX, PenLine, Repeat2 } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { fill } from "../../../_libs/words"
import type { MailUi } from "./ui.i18n"

type Box = { address: string; name: string | null; moves: boolean; app: "google" | "apple" | null; personal: boolean }
type State = "live" | "absent" | "none" | "password" | "refused" | "unreachable" | "silent" | "servers" | "address"
type Answer = { ok?: boolean; state?: State; box?: Box; why?: string; url?: string; error?: string }

const I = "size-[18px]", FIELD = "h-12 rounded-xl text-base placeholder:opacity-50 md:text-base", BIG = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"
const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

export function TgMail({ lang, ui }: { lang: string; ui: MailUi }) {
  const [now, setNow] = useState<{ state: State; box: Box | null; why: string | null } | null>(null)
  const [naming, setNaming] = useState(false)
  const [address, setAddress] = useState("")
  const [sign, setSign] = useState("")
  const [hosts, setHosts] = useState<{ imap: string; imapPort: string; smtp: string; smtpPort: string } | null>(null)
  const [busy, setBusy] = useState<"check" | "name" | "password" | "moves" | null>("check")
  const [msg, setMsg] = useState<string | null>(null)
  const door = `/${lang}/tg/api/mail`

  const ask = useCallback(async (body?: object): Promise<Answer> => {
    try {
      const r = await fetch(door, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" })
      return (await r.json()) as Answer
    } catch (e) { return { ok: false, error: String(e) } }
  }, [door])
  const take = useCallback((r: Answer) => { setNow((was) => ({ state: r.ok && r.state ? r.state : "silent", box: r.box ?? (r.ok && r.state === "none" ? null : was?.box ?? null), why: r.why ?? null })) }, [])
  const check = useCallback(async () => { setBusy("check"); setMsg(null); take(await ask()); setBusy(null) }, [ask, take])
  useEffect(() => { void check() }, [check])
  // back from the secure form: a page a WebView restores from its cache asks again
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) void check() }
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [check])

  const name = async () => {
    setBusy("name"); setMsg(null)
    const r = await ask({ do: "name", address: address.trim(), name: sign.trim(), ...(hosts ? { imap: { host: hosts.imap, port: Number(hosts.imapPort) }, smtp: { host: hosts.smtp, port: Number(hosts.smtpPort) } } : {}) })
    setBusy(null)
    if (r.state === "address") { setMsg(ui.badAddress); return }
    if (r.state === "servers") { setHosts((h) => h ?? { imap: "", imapPort: "993", smtp: "", smtpPort: "465" }); return }
    take(r)
    if (r.box) { setNaming(false); setHosts(null) }
  }
  const password = async () => {
    const init = launch()
    if (!init) { setMsg(ui.inBot); return }
    setBusy("password"); setMsg(null)
    const r = await ask({ do: "password", link: now?.box?.app === "google" })
    if (r.ok && r.url) { window.location.href = `${r.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setBusy(null)
    setMsg(fill(ui.openFailed, { reason: r.error ?? "?" }))
  }
  const moves = async (on: boolean) => {
    if (!now?.box) return
    setBusy("moves")
    take(await ask({ do: "name", address: now.box.address, name: now.box.name ?? "", moves: on }))
    setBusy(null)
  }
  const other = () => { setAddress(""); setSign(now?.box?.name ?? ""); setHosts(null); setMsg(null); setNaming(true) }

  if (!now) return <div aria-busy="true" className="flex items-center gap-3 px-4 py-3 text-muted-foreground" data-block="tg-mail-wait"><Spinner className="size-4" />{ui.loading}</div>
  const said = msg ? <p className="px-4 text-[length:var(--fs-small)] text-destructive" data-block="tg-mail-said" role="alert">{msg}</p> : null
  const box = now.box, again = <Button className={BIG} disabled={busy !== null} onClick={() => void check()} variant="secondary">{busy === "check" ? <Spinner className="size-4" /> : null}{busy === "check" ? ui.checking : ui.again}</Button>
  if (now.state === "absent") return <TgNote>{ui.absent}</TgNote>
  if (now.state === "silent" && !box) return <div className="flex flex-col gap-3" data-block="tg-mail-silent"><TgNote>{ui.silent}</TgNote>{again}</div>

  if (!box || naming) {
    const host = (key: "imap" | "smtp", label: string) => hosts ? (
      <div className="grid grid-cols-[1fr_5.5rem] items-end gap-2" data-block="tg-mail-server" key={key}>
        <Field data-block="bizk4"><FieldLabel htmlFor={`tg-mail-${key}`}>{label}</FieldLabel><Input autoCapitalize="none" autoCorrect="off" className={FIELD} id={`tg-mail-${key}`} onChange={(e) => setHosts({ ...hosts, [key]: e.target.value })} placeholder={`${key}.example.com`} spellCheck={false} value={hosts[key]} /></Field>
        <Input aria-label={`${label}: ${ui.port}`} className={`${FIELD} tabular-nums`} inputMode="numeric" maxLength={5} onChange={(e) => setHosts({ ...hosts, [`${key}Port`]: e.target.value.replace(/\D/g, "") })} value={hosts[`${key}Port`]} />
      </div>
    ) : null
    const full = /^\S+@\S+\.\S+$/.test(address.trim()) && (!hosts || Boolean(hosts.imap.trim() && hosts.smtp.trim() && hosts.imapPort && hosts.smtpPort))
    return (
      <form className="flex flex-col gap-4" data-block="tg-mail-name" onSubmit={(e) => { e.preventDefault(); if (full && !busy) void name() }}>
        <p className="px-4 text-[length:var(--fs-body)] text-pretty leading-normal" data-block="tg-mail-lead">{ui.lead}</p>
        <FieldGroup data-block="s5hv2" className="gap-4 rounded-xl bg-[var(--tg-card)] p-4">
          <Field data-block="s1608"><FieldLabel htmlFor="tg-mail-address">{ui.address}</FieldLabel><Input autoCapitalize="none" autoComplete="email" autoCorrect="off" className={FIELD} id="tg-mail-address" inputMode="email" maxLength={254} onChange={(e) => { setAddress(e.target.value); setHosts(null); setMsg(null) }} placeholder={ui.addressHint} spellCheck={false} type="email" value={address} /></Field>
          <Field data-block="ebxyk"><FieldLabel htmlFor="tg-mail-sign">{ui.sign}</FieldLabel><Input autoComplete="name" className={FIELD} id="tg-mail-sign" maxLength={80} onChange={(e) => setSign(e.target.value)} placeholder={ui.signHint} value={sign} /></Field>
          {hosts ? <div className="flex flex-col gap-3" data-block="tg-mail-servers"><FieldDescription>{ui.serversHint}</FieldDescription>{host("imap", ui.imap)}{host("smtp", ui.smtp)}</div> : null}
        </FieldGroup>
        {said}
        <Button className={BIG} disabled={!full || busy !== null} type="submit">{busy === "name" ? <Spinner className="size-4" /> : null}{busy === "name" ? ui.checking : ui.next}</Button>
        {box ? <Button className={BIG} disabled={busy !== null} onClick={() => setNaming(false)} type="button" variant="ghost">{ui.cancel}</Button> : null}
      </form>
    )
  }

  const live = now.state === "live", wants = now.state === "password" || now.state === "refused"
  return (
    <>
      <TgGroup>
        {/* the state stands under the address: beside a long one there is no room for it */}
        <TgRowView hint={busy === "check" ? ui.checking : now.state === "silent" ? null : ui.states[now.state as keyof MailUi["states"]]} media={live ? <MailCheck aria-hidden className={I} /> : <MailX aria-hidden className={I} />} title={box.address} tone={live ? "green" : wants ? "orange" : "red"} />
        <TgRowView aside={box.name ?? ui.noSign} divided media={<PenLine aria-hidden className={I} />} title={ui.signRow} tone="blue" />
      </TgGroup>
      {live ? <TgNote>{ui.live}</TgNote> : now.state === "silent" ? <TgNote>{ui.silent}</TgNote> : now.why && now.state !== "refused" ? <TgNote><span className="block first-letter:uppercase">{now.why}.</span></TgNote> : null}
      {wants && box.app ? <TgNote>{ui.app[box.app]}</TgNote> : null}
      {said}
      {wants ? <Button className={BIG} disabled={busy !== null} onClick={() => void password()}>{busy === "password" ? <Spinner className="size-4" /> : <KeyRound aria-hidden className="size-4" />}{busy === "password" ? ui.opening : ui.password}</Button> : null}
      {!live && !wants ? again : null}
      <TgGroup>
        {live && box.personal ? (
          <TgRowView hint={ui.movesHint} marks={<Switch aria-label={ui.moves} checked={box.moves} disabled={busy !== null} onCheckedChange={(on) => void moves(on)} />} media={<AtSign aria-hidden className={I} />} title={ui.moves} tone="orange" />
        ) : null}
        {live ? <TgRowView aside={busy === "password" ? ui.opening : null} divided={box.personal} media={<KeyRound aria-hidden className={I} />} onPress={() => { if (!busy) void password() }} title={ui.passwordNew} tone="gray" /> : null}
        <TgRowView divided={live} media={<Repeat2 aria-hidden className={I} />} onPress={other} title={ui.other} tone="gray" />
      </TgGroup>
    </>
  )
}
