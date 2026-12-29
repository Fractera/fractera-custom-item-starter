"use client"
// @local — the window of ONE card or notice of this element's Mini App (core step 893-9; its own file since 993-11-5). Roma, 2026-12-22,
// Telegram 3611: «в проектах, в чате проекта у нас тоже должны эти окна всплывать … как собственные модальные окна» — the home's two carousels
// (tg-wait) and a matter's chat (matter-stands) open this very window, so a card is drawn and pressed in one place. The one modal,
// AppDialog: the full text and the act. Only a checked success closes a card — the key's form (the core's door: the key never passes this
// element's code), an option of Claude's question pressed in the agent's terminal, or this element's agent's verdict after «Я выполнил —
// проверить» («Проверяю…»). A notice's window shows its whole text; «Понятно» closes it here and in the core's Pult (one store).
import Link from "@/components/tg/tg-link.client"
import { useEffect, useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Button, buttonVariants } from "@/components/ui/button"
import { Small } from "@/components/ui/typography"
import { theClock } from "@/lib/clock-window.mjs"
import type { TgWaitUi } from "./tg-wait.i18n"
import { TgWaitAnswer, type WaitFile } from "./tg-wait-answer.client"

export type WaitAsk = { id: string; text: string; at: string; why: string | null; hint: string | null; href: string | null; copy: string | null; secret: { kind: string; name?: string; where?: string | null } | null; claimedAt: string | null; again: string | null ; answer?: boolean; reply?: string | null; files?: WaitFile[]
  // core step 945: the checklist of linked steps this card is a step of, and how many cards of this element wait behind it
  checklist?: { title: string; step: number; of: number; steps: { text: string; done: boolean }[] } | null; more?: number
  // core step 944-7: the buttons of a question of Claude Code standing in this element's terminal
  options?: string[] | null
  // core step 993-11-5: the node's question about this element's terminal — the architect's alone; an offer of the core to update this element
  node?: boolean; update?: boolean }
export type WaitNotice = { id: string; at: string; who: string | null; kind: string; text: string }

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

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (h, k: string) => (k in v ? String(v[k]) : h))
export const kindOf = (a: WaitAsk) => (a.secret ? "key" : a.copy ? "cmd" : a.href ? "link" : "ask") as "key" | "cmd" | "link" | "ask"
export const hourOf = (iso: string, lang: string) => { const at = Date.parse(iso); return Number.isNaN(at) ? iso : theClock().hour(at, lang) }

/** The launch Telegram signed for this Mini App — the core's key form checks it with this element's bot (kept by the bridge). */
export const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

/** `onClose(done)` — the window is gone; `done` — its card or notice is closed too. `reload` — the state is asked again. `cameUp` — it came up
 *  by itself: no field takes the focus, the phone's keyboard stays down. */
export function TgWaitWindow({ lang, ui, dialogUi, ask, note, reload, onClose, cameUp = false }: {
  lang: string; ui: TgWaitUi; dialogUi: AppDialogUi; ask: WaitAsk | null; note: WaitNotice | null; reload: () => void; onClose: (done: boolean) => void; cameUp?: boolean
}) {
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)
  // 918-8 (Roma 4102): the standard form of the open card — its comment and files, fresh for each card
  const [text, setText] = useState("")
  const [files, setFiles] = useState<WaitFile[]>([])
  const act = async (body: Record<string, unknown>) => {
    setBusy(true); setMsg("")
    try {
      const r = await fetch(`/${lang}/tg/api/agent`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, lang }) })
      return (await r.json().catch(() => null)) as { ok?: boolean; reason?: string; claimed?: boolean; url?: string; file?: WaitFile } | null
    } finally { setBusy(false) }
  }
  const parts = note ? matterLinks(note.text, lang) : null
  const openId = ask?.id ?? note?.id ?? null
  useEffect(() => { setText(ask?.reply ?? ""); setFiles(ask?.files ?? []); setMsg("") }, [openId]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = (done = false) => { onClose(done); reload() }
  return (
    <AppDialog focusInside={!cameUp} open={!!(ask || note)} onOpenChange={(o) => { if (!o) close() }} title={ask?.text ?? note?.text.split("\n")[0] ?? ""} titleClassName="leading-snug" ui={dialogUi} size="sm"
      description={ask ? `${ui.kinds[kindOf(ask)]} · ${hourOf(ask.at, lang)}` : note ? `${ui.nkinds[note.kind] ?? note.kind} · ${hourOf(note.at, lang)}` : undefined}>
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
  )
}
