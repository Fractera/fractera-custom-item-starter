"use client"
// @local — the top of this element's Mini App home, the same as the top of the node's Pult (node step 840-4; the owner's mock A, Telegram 969,
// 971: «небо и земля от того как выглядит верхняя часть твоего пульта»): «● элемент в сети · обновлено», the card «Агент элемента» (model ·
// effort, its own account, the badge; a tap opens the model choice), «Топливо подписки» — the context window big with its bar and the
// 5-hour and 7-day use in two columns. Above them, under the plates of the home, «Ждёт вас» and «Уведомления» (core step 1015; Roma, 2026-12-26, Telegram 4860:
// they were hidden under the fuel). One answer of the branch's door `../api/agent`; ↻ in the head asks again.

import { ChevronRight } from "lucide-react"
import { startTransition, useCallback, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Eyebrow, Metric, Small } from "@/components/ui/typography"
import { theClock } from "@/lib/clock-window.mjs"
import { useClock } from "@/lib/clock.client"
import { askDoor } from "@/lib/early-door.mjs"
import { cn } from "@/lib/utils"
import { askWaits, lastWaits } from "@/lib/waits/door.client"
import { repeated, type Waits } from "@/lib/waits/face"
import type { Agent } from "./tg-agent.client"
import type { TgAgentUi } from "./tg-agent.i18n"
import { TgModelPick } from "./tg-model-pick.client"
import { TgWait, type WaitAsk, type WaitNotice } from "./tg-wait.client"
import type { TgWaitUi } from "./tg-wait.i18n"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"

type Window = { used: number; resetsAt: string | null } | null
type Claude = { state: "ok" | "none" | "inactive" | "limit"; until: string | null; at: string | null }
type Answer = { agent: Agent & { email?: string | null; claude?: Claude; signIn?: string | null }; live: boolean; context: { percent: number; size: number | null; used?: number | null } | null; limits: { fiveHour: Window; sevenDay: Window } | null; asks?: WaitAsk[]; notices?: WaitNotice[]; natives?: { name: string; description: string | null; on: boolean }[] }

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (h, k: string) => (k in v ? String(v[k]) : h))
/** The Pult's rule of the context colour: calm to half, warm to three quarters, hot after. */
const heat = (p: number) => (p < 50 ? "green" : p < 75 ? "orange" : "red") as "green" | "orange" | "red"
const TEXT = { green: "text-(--tg-tile-green)", orange: "text-(--tg-tile-orange)", red: "text-(--tg-tile-red)" }
const BAR = { green: "[&>[data-slot=progress-indicator]]:bg-(--tg-tile-green)", orange: "[&>[data-slot=progress-indicator]]:bg-(--tg-tile-orange)", red: "[&>[data-slot=progress-indicator]]:bg-(--tg-tile-red)" }

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5" data-block="tg-home-group">
      <Eyebrow data-block="tgh01" className="px-4 text-muted-foreground tracking-wider">{title}</Eyebrow>
      {children}
    </section>
  )
}

/** 841: one native element — the name, what it does, and «выключен» when it sleeps; cards only, nothing to open. */
function Native({ n, i, ui }: { n: { name: string; description: string | null; on: boolean }; i: number; ui: TgAgentUi }) {
  return (
    <div className={cn("flex flex-col gap-0.5 px-4 py-3", i > 0 && "border-border border-t")} data-block="tg-home-native">
      <span className="flex items-center justify-between gap-2 font-medium text-[length:var(--fs-body)]">{n.name}{n.on ? null : <Badge data-block="sqtur" variant="secondary">{ui.off}</Badge>}</span>
      {n.description ? <Small data-block="tgh13" className="line-clamp-2">{n.description}</Small> : null}
    </div>
  )
}

/** 898-6 (core step 898; Roma 3034: «вместо информации о том какая у него подписка будет показано окно аналогичное … лимит исчерпан»): the
 *  account the agent runs on does not work — crimson in place of the fuel; «Войти в Claude» goes to the core's sign-in page, carrying this
 *  launch's signed data (the hash), so the core checks the same bot. No link (the node's account) — who signs it in, in one line. */
function ClaudeOut({ c, signIn, ui }: { c: Claude; signIn: string | null; ui: TgAgentUi }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-(--tg-tile-red) px-4 py-4 text-(--tg-tile-fg)" data-block="tg-home-claude-out" data-claude-state={c.state}>
      <Metric data-block="tghc1" className="text-[length:var(--fs-h2)]">{c.state === "none" ? ui.none : ui.inactive}</Metric>
      <span className="text-[length:var(--fs-body)] text-pretty">{c.state === "none" ? ui.noneWhy : ui.inactiveWhy}</span>
      {signIn
        ? <Button className="mt-1 bg-(--tg-tile-fg) text-(--tg-tile-red) hover:bg-(--tg-tile-fg)/90" data-block="tg-home-claude-signin" onClick={() => window.location.assign(`${signIn}${window.location.hash}`)} size="lg">{ui.signIn}</Button>
        : <span className="text-[length:var(--fs-small)] text-pretty opacity-90">{ui.nodeOnly}</span>}
    </div>
  )
}

