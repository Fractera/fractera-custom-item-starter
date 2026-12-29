"use client"
// @local — the island of «Развёртывание» (core step 929): asks the build door after hydration and, while a roll-out the person started
// runs, every 3 s until it ends; an earlier version goes back on a second tap of its row (a new commit with its files — nothing is lost).
// The re-check (Roma 4550): a press watches for 20 s even before the node writes that the roll-out began — else the button came back and
// a second press got «already running»; the time on the site is the build's, not the commit's.

import { Rocket } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list.client"
import { useClock } from "@/lib/clock.client"
import { buildAct, readBuild, when, type BuildState } from "../../../_libs/build-door"
import { fill, plural } from "../../../_libs/words"
import type { DeployUi } from "./ui.i18n"

const WATCH_MS = 20_000

export function TgDeploy({ lang, ui }: { lang: string; ui: DeployUi }) {
  useClock() // its hours are drawn again when the clock is changed
  const [state, setState] = useState<BuildState | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState<string | null>(null)
  const [watchUntil, setWatchUntil] = useState(0)
  const load = useCallback(async () => {
    const r = await readBuild(lang)
    if (r.ok) setState(r.state); else setMsg(fill(ui.failed, { reason: r.reason }))
  }, [lang, ui.failed])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) void load() }
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [load])
  const running = state?.deploy.running === true
  const watching = running || watchUntil > 0
  // a roll-out the person started: read every 3 s until it ends, never in rest
  useEffect(() => {
    if (!watching) return
    const t = setInterval(() => {
      if (watchUntil && Date.now() > watchUntil) setWatchUntil(0)
      void load()
    }, 3000)
    return () => clearInterval(t)
  }, [watching, watchUntil, load])

  const said = (d: { ok?: boolean; reason?: unknown }) => { const why = String(d.reason ?? "?"); return ui.reasons[why] ?? fill(ui.actFailed, { reason: why }) }
  const deploy = async () => {
    setBusy(true); setMsg(null)
    const d = await buildAct(lang, "deploy")
    setBusy(false)
    if (!d.ok) { setMsg(said(d)); return }
    setWatchUntil(Date.now() + WATCH_MS)
    await load()
  }
  const back = async (hash: string) => {
    if (armed !== hash) { setArmed(hash); return }
    setArmed(null); setBusy(true); setMsg(null)
    const d = await buildAct(lang, "rollback", hash)
    setBusy(false)
    if (!d.ok) { setMsg(said(d)); return }
    setMsg(ui.rolled)
    setWatchUntil(Date.now() + WATCH_MS)
    await load()
  }

  if (!state) return <TgNote>{msg ?? ui.loading}</TgNote>
  const d = state.deploy
  const something = d.waiting.length > 0 || d.uncommitted > 0
  return (
    <>
      <TgGroup title={ui.onSite}>
        {d.onSite
          ? <TgRow hint={d.onSite.deployedAt ? fill(ui.deployedAt, { t: when(d.onSite.deployedAt, lang) }) : null} icon="rocket" title={d.onSite.subject} tone="green" />
          : <TgRow icon="rocket" title={ui.none} tone="gray" />}
      </TgGroup>
      <TgGroup aside={d.waiting.length ? String(d.waiting.length) : null} title={ui.waiting}>
        {d.waiting.map((v, i) => <TgRow aside={v.hash} divided={i > 0} hint={when(v.at, lang)} icon="git-commit-horizontal" key={v.hash} title={v.subject} tone="blue" />)}
        {d.uncommitted > 0 ? <TgRow aside={plural(ui.files, d.uncommitted, lang)} divided={d.waiting.length > 0} icon="pencil" title={ui.uncommitted} tone="orange" /> : null}
        {something ? null : <TgRow title={ui.nothingWaits} />}
      </TgGroup>
      <div className="flex flex-col gap-1.5" data-block="tg-deploy-go">
        <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={busy || watching || !something} onClick={() => void deploy()} type="button">
          <Rocket aria-hidden className="size-5" />{watching ? ui.deploying : ui.deploy}
        </Button>
        <p data-block="jwhn9" className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground text-balance">{msg ?? (something || watching ? ui.deployNote : ui.nothingToDeploy)}</p>
      </div>
      <TgGroup title={ui.previous}>
        {d.previous.length
          ? d.previous.map((v, i) => (
            <div data-block="tg-deploy-back" key={v.hash} onClickCapture={(e) => { e.preventDefault(); if (!busy && !watching) void back(v.hash) }}>
              <TgRow aside={armed === v.hash ? ui.sure : ui.back} divided={i > 0} hint={when(v.at, lang)} href="#" icon="undo-2" title={v.subject} tone="gray" />
            </div>
          ))
          : <TgRow title={ui.noPrevious} />}
      </TgGroup>
    </>
  )
}
