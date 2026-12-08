"use client"
// @local — the island of «Развёртывание» (core step 929): asks the build door after hydration and, while a roll-out the person started
// runs, every 3 s until it ends; an earlier version goes back on a second tap of its row (a new commit with its files — nothing is lost).

import { Rocket } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { TgGroup, TgNote, TgRow } from "../../../_components/tg-list"
import { buildAct, readBuild, when, type BuildState } from "../../../_libs/build-door"
import { fill } from "../../../_libs/words"
import type { DeployUi } from "./ui.i18n"

export function TgDeploy({ lang, ui }: { lang: string; ui: DeployUi }) {
  const [state, setState] = useState<BuildState | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState<string | null>(null)
  const load = useCallback(async () => {
    const r = await readBuild(lang)
    if (r.ok) setState(r.state); else setMsg(fill(ui.failed, { reason: r.reason }))
  }, [lang, ui.failed])
  useEffect(() => { void load() }, [load])
  const running = state?.deploy.running === true
  // a roll-out the person started: its end is read every 3 s, never in rest
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => { void load() }, 3000)
    return () => clearInterval(t)
  }, [running, load])

  const deploy = async () => {
    setBusy(true); setMsg(null)
    const d = await buildAct(lang, "deploy")
    setBusy(false)
    if (!d.ok) { setMsg(fill(ui.failed, { reason: String(d.reason ?? "?") })); return }
    await load()
  }
  const back = async (hash: string) => {
    if (armed !== hash) { setArmed(hash); return }
    setArmed(null); setBusy(true); setMsg(null)
    const d = await buildAct(lang, "rollback", hash)
    setBusy(false)
    setMsg(d.ok ? ui.rolled : fill(ui.failed, { reason: String(d.reason ?? "?") }))
    await load()
  }

  if (!state) return <TgNote>{msg ?? ui.loading}</TgNote>
  const d = state.deploy
  return (
    <>
      <TgGroup title={ui.onSite}>
        {d.onSite
          ? <TgRow hint={fill(ui.deployedAt, { t: when(d.onSite.at, lang) })} icon="rocket" title={d.onSite.subject} tone="green" />
          : <TgRow icon="rocket" title={ui.none} tone="gray" />}
      </TgGroup>
      <TgGroup aside={d.waiting.length ? String(d.waiting.length) : null} title={ui.waiting}>
        {d.waiting.length
          ? d.waiting.map((v, i) => <TgRow aside={v.hash} divided={i > 0} hint={when(v.at, lang)} icon="git-commit-horizontal" key={v.hash} title={v.subject} tone="blue" />)
          : <TgRow title={ui.nothingWaits} />}
      </TgGroup>
      <div className="flex flex-col gap-1.5" data-block="tg-deploy-go">
        <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={busy || running || d.waiting.length === 0} onClick={() => void deploy()} type="button">
          <Rocket aria-hidden className="size-5" />{running ? ui.deploying : ui.deploy}
        </Button>
        <p data-block="f5ajl" className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground text-balance">{msg ?? (d.waiting.length || running ? ui.deployNote : ui.nothingToDeploy)}</p>
      </div>
      <TgGroup title={ui.previous}>
        {d.previous.length
          ? d.previous.map((v, i) => (
            <div data-block="tg-deploy-back" key={v.hash} onClickCapture={(e) => { e.preventDefault(); if (!busy && !running) void back(v.hash) }}>
              <TgRow aside={armed === v.hash ? ui.sure : ui.back} divided={i > 0} hint={when(v.at, lang)} href="#" icon="undo-2" title={v.subject} tone="gray" />
            </div>
          ))
          : <TgRow title={ui.noPrevious} />}
      </TgGroup>
    </>
  )
}