/** 918-0 (Roma, Telegram 4098, 4100: «если вдруг я хочу сменить аккаунт … нужна кнопка сменить подписку»): the core's same form as «Войти в
 *  Claude», opened while the account works — Claude Code signs a new account in over the old one, and the old one keeps working until the
 *  new key is accepted (measured 2026-12-06, Claude Code 2.1.337). Only where the core gives the link: its own account, never the node's. */
function AccountSwitch({ signIn, ui }: { signIn: string; ui: TgAgentUi }) {
  return (
    <div className="flex flex-col gap-1.5 border-border border-t px-4 pt-3 pb-4" data-block="tg-account-switch">
      <span className="text-[length:var(--fs-small)] text-muted-foreground">{ui.accountPick}</span>
      <Button data-block="tg-account-switch-go" onClick={() => window.location.assign(`${signIn}${window.location.hash}`)} size="sm" type="button" variant="outline">{ui.switchAccount}</Button>
      <span className="text-[length:var(--fs-small)] text-pretty text-muted-foreground">{ui.switchAccountWhy}</span>
    </div>
  )
}

/** 1013-4: the same heights as the answer below (measured at 390 px), so nothing under it moves when it comes. */
function AgentWait() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6" data-block="tg-home-agent-wait">
      <Skeleton className="h-[8.5rem] w-full rounded-xl" />
      <Skeleton className="-mt-4 ml-4 h-[1.3rem] w-40" />
      <Skeleton className="h-[5.9rem] w-full rounded-xl" />
      <div className="flex flex-col gap-1.5" data-block="tg-home-agent-wait-fuel">
        <Skeleton className="ml-4 h-[1.1rem] w-32" />
        <Skeleton className="h-[8.2rem] w-full rounded-xl" />
        <Skeleton className="h-[6.9rem] w-full rounded-xl" />
      </div>
    </div>
  )
}

