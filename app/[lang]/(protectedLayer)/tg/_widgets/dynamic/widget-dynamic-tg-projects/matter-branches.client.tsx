"use client"
// @local — the branches of ONE matter's chat on its screen (node step 968-D2; Roma 1121, 1149, 1151; the mock round 2 approved in 1156):
// the tiles of a level (green: the last moment of its subtree and its last line; grey with a lock: the date and «Закрыта: <reason>»), a
// branch's own head (its path up to the matter, its state, «Закрыть»), a closed branch's notice with «Открыть снова». The branch lives
// in the chat (968-D1): the tiles are the store's index, a close or a reopen is the person's own message of that branch through the
// Mini App's locked door (`tg/api/chat` POST `{ state, branch, reason }`). Navigation is the address's hash `#b=<branch>`: Telegram's
// back and the browser's back walk up the levels, and no new route is born.

import { Lock, RotateCcw } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgGroup, TgIcon } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { theClock } from "@/lib/clock-window.mjs"
import type { TreeUi } from "./ui.i18n"

export type Tile = { id: string; title: string; parent: string | null; state: "open" | "closed"; stateAt: number; reason: string | null; lastAt: number; lastLine: string; branches: number }
export type Here = Tile & { chatId: string; path: { id: string; title: string }[] }
type Words = TreeUi["chat"]["branch"]

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (h, k: string) => (k in v ? String(v[k]) : h))
export const stampOf = (ms: number, lang: string, time = true) =>
  theClock().say(ms, lang, time ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "long" })

/** The branch the screen stands in — the address's `#b=<id>`, followed on every hash change (back walks up). */
export function useBranchHash(): string | null {
  const read = () => (typeof window === "undefined" ? null : /^#b=([A-Za-z0-9_-]{1,64})$/.exec(window.location.hash)?.[1] ?? null)
  const [branch, setBranch] = useState<string | null>(null)
  useEffect(() => {
    const on = () => setBranch(read())
    on()
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  return branch
}

export function TgBranchTiles({ tiles, inside, lang, ui }: { tiles: Tile[]; inside: boolean; lang: string; ui: Words }) {
  if (!tiles.length) return null
  return (
    <div data-block="tg-matter-branches" data-tg-branches={tiles.length}>
      <TgGroup title={fill(inside ? ui.variants : ui.tiles, { n: tiles.length })}>
        {tiles.map((b, i) => (
          <TgRowView
            dim={b.state === "closed"}
            divided={i > 0}
            hint={b.state === "closed" ? (b.reason ? fill(ui.closedHint, { reason: b.reason }) : ui.closedPlain) : b.lastLine}
            href={`#b=${b.id}`}
            key={b.id}
            media={<TgIcon name={b.state === "open" ? "git-branch" : "lock"} />}
            stamp={b.state === "open" ? stampOf(b.lastAt, lang) : stampOf(b.stateAt, lang, false)}
            title={b.title}
            tone={b.state === "open" ? "green" : "gray"}
          />
        ))}
      </TgGroup>
    </div>
  )
}

/** A branch's own head: its path up to the matter, its title, its state — and «Закрыть» while it is open. */
export function TgBranchHead({ here, matter, lang, ui, onClose }: { here: Here; matter: string; lang: string; ui: Words; onClose: () => void }) {
  const up = here.path.at(-1)
  const open = here.state === "open"
  return (
    <div className="flex items-start gap-3" data-block="tg-branch-head" data-tg-branch-state={here.state}>
      <div className="min-w-0 flex-1" data-block="tg-branch-head-text">
        <a className="text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-branch-up" href={up ? `#b=${up.id}` : "#"}>
          {`${up?.title ?? matter} ›`}
        </a>
        <div className="truncate text-lg font-semibold leading-snug" data-block="tg-branch-title">{here.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-branch-state">
          {open ? <span aria-hidden className="size-2.5 rounded-full bg-(--tg-tile-green)" data-block="tg-branch-dot" /> : <Lock aria-hidden className="size-3" />}
          <span>{open ? fill(ui.active, { at: stampOf(here.lastAt, lang) }) : [fill(ui.closedOn, { at: stampOf(here.stateAt, lang, false) }), here.reason].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      {open ? <Button data-block="tg-branch-close" onClick={onClose} size="sm" type="button" variant="outline"><Lock className="size-4" />{ui.close}</Button> : null}
    </div>
  )
}

export function TgClosedNotice({ here, lang, ui, busy, onReopen }: { here: Here; lang: string; ui: Words; busy: boolean; onReopen: () => void }) {
  const at = stampOf(here.stateAt, lang, false)
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-[var(--tg-card)] px-4 py-3.5 text-[length:var(--fs-body)] leading-normal" data-block="tg-branch-closed">
      <span>{here.reason ? fill(ui.notice, { at, reason: here.reason }) : fill(ui.noticePlain, { at })}</span>
      <Button className="self-start" data-block="tg-branch-reopen" disabled={busy} onClick={onReopen} size="sm" type="button" variant="outline">
        <RotateCcw className="size-4" />{ui.reopen}
      </Button>
    </div>
  )
}

/** «Закрыть» asks why in the one modal of the product; the answer is the person's own message of that branch. */
export function useBranchState({ lang, chat, ui, dialogUi, onDone }: { lang: string; chat: string; ui: Words; dialogUi: AppDialogUi; onDone: () => void }) {
  const [closing, setClosing] = useState<Here | null>(null)
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = useCallback(async (branch: string, state: "open" | "closed", why: string | null) => {
    setBusy(true)
    setError(null)
    const r = await fetch(`/${lang}/tg/api/chat?chat=${encodeURIComponent(chat)}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state, branch, reason: why }),
    }).catch(() => null)
    setBusy(false)
    if (!r?.ok) { setError(ui.failed); return false }
    onDone()
    return true
  }, [lang, chat, ui.failed, onDone])
  const dialog = (
    <AppDialog
      footer={<Button data-block="tg-branch-close-confirm" disabled={busy} onClick={async () => { if (closing && (await send(closing.id, "closed", reason.trim() || null))) { setClosing(null); setReason("") } }} type="button">{ui.confirm}</Button>}
      onOpenChange={(o) => { if (!o) setClosing(null) }}
      open={closing !== null}
      title={closing ? `${ui.reasonTitle} «${closing.title}»` : ui.reasonTitle}
      ui={dialogUi}
    >
      <Field data-block="tg-branch-close-field">
        <FieldLabel htmlFor="tg-branch-reason">{ui.reasonLabel}</FieldLabel>
        <Textarea data-block="tg-branch-reason" id="tg-branch-reason" maxLength={400} onChange={(e) => setReason(e.target.value)} value={reason} />
        <FieldDescription>{ui.reasonHint}</FieldDescription>
      </Field>
      {error ? <Alert data-block="tg-branch-close-failed" variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
    </AppDialog>
  )
  return { ask: setClosing, reopen: (here: Here) => send(here.id, "open", null), busy, error, dialog }
}
