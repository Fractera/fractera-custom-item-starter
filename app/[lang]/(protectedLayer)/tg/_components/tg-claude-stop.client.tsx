"use client"
// @local — the Mini App home's one screen while the Claude account of this element's agent stands; nothing else would work then.
// Core step 944-4. Roma, 2026-12-10 (Telegram 204): «Если приложение пользоваться всё равно невозможно то наличие любых других его
// интерактивных элементов запутает»; 206: on the node's subscription the way is the main agent, «все … элементы синхронно обновлены»;
// switching to another own account stays, with one quiet line about the risk. The mocks S1, S2, S3, S5 — «в целом правильно» (223).
// The gate asks the branch's door once; while the account works it renders the home as it is.

import { startTransition, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Metric, Small } from "@/components/ui/typography"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { askDoor } from "@/lib/early-door.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import type { TgClaudeStopUi } from "./tg-claude-stop.i18n"

/** `said` (993-11-5) — the very words the element's bot says about it in Telegram; an older core gives none. */
export type ClaudeStop = { kind: "five" | "week" | "inactive" | "none"; until: string | null; login: "node" | "own"; plan: string | null; together: number; mainBot: string | null; said?: string | null }
export type ClaudeStopGot = { stop: ClaudeStop; signIn: string | null; email: string | null; viewer: "architect" | "admin" | null }

const pad = (v: number) => String(v).padStart(2, "0")
function left(ms: number, days: string): string {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  return `${d ? `${d} ${days} ` : ""}${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

/** The home, or — while the account stands — its one screen. */
export function TgStopGate({ lang, ui, children }: { lang: string; ui: TgClaudeStopUi; children: React.ReactNode }) {
  const [got, setGot] = useState<ClaudeStopGot | null>(null)
  useEffect(() => {
    let live = true
    askDoor<{ ok?: boolean; viewer?: ClaudeStopGot["viewer"]; agent?: { stop?: ClaudeStop | null; signIn?: string | null; email?: string | null } }>(`/${lang}/tg/api/agent`)
      .then(({ body: b }) => {
        const a = live && b?.ok ? b.agent : null, stop = a?.stop
        if (stop) startTransition(() => setGot({ stop, signIn: a.signIn ?? null, email: a.email ?? null, viewer: b.viewer ?? null }))
      })
      .catch(() => {})
    return () => { live = false }
  }, [lang])
  return got ? <TgClaudeStop got={got} ui={ui} /> : <>{children}</>
}

/** `onSignIn` (993-11-5): a matter's chat opens the core's sign-in in its own window; without it the page is left for the core's. */
export function TgClaudeStop({ got, ui, onSignIn }: { got: ClaudeStopGot; ui: TgClaudeStopUi; onSignIn?: (url: string) => void }) {
  const { stop } = got
  const limit = stop.kind === "five" || stop.kind === "week"
  const node = stop.login === "node"
  const invited = node && got.viewer !== "architect"
  const [cd, setCd] = useState<string | null>(null)
  useEffect(() => {
    if (!limit || !stop.until) return
    const at = Date.parse(stop.until)
    const tick = () => {
      const ms = at - theClock().now()
      if (ms <= 0) { window.clearInterval(t); window.setTimeout(() => window.location.reload(), 3000); return }
      setCd(left(ms, ui.days))
    }
    const t = window.setInterval(tick, 1000)
    tick()
    return () => window.clearInterval(t)
  }, [limit, stop.until, ui.days])
  const plan = stop.plan ? ui.planNames[stop.plan] : undefined
  const who = node ? ui.nodeWho : [got.email, plan].filter(Boolean).join(" · ")
  const why = limit ? (stop.kind === "five" ? ui.five : ui.week).replace("{sub}", node ? ui.subNode : ui.subOwn) : stop.kind === "none" ? ui.noneWhy : ui.inactiveWhy
  const open = (url: string) => tgPost("web_app_open_link", { url })
  return (
    <div className="flex flex-col gap-3" data-block="tg-claude-stop" data-stop={stop.kind}>
      <div className="flex flex-col gap-1.5 rounded-xl bg-(--tg-tile-red) px-4 py-4 text-(--tg-tile-fg)" data-block="tg-claude-stop-card">
        {who ? <Small data-block="tgcs1" className="text-(--tg-tile-fg)/85">{who}</Small> : null}
        <Metric data-block="tgcs2" className="text-[length:var(--fs-h2)]">{limit ? ui.out : stop.kind === "none" ? ui.none : ui.inactive}</Metric>
        <span className="font-semibold text-[length:var(--fs-body)] text-pretty">{why}</span>
        {cd ? <Metric data-block="tgcs3" className="text-[length:var(--fs-h3)] tabular-nums">{cd}</Metric> : null}
      </div>
      {node ? <span className="px-1 text-[length:var(--fs-body)] text-pretty">{invited ? ui.invited : ui.nodeNote}</span> : null}
      {node && !invited && stop.mainBot ? (
        <Button data-block="tg-claude-stop-main" onClick={() => tgPost("web_app_open_tg_link", { path_full: `/${String(stop.mainBot).split("t.me/").pop()}` })} size="lg" type="button">{ui.toMain}</Button>
      ) : null}
      {!node && got.signIn ? (
        <Button data-block="tg-claude-stop-go" onClick={() => { const url = got.signIn ?? ""; if (onSignIn) onSignIn(url); else window.location.assign(`${url}${window.location.hash}`) }} size="lg" type="button">{limit ? ui.switchAccount : ui.signIn}</Button>
      ) : null}
      {!node && limit ? (
        <Small data-block="tgcs4" className="px-1 text-pretty">
          {[plan ? ui.planIs.replace("{plan}", plan) : "", stop.plan === "ultra" ? "" : stop.plan === "max" ? ui.upMax : ui.upPro].filter(Boolean).join(" ")}{" "}
          <Button className="h-auto p-0 font-semibold" onClick={() => open("https://claude.com/pricing")} type="button" variant="link">{ui.plans}</Button>
        </Small>
      ) : null}
      {!node && stop.kind === "inactive" ? (
        <Button className="h-auto self-start p-0 font-semibold" onClick={() => open("https://claude.ai/settings/billing")} type="button" variant="link">{ui.pay}</Button>
      ) : null}
      {!node ? <Small data-block="tgcs5" className="px-1 text-pretty opacity-85">{ui.warn}</Small> : null}
    </div>
  )
}