export function TgHomeAgent({ lang, ui, waitUi, dialogUi }: { lang: string; ui: TgAgentUi; waitUi: TgWaitUi; dialogUi: AppDialogUi }) {
  const [got, setGot] = useState<Answer | "loading" | "error">("loading")
  const clock = useClock(), [at, setAt] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const [waits, setWaits] = useState<Waits | null>(() => lastWaits())
  const load = useCallback((fresh = true) => {
    askDoor<{ ok?: boolean } & Partial<Answer>>(`/${lang}/tg/api/agent`, { fresh })
      // 1013: a transition — an early answer is drawn after the screen is awake, never in one piece with its waking
      .then(({ body: b }) => startTransition(() => { setGot(b?.ok && b.agent ? (b as Answer) : "error"); setAt(theClock().now()) }))
      .catch(() => setGot("error"))
    void askWaits(lang, fresh).then((w) => { if (w) startTransition(() => setWaits(w)) })
  }, [lang])
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") load() } // answered in a matter or in the bot — gone from here
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [load])
  // a notice that repeats a question of «Ждёт вас» is closed as «Понятно» closes it: the question is answered there, and nothing of it stays behind
  const twice = got !== "loading" && got !== "error" ? repeated(got.notices ?? [], waits?.matters ?? []).map((n) => n.id).join(" ") : ""
  useEffect(() => { for (const id of twice.split(" ").filter(Boolean)) void fetch(`/${lang}/tg/api/agent`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act: "seen", id, lang }) }).catch(() => null) }, [twice, lang])
  useEffect(() => {
    load(false) // the answer the screen's first frame already asked for
    const again = () => load()
    window.addEventListener("tg-refresh", again)
    return () => window.removeEventListener("tg-refresh", again)
  }, [load])

  if (got === "loading") return <AgentWait />
  const time = at ? clock.hour(at, lang) : ""
  const said = got === "error" ? null : got, hidden = new Set(twice.split(" "))
  // 893 (Roma 2827, 2849, 2860, 2864): two carousels — what waits for the person's hands and the notices; a card opens its window
  const rows = <TgWait asks={said?.asks ?? []} dialogUi={dialogUi} lang={lang} notices={(said?.notices ?? []).filter((n) => !hidden.has(n.id))} reload={() => load()} title={(n) => (n ? fill(ui.asksCount, { n }) : ui.asks)} ui={waitUi} waits={waits} />
  if (got === "error") return <>{rows}<Small data-block="tg-home-agent-error" className="px-4">{ui.noAnswer}</Small></>
  const a = got.agent
  const c = got.context
  const model = a.ultracode ? "Ultracode" : a.model ? `${a.model.charAt(0).toUpperCase()}${a.model.slice(1)}` : ui.defaultModel
  const w = (x: Window, title: string) => (
    <div className="flex min-w-0 flex-col gap-1" data-block="tg-home-limit">
      <Small data-block="tgh02">{title}</Small>
      <Metric data-block="tgh03" className="text-[length:var(--fs-h3)] tabular-nums">{x ? `${x.used} %` : "—"}</Metric>
      {x ? <Progress aria-label={title} className={cn("h-1.5", x.used >= 85 && BAR.red)} value={Math.min(100, x.used)} /> : null}
      <Small data-block="tgh04">{x?.resetsAt ? fill(ui.resets, { time: clock.say(new Date(x.resetsAt).getTime(), lang, { weekday: "short", hour: "2-digit", minute: "2-digit" }) }) : ui.notMeasured}</Small>
    </div>
  )
  const out = a.claude && (a.claude.state === "none" || a.claude.state === "inactive") ? a.claude : null
  return (
    <div className="flex flex-col gap-6" data-block="tg-home-agent">
      {rows}
      <Small data-block="tg-home-online" className="-mt-4 flex items-center gap-1.5 px-4">
        <span aria-hidden className="size-1.5 rounded-full bg-(--tg-tile-green)" />
        {fill(ui.online, { time })}
      </Small>
      <Collapsible className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-home-agent-card" onOpenChange={setOpen} open={open}>
        <CollapsibleTrigger className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-muted">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Small data-block="tgh05">{ui.agent}</Small>
            <span className="truncate font-semibold text-[length:var(--fs-body)]">{model}{a.effort && !a.ultracode ? ` · ${ui.effort} ${a.effort}` : ""}</span>
            <Small data-block="tgh06" className="truncate">{a.email ?? (a.account === "own" ? ui.own : a.account === "node" ? ui.node : ui.notSigned)}</Small>
          </span>
          <Badge data-block="kghpv" data-agent-mode={a.mode} variant={a.mode === "coding" ? "default" : "secondary"}>{ui.badge[a.mode]}</Badge>
          <ChevronRight aria-hidden className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-90")} />
        </CollapsibleTrigger>
        <CollapsibleContent data-block="t8zgb">
          {open ? <TgModelPick agent={a} lang={lang} onDone={() => load()} ui={ui} /> : null}
          {open && a.signIn && !out ? <AccountSwitch signIn={a.signIn} ui={ui} /> : null}
        </CollapsibleContent>
      </Collapsible>
      <Group title={ui.fuel}>
        {out ? <ClaudeOut c={out} signIn={a.signIn ?? null} ui={ui} /> : null}
        <div className="flex flex-col gap-1 rounded-xl bg-[var(--tg-card)] px-4 py-3" data-block="tg-home-context">
          <Small data-block="tgh07">{c?.size ? fill(ui.windowOf, { size: c.size.toLocaleString(lang) }) : ui.window}</Small>
          {c ? (
            <>
              <Metric data-block="tgh08" className={cn("text-[length:var(--fs-h1)] tabular-nums", TEXT[heat(c.percent)])}>{c.percent} %</Metric>
              <Progress aria-label={ui.window} className={cn("h-2", BAR[heat(c.percent)])} value={Math.min(100, c.percent)} />
              {c.used != null && c.size ? <Small data-block="tgh09" className="tabular-nums">{fill(ui.usedOf, { used: c.used.toLocaleString(lang), size: c.size.toLocaleString(lang) })}</Small> : null}
            </>
          ) : <Small data-block="tgh10">{ui.noWindow}</Small>}
        </div>
        {out ? null : (
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-[var(--tg-card)] px-4 py-3" data-block="tg-home-limits">
            {w(got.limits?.fiveHour ?? null, ui.fiveHour)}
            {w(got.limits?.sevenDay ?? null, ui.sevenDay)}
          </div>
        )}
      </Group>
    </div>
  )
}

/** 841 (the owner, Telegram 963, 992, 993): «Нативные элементы» — the node's native elements, two cards and «Ещё · N», at the very bottom of
 *  home: the least used part. Its own question to the branch's door; nothing to open. */
export function TgNatives({ lang, ui }: { lang: string; ui: TgAgentUi }) {
  const [natives, setNatives] = useState<{ name: string; description: string | null; on: boolean }[]>([])
  useEffect(() => {
    let live = true
    askDoor<{ ok?: boolean; natives?: { name: string; description: string | null; on: boolean }[] }>(`/${lang}/tg/api/agent`)
      .then(({ body: b }) => { if (live && b?.ok) startTransition(() => setNatives(b.natives ?? [])) })
      .catch(() => {})
    return () => { live = false }
  }, [lang])
  return (
    natives.length ? (
        <Group title={ui.natives}>
          <Collapsible className="flex flex-col overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="tg-home-natives">
            {natives.slice(0, 2).map((n, i) => <Native i={i} key={n.name} n={n} ui={ui} />)}
            <CollapsibleContent data-block="t8f6i" className="flex flex-col">{natives.slice(2).map((n, i) => <Native i={i + 2} key={n.name} n={n} ui={ui} />)}</CollapsibleContent>
            {natives.length > 2 ? (
              <CollapsibleTrigger className="group border-border border-t px-4 py-3 text-left text-[length:var(--fs-body)] text-primary">
                <span className="group-data-[state=open]:hidden">{fill(ui.more, { n: natives.length - 2 })}</span>
                <span className="hidden group-data-[state=open]:inline">{ui.less}</span>
              </CollapsibleTrigger>
            ) : null}
          </Collapsible>
        </Group>
      ) : null
  )
}
