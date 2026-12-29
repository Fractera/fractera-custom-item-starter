"use client"
// @local — the island of GitHub (core step 929): asks the build door after hydration; the repository's row opens it on GitHub through
// Telegram (`web_app_open_link`), «Новое на GitHub» asks GitHub and takes what is new, the one blue button sends. Mock b9a43714.
// Core step 938-5 (Roma 4872, mocks approved on card 7684a62f: «Это то что нужно»): over «Подключить GitHub» the row «Свой ключ элемента»
// — the element's OWN GitHub key (its account, its end date); the row opens the core's secure form with this launch's signed data, as a
// row of «Ключи» does, and comes back here after «Сохранить» or «Назад»; with no key at all the blue button pales under «Сначала ключ».

import { Github, Upload } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { tgPost } from "@/components/tg/tg-bridge.client"
import { useInsideTelegram } from "../../../_components/tg-to-chat.client"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list.client"
import { theClock } from "@/lib/clock-window.mjs"
import { useClock } from "@/lib/clock.client"
import { buildAct, readBuild, when, type BuildKey, type BuildState } from "../../../_libs/build-door"
import { fill, plural } from "../../../_libs/words"
import type { GithubUi } from "./ui.i18n"

const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

/** The row's words: its account and end date as GitHub said when the key was saved; none — the node's shared key may stand in. */
function keyRow(k: BuildKey | undefined, ui: GithubUi, lang: string, opening: boolean) {
  const date = (iso: string) => { const at = Date.parse(iso); return Number.isNaN(at) ? iso.slice(0, 10) : theClock().say(at, lang, { day: "numeric", month: "short" }) }
  return {
    title: k?.own && k.login ? k.login : ui.keyOwn,
    hint: k?.own ? ui.keyOwnHint : k?.node ? ui.keyNodeHint : undefined,
    aside: opening ? ui.opening : !k?.own ? ui.keyNone : k.expired ? ui.keyExpired : k.expires ? fill(ui.keyUntil, { date: date(k.expires) }) : ui.keyForever,
    tone: (k?.own && !k.expired ? "green" : "orange") as "green" | "orange",
  }
}

export function TgGithub({ lang, ui }: { lang: string; ui: GithubUi }) {
  useClock() // its hours are drawn again when the clock is changed
  const [state, setState] = useState<BuildState | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState<"push" | "pull" | "connect" | null>(null)
  const [opening, setOpening] = useState(false)
  const load = useCallback(async () => {
    const r = await readBuild(lang)
    if (r.ok) setState(r.state); else setMsg(fill(ui.failed, { reason: r.reason }))
  }, [lang, ui.failed])
  useEffect(() => { void load() }, [load])
  const inside = useInsideTelegram()
  const connecting = state?.github.connecting === true
  // the repository the person asked for is being made: its end is read every 3 s, never in rest (929 re-check)
  useEffect(() => {
    if (!connecting) return
    const t = setInterval(() => { void load() }, 3000)
    return () => clearInterval(t)
  }, [connecting, load])
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) { setOpening(false); void load() } }
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [load])

  const act = async (what: "push" | "pull" | "connect") => {
    setBusy(what); setMsg(null)
    const d = await buildAct(lang, what)
    setBusy(null)
    if (!d.ok) { const why = String(d.reason ?? "?"); setMsg(ui.reasons[why] ?? fill(ui.actFailed, { reason: why })); return }
    if (what === "pull") setMsg(typeof d.behind === "number" && d.behind > 0 ? plural(ui.pulled, d.behind, lang) : ui.upToDate)
    await load()
  }

  // 938-5: the core gives a one-time address of its form; the launch's signed data goes with it (the form's second lock)
  const enterKey = async () => {
    const init = launch()
    if (!init) { setMsg(ui.inBot); return }
    setOpening(true); setMsg(null)
    const d = await buildAct(lang, "key")
    if (d.ok && typeof d.url === "string") { window.location.href = `${d.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setOpening(false)
    const why = String(d.reason ?? "?"); setMsg(ui.reasons[why] ?? fill(ui.openFailed, { reason: why }))
  }

  if (!state) return <TgNote>{msg ?? ui.loading}</TgNote>
  const g = state.github
  const note = msg ? <p className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground text-balance" data-block="tg-github-msg">{msg}</p> : null
  if (!g.repo) {
    const k = keyRow(g.key, ui, lang, opening)
    return (
      <>
        <TgGroup title={ui.repo}>
          <TgRow hint={ui.noneHint} icon="github" title={g.connecting || busy === "connect" ? ui.connecting : ui.none} tone="gray" />
        </TgGroup>
        <TgGroup title={ui.key}>
          <div data-block="tg-github-key" onClickCapture={(e) => { e.preventDefault(); if (!opening) void enterKey() }}>
            <TgRow aside={k.aside} external hint={k.hint} href="#" icon="key-round" title={k.title} tone={k.tone} />
          </div>
        </TgGroup>
        <div className="flex flex-col gap-1.5" data-block="tg-github-connect">
          <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={!g.canConnect || busy !== null || g.connecting} onClick={() => void act("connect")} type="button">
            <Github aria-hidden className="size-5" />{ui.connect}
          </Button>
          <p data-block="lbelc" className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground text-balance">{g.canConnect ? ui.connectNote : ui.keyFirst}</p>
        </div>
        {note}
      </>
    )
  }
  const unsent = (g.ahead ?? 0) + (g.dirty > 0 ? 1 : 0)
  const url = `https://github.com/${g.repo}`
  return (
    <>
      <TgGroup title={ui.repo}>
        <div data-block="tg-github-repo" onClickCapture={(e) => { if (!inside) return; e.preventDefault(); tgPost("web_app_open_link", { url }) }}>
          <TgRow external hint={ui.branch} href={url} icon="github" title={g.repo} tone="gray" />
        </div>
      </TgGroup>
      <TgGroup title={ui.changes}>
        <TgRow aside={g.ahead === null ? "—" : plural(ui.commits, g.ahead, lang)} icon="upload" title={ui.unsent} tone="blue" />
        <div data-block="tg-github-pull" onClickCapture={(e) => { e.preventDefault(); if (!busy) void act("pull") }}>
          <TgRow aside={busy === "pull" ? ui.checking : g.behind ? plural(ui.commits, g.behind, lang) : ui.nothing} divided href="#" icon="download" title={ui.fresh} tone="teal" />
        </div>
        <TgRow aside={g.lastPushedAt ? when(g.lastPushedAt, lang) : ui.never} divided icon="git-commit-horizontal" title={ui.lastPush} tone="gray" />
      </TgGroup>
      <div className="flex flex-col gap-1.5" data-block="tg-github-send">
        <Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" disabled={busy !== null || unsent === 0} onClick={() => void act("push")} type="button">
          <Upload aria-hidden className="size-5" />{busy === "push" ? ui.sending : ui.send}
        </Button>
        <p data-block="hn8s8" className="px-4 text-center text-[length:var(--fs-small)] text-muted-foreground text-balance">{unsent ? plural(ui.sendNote, unsent, lang) : ui.allSent}</p>
      </div>
      {note}
    </>
  )
}
