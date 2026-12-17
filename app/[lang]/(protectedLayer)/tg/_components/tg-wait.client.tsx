"use client"
// @local — the Mini App's two carousels and the card's window (core step 893-9). The owner of the node, 2026-12-02, Telegram 2860: «должно
// быть кнопка которой вызывает то самое приложение … в случае успешного … карточка исчезает»; 2864: «две карусели это нормально»; 2880:
// the custom element gets the same tools as the core's Pult. A card shows its kind · time, its words and ONE button named by its act; the
// button opens its window (the one modal, AppDialog): the full text and the act. Only a checked success closes a card — the key's form
// (the core's door: the key never passes this element's code), or this element's agent's verdict after «Я выполнил — проверить»
// («Проверяю…»). A notice's window shows its whole text; «Понятно» closes it here and in the core's Pult (one store). `?open=ask:<id>` /
// `?open=notice:<id>` — the bot's «📲 Открыть» opens a window directly.
import { useEffect, useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"
import { Small } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import type { TgWaitUi } from "./tg-wait.i18n"
import { TgWaitAnswer, type WaitFile } from "./tg-wait-answer.client"

export type WaitAsk = { id: string; text: string; at: string; why: string | null; hint: string | null; href: string | null; copy: string | null; secret: { kind: string; name?: string; where?: string | null } | null; claimedAt: string | null; again: string | null ; answer?: boolean; reply?: string | null; files?: WaitFile[]
  // core step 945: the checklist of linked steps this card is a step of, and how many cards of this element wait behind it
  checklist?: { title: string; step: number; of: number; steps: { text: string; done: boolean }[] } | null; more?: number
  // core step 944-7: the buttons of a question of Claude Code standing in this element's terminal
  options?: string[] | null }
export type WaitNotice = { id: string; at: string; who: string | null; kind: string; text: string }
type Win = { kind: "ask" | "notice"; id: string } | null

/** Roma, 2026-12-17 (Telegram 2111, 2112: the long address ran out of the window): a notice's links into this element's own matters become
 *  buttons «В проект» — the address leaves the words, the path keeps this page's language; a link elsewhere stays words. */
function matterLinks(text: string, lang: string): { words: string; links: { path: string; title: string | null }[] } {
  const links: { path: string; title: string | null }[] = []
  const words = text.split("\n").map((line) => line.replace(/\s*(?:—\s*)?(https?:\/\/\S+)/g, (whole, url: string) => {
    let path: string | null = null
    try { const u = new URL(url); if (u.host === window.location.host && /\/tg\/projects\//.test(u.pathname)) path = u.pathname.replace(/^\/[a-z]{2}(?=\/)/, `/${lang}`) } catch { /* not an address */ }
    if (!path) return whole
    links.push({ path, title: /«([^»]+)»/.exec(line)?.[1] ?? null })
    return ""
  })).join("\n").trim()
  return { words, links }
}

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (h, k: string) => (k in v ? String(v[k]) : h))
const kindOf = (a: WaitAsk) => (a.secret ? "key" : a.copy ? "cmd" : a.href ? "link" : "ask") as "key" | "cmd" | "link" | "ask"
const ROW = "flex gap-2 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
const TILE = "flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-xl bg-[var(--tg-card)] px-4 py-3 text-left"

/** The launch Telegram signed for this Mini App — the core's key form checks it with this element's bot (kept by the bridge). */
const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

export function TgWait({ lang, ui, dialogUi, asks, notices, reload, title }: { lang: string; ui: TgWaitUi; dialogUi: AppDialogUi; asks: WaitAsk[]; notices: WaitNotice[]; reload: () => void; title: (n: number) => React.ReactNode }) {
  const [win, setWin] = useState<Win>(null)
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)
  // 918-8 (Roma 4102): the standard form of the open card — its comment and files, fresh for each card
  const [text, setText] = useState("")
  const [files, setFiles] = useState<WaitFile[]>([])
  useEffect(() => {
    const m = /^(ask|notice):([a-f0-9]{8})$/.exec(new URLSearchParams(window.location.search).get("open") ?? "")
    if (m) setWin({ kind: m[1] as "ask" | "notice", id: m[2] })
  }, [])
  const hm = (iso: string) => { try { return new Date(iso).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) } catch { return iso } }
  const act = async (body: Record<string, unknown>) => {
    setBusy(true); setMsg("")
    try {
      const r = await fetch(`/${lang}/tg/api/agent`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, lang }) })
      return (await r.json().catch(() => null)) as { ok?: boolean; reason?: string; claimed?: boolean; url?: string; file?: WaitFile } | null
    } finally { setBusy(false) }
  }
  const ask = win?.kind === "ask" ? asks.find((a) => a.id === win.id) ?? null : null
  const note = win?.kind === "notice" ? notices.find((n) => n.id === win.id) ?? null : null
  const parts = note ? matterLinks(note.text, lang) : null
  const openId = ask?.id ?? null
  useEffect(() => { setText(ask?.reply ?? ""); setFiles(ask?.files ?? []) }, [openId]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = (done = false) => { setWin(null); setMsg(done ? ui.closed : ""); reload() }
  const tile = (a: WaitAsk, many: boolean) => {
    const k = kindOf(a)
    return (
      <div className={cn(TILE, many ? "flex-[0_0_85%] snap-start" : "flex-1")} data-block="tg-home-ask" key={a.id} onClick={() => setWin({ kind: "ask", id: a.id })} role="button">
        <Small data-block="tgw01">{ui.kinds[k]} · {hm(a.at)}</Small>
        {/* core step 945 (the owner of the node, Telegram 239; the mock he accepted, 245): ✅ done, 🔴 not yet, the current step in bold */}
        {a.checklist ? (
          <div className="my-1 flex flex-col gap-0.5 rounded-lg bg-[var(--tg-page)] px-3 py-2" data-block="tgw20">
            <Small data-block="tgw21" className="font-semibold">📋 {a.checklist.title} · {fill(ui.stepOf, { n: a.checklist.step, of: a.checklist.of })}</Small>
            {a.checklist.steps.map((s, i) => <p key={i} data-block="tgw22" className={cn("text-sm", i + 1 === a.checklist?.step && "font-bold")}>{s.done ? "✅" : "🔴"} {i + 1}. {s.text}</p>)}
          </div>
        ) : null}
        <p className="line-clamp-2 font-semibold text-pretty" data-block="tgh11">{a.text}</p>
        {a.claimedAt ? <Small data-block="tgw02">{ui.checking}</Small> : a.again ? <Small data-block="tgw03" className="text-destructive">{ui.againWas}: {a.again}</Small> : a.why ? <Small data-block="tgw04" className="line-clamp-2">{a.why}</Small> : null}
        <Button className="self-start" size="sm" type="button">{a.claimedAt ? ui.checking : k === "key" ? ui.actKey : ui.actOpen}</Button>
        {a.more ? <Small data-block="tgw23">{fill(ui.moreAfter, { n: a.more })}</Small> : null}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-6" data-block="tg-wait">
      {msg ? <Small data-block="tgw05" className="px-4 font-semibold">{msg}</Small> : null}
      <section className="flex flex-col gap-1.5" data-block="tg-home-group">
        <Small data-block="tgw06" className="px-4 uppercase tracking-wide">{title(asks.length)}</Small>
        <div className={cn(asks.length > 1 ? ROW : "flex")} data-block="tg-home-asks">{asks.map((a) => tile(a, asks.length > 1))}</div>
      </section>
      {notices.length ? (
        <section className="flex flex-col gap-1.5" data-block="tg-home-notices">
          <Small data-block="tgw07" className="px-4 uppercase tracking-wide">{fill(ui.notices, { n: notices.length })}</Small>
          <div className={cn(notices.length > 1 ? ROW : "flex")} data-block="tg-home-notices-row">
            {notices.map((n) => (
              <div className={cn(TILE, notices.length > 1 ? "flex-[0_0_85%] snap-start" : "flex-1")} data-block="tg-home-notice" key={n.id} onClick={() => setWin({ kind: "notice", id: n.id })} role="button">
                <Small data-block="tgw08">{ui.nkinds[n.kind] ?? n.kind}{n.who ? ` · ${n.who}` : ""} · {hm(n.at)}</Small>
                <p className="line-clamp-2 font-semibold text-pretty" data-block="tgw09">{n.text}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <AppDialog open={!!(ask || note)} onOpenChange={(o) => { if (!o) close() }} title={ask?.text ?? note?.text.split("\n")[0] ?? ""} ui={dialogUi} size="sm"
        description={ask ? `${ui.kinds[kindOf(ask)]} · ${hm(ask.at)}` : note ? `${ui.nkinds[note.kind] ?? note.kind} · ${hm(note.at)}` : undefined}>
        <div className="flex flex-col gap-3" data-block="tg-wait-window">
          {note ? (
            <>
              {parts && (parts.words.includes("\n") || parts.words.length > 140 || parts.links.length) ? <p className="whitespace-pre-wrap text-pretty" data-block="tgw10">{parts.words}</p> : null}
              {parts?.links.map((l) => (
                <Link className={buttonVariants()} data-block="tgw26" href={l.path} key={l.path}>
                  {parts.links.length > 1 && l.title ? `${ui.toProject}: ${l.title}` : ui.toProject}
                </Link>
              ))}
              <Button variant={parts?.links.length ? "outline" : "default"} disabled={busy} onClick={async () => { const d = await act({ act: "seen", id: note.id }); if (d?.ok) close(true); else setMsg(fill(ui.failed, { reason: d?.reason ?? "?" })) }} type="button">{ui.understood}</Button>
            </>
          ) : ask ? (
            <>
              {ask.why ? <p className="text-pretty" data-block="tgw11">{ask.why}</p> : null}
              {ask.hint ? <Small data-block="tgw12">{ask.hint}</Small> : null}
              {/* core step 944-7: the person's press is pressed in the agent's terminal, checked on its screen */}
              {ask.options?.length ? (
                <div className="flex flex-col gap-2" data-block="tgw24">
                  {ask.options.map((o, i) => <Button data-block="tgw25" disabled={busy} key={i} onClick={async () => { const d = await act({ act: "option", id: ask.id, option: i }); if (d?.ok) close(true); else setMsg(fill(ui.failed, { reason: d?.reason ?? "?" })) }} type="button" variant={i ? "outline" : "default"}>{o}</Button>)}
                </div>
              ) : ask.secret ? (
                <>
                  <Small data-block="tgw13">{ui.keyLead}</Small>
                  {ask.secret.where ? <a className="text-primary underline" data-block="tgw14" href={ask.secret.where} rel="noreferrer" target="_blank">{ui.keyWhere}</a> : null}
                  <Button disabled={busy} onClick={async () => {
                    const init = launch()
                    if (!init) { setMsg(ui.keyInBot); return }
                    const d = await act({ act: "entry", id: ask.id })
                    if (d?.ok && d.url) window.location.href = `${d.url}#tgWebAppData=${encodeURIComponent(init)}`
                    else setMsg(fill(ui.failed, { reason: d?.reason ?? "?" }))
                  }} type="button">{ui.actKey}</Button>
                </>
              ) : (
                <>
                  {ask.copy ? <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-xs" data-block="tgw15">{ask.copy}</pre> : null}
                  {ask.copy ? <Button onClick={() => { void navigator.clipboard.writeText(ask.copy ?? "").then(() => setMsg(ui.copied)) }} size="sm" type="button" variant="outline">{ui.copy}</Button> : null}
                  {ask.href ? <Button onClick={() => window.open(ask.href ?? "", "_blank")} type="button" variant="outline">{ui.actPage}</Button> : null}
                  {ask.again ? <Small data-block="tgw16" className="text-destructive">{ui.againWas}: {ask.again}</Small> : null}
                  {ask.claimedAt ? null : <TgWaitAnswer act={act} answer={ask.answer === true} busy={busy} files={files} id={ask.id} lang={lang} onFiles={setFiles} onText={setText} text={text} ui={ui} />}
                  <Button disabled={busy || !!ask.claimedAt} onClick={async () => {
                    if (ask.answer && !text.trim() && !files.length) { setMsg(ui.answerEmpty); return }
                    const d = await act({ act: "done", id: ask.id, reply: text })
                    if (d?.ok && !d.claimed) close(true); else if (d?.ok) reload(); else setMsg(fill(ui.failed, { reason: d?.reason ?? "?" }))
                  }} type="button">{ask.claimedAt ? ui.checking : ask.answer ? ui.actAnswer : ui.actClaim}</Button>
                  <Small data-block="tgw17">{ui.claimNote}</Small>
                </>
              )}
            </>
          ) : null}
          {msg && (ask || note) ? <Small data-block="tgw18">{msg}</Small> : null}
        </div>
      </AppDialog>
    </div>
  )
}
