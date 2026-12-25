"use client"
// @local — the island of «Домен» (core step 951-4): asks the branch's door after hydration, checks a name 400 ms after the last letter, and
// after «Сменить имя» says goodbye — the old address dies under this very page, so the person comes back by the bot's button. A domain is
// connected or let go on a second tap of its row, like an earlier version of «Развёртывание».

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Small } from "@/components/ui/typography"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list.client"
import { checkName, domainAct, readDomain, type DomainState, type NameCheck } from "../../../_libs/domain-door"
import { fill } from "../../../_libs/words"
import type { DomainUi } from "./ui.i18n"

export function TgDomain({ lang, ui }: { lang: string; ui: DomainUi }) {
  const [state, setState] = useState<DomainState | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [check, setCheck] = useState<NameCheck | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [armed, setArmed] = useState<string | null>(null)
  const [moved, setMoved] = useState<string | null>(null)
  const [said, setSaid] = useState<string | null>(null)
  const why = useCallback((r: string | undefined) => ui.reasons[r ?? "?"] ?? fill(ui.actFailed, { reason: r ?? "?" }), [ui])
  const load = useCallback(async () => {
    const r = await readDomain(lang)
    if (r.ok) { setState(r.state); setMsg(null) } else setMsg(ui.reasons[r.reason] ?? fill(ui.failed, { reason: r.reason }))
  }, [lang, ui])
  useEffect(() => { void load() }, [load])

  const value = name.trim().toLowerCase()
  useEffect(() => {
    setCheck(null)
    if (!value || value === state?.name) return
    let live = true
    const t = setTimeout(() => { void checkName(lang, value).then((c) => { if (live) setCheck(c) }) }, 400)
    return () => { live = false; clearTimeout(t) }
  }, [value, lang, state?.name])

  const rename = async () => {
    setBusy("rename"); setSaid(null)
    const r = await domainAct(lang, "rename", value)
    setBusy(null)
    if (r.ok && r.url) setMoved(r.url.replace(/^https:\/\//, "")); else setSaid(why(r.reason))
  }
  const take = async (act: "attach" | "detach", d: string) => {
    if (armed !== d) { setArmed(d); return }
    setArmed(null); setBusy(d); setSaid(null)
    const r = await domainAct(lang, act, d)
    setBusy(null)
    setSaid(!r.ok ? why(r.reason) : r.add?.length ? `${ui.records} ${r.add.map((a) => `${a.type} ${a.name} → ${a.value}`).join(" · ")}` : act === "attach" ? ui.connected : null)
    await load()
  }

  if (moved) {
    return (
      <div className="flex flex-col gap-3" data-block="tg-domain-moved">
        <TgGroup><TgRow hint={moved} icon="globe" title={ui.moving} /></TgGroup>
        <TgNote>{ui.movingHint}</TgNote>
        <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" onClick={() => tgPost("web_app_close")} type="button">{ui.close}</Button>
      </div>
    )
  }
  if (!state) return <TgNote>{msg ?? ui.loading}</TgNote>
  const word = !value || value === state.name ? null : !check ? ui.checking : check.free ? ui.free : check.reason === "taken" ? fill(ui.taken, { names: check.suggestions?.join(", ") || "—" }) : ui.badShape
  return (
    <>
      <TgGroup title={ui.now}>
        {state.host
          ? <TgRow external hint={ui.nowHint} href={`https://${state.host}`} icon="globe" title={state.host} />
          : <TgRow hint={ui.noAddressHint} icon="globe" title={ui.noAddress} tone="gray" />}
      </TgGroup>
      {state.rename === "root" || state.rename === "not-born" ? <TgNote>{ui.reasons[state.rename]}</TgNote> : (
        <TgGroup title={ui.name}>
          <div className="flex flex-col gap-3 px-4 py-3.5" data-block="tg-domain-name">
            <InputGroup className="h-11 rounded-[10px]">
              <InputGroupInput aria-label={ui.name} autoCapitalize="none" autoCorrect="off" className="text-base" disabled={Boolean(busy)} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder={ui.placeholder} spellCheck={false} value={name} />
              {state.zone ? <InputGroupAddon align="inline-end"><InputGroupText>.{state.zone}</InputGroupText></InputGroupAddon> : null}
            </InputGroup>
            {word ? <Small className={check && !check.free ? "text-destructive" : undefined} data-block="tg-domain-check" role="status">{word}</Small> : null}
            <Button className="h-11 w-full rounded-[10px] text-[length:var(--fs-body)]" disabled={Boolean(busy) || Boolean(state.rename) || !check?.free} onClick={() => void rename()} type="button">{busy === "rename" ? ui.renaming : ui.rename}</Button>
            <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-domain-note">{state.rename ? ui.reasons[state.rename] ?? state.rename : ui.renameNote}</p>
            {state.lastMove ? <p className="text-[length:var(--fs-small)] text-destructive" data-block="tg-domain-last">{state.lastMove}</p> : null}
          </div>
        </TgGroup>
      )}
      {state.domainsAllowed ? (
        <TgGroup title={ui.own}>
          {state.domains.length ? state.domains.map((d, i) => {
            const act = d.state === "ready" ? "attach" : d.state === "current" ? "detach" : null
            const row = <TgRow aside={armed === d.name ? ui.sure : null} dim={!act} divided={i > 0} hint={busy === d.name ? ui.connecting : ui.states[d.state]} href={act ? "#" : null} icon="link" title={d.name} tone={act ? "green" : "gray"} />
            return act
              ? <div data-block="tg-domain-take" key={d.name} onClickCapture={(e) => { e.preventDefault(); if (!busy) void take(act, d.name) }}>{row}</div>
              : <div data-block="tg-domain-closed" key={d.name}>{row}</div>
          }) : <TgRow title={ui.ownNone} />}
        </TgGroup>
      ) : null}
      {said ? <Small className="px-4" data-block="tg-domain-said" role="status">{said}</Small> : null}
      {state.rename === "root" ? null : <TgNote>{state.domainsAllowed ? ui.ownFoot : ui.ownHome}</TgNote>}
    </>
  )
}
