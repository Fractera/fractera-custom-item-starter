"use client"
// @local — the input field of ONE matter's screen (node step 968-B3; Roma 1209: the field on the matter's screen; 1265: «поставь реальные
// … элементы … переключения модели и усилия … микрофон для голосового ввода»). The field itself is the chat tool's (_tools/chat 1.3.0);
// this file is what the matter adds: the words and files go to the Mini App's chat door, which keeps them and hands them to the matter's
// OWN executor (never to the agent the person talks to in Telegram); the model and effort chosen here travel with the message and are
// kept with it — the field opens on them next time; while the executor works the talk says so and looks for its answer, and only then.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Shimmer } from "@/components/ai-elements/shimmer"
import { lastChoice, rungOf } from "@/lib/matters/choice.mjs"
import type { ChatPicker, ChatSendPayload, ChatVoice } from "@/_tools/chat/types/chat"
import type { TreeUi } from "./ui.i18n"

/** A kept message as the door gives it — its author and the choice of model and effort kept with the person's words. */
type Stored = { id: string; metadata?: { at?: number; author?: string; model?: string; effort?: string; by?: string } }
type Sent = { ok?: boolean; id?: string; error?: string; run?: { ok?: boolean; started?: boolean; queued?: number; reason?: string } }

const MODELS = ["opus", "sonnet", "haiku"] as const
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const
type Model = (typeof MODELS)[number]
type Effort = (typeof EFFORTS)[number]
const isModel = (v: unknown): v is Model => MODELS.includes(v as Model)
const isEffort = (v: unknown): v is Effort => EFFORTS.includes(v as Effort)
/** The executor answers within minutes; after this the talk stops looking by itself — opening the matter again shows it anyway. */
const LOOK_MS = 3_000
const LOOK_MAX_MS = 15 * 60_000

export function useMatterField({ lang, chat, matter, branch, ui, rows, reload }: {
  lang: string; chat: string; matter: string; branch: string | null; ui: TreeUi["chat"]; rows: Stored[]; reload: () => Promise<Stored[] | null>
}) {
  const f = ui.field
  // 972-8 (Roma, 2026-12-15, Telegram 1529): an element stays on Sonnet · medium until the person chooses — the same as `.claude/launch-model.txt`
  const [model, setModel] = useState<Model>("sonnet")
  const [effort, setEffort] = useState<Effort>("high")
  const [note, setNote] = useState("")
  const [waiting, setWaiting] = useState<{ since: number; queued: number } | null>(null)
  const chosen = useRef(false)
  // 970-2: whose choice the field holds — the person's (a touch now, or their own choice kept in the talk) or the field's default;
  // only `person` is sacred to the router, so a default is never sent as theirs
  const byPerson = useRef(false)

  // the matter's last choice is in its own talk: the newest words of the person that carry it
  useEffect(() => {
    if (chosen.current) return
    const last = lastChoice(rows)
    if (!isModel(last.model)) return
    setModel(last.model)
    if (isEffort(last.effort)) setEffort(last.effort)
    byPerson.current = last.by === "person"
  }, [rows])

  // the answer of the executor lands in this same talk — looked for only while it works, and only this matter's page
  useEffect(() => {
    if (!waiting) return
    let live = true
    let timer: ReturnType<typeof setTimeout> | null = null
    const look = async () => {
      const page = await reload()
      if (!live) return
      const answered = page?.some((m) => (m.metadata?.at ?? 0) > waiting.since && !m.metadata?.author?.startsWith("person:"))
      if (answered || Date.now() - waiting.since > LOOK_MAX_MS) { setWaiting(null); return }
      timer = setTimeout(() => void look(), LOOK_MS)
    }
    timer = setTimeout(() => void look(), LOOK_MS)
    return () => { live = false; if (timer) clearTimeout(timer) }
  }, [waiting, reload])

  // 970-4: `send` takes the choice it sends with — the card's ⬆️ sends before React has set the new model
  const send = useCallback(async (payload: ChatSendPayload, m: Model = model, e: Effort = effort) => {
    setNote("")
    const since = Date.now()
    const r = await fetch(`/${lang}/tg/api/chat?chat=${encodeURIComponent(chat)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: payload.text, files: payload.files, title: matter, model: m, effort: m === "opus" ? e : "medium", by: byPerson.current ? "person" : "default", ...(branch ? { branch } : {}) }),
    }).catch(() => null)
    const b = (await r?.json().catch(() => null)) as Sent | null
    // thrown: the library keeps the words and files in the field — nothing the person wrote is lost
    if (!b?.ok) { const why = b?.error ?? (r ? `HTTP ${r.status}` : "network"); setNote(f.notSent.replace("{why}", why)); throw new Error(why) }
    await reload()
    requestAnimationFrame(toTalkEnd)
    if (b.run?.ok) setWaiting({ since, queued: b.run.queued ?? 0 })
    else setNote(f.notHanded.replace("{why}", b.run?.reason ?? "?"))
  }, [lang, chat, matter, branch, model, effort, reload, f])
  const onSend = useCallback((payload: ChatSendPayload) => send(payload), [send])

  // 970-4 (Roma 1634: «не нравится — подними модель», one tap): the card's ⬆️ opens this matter with `?up=<model>-<effort>` — the field
  // moves one rung up as the person's own choice and their last question is asked again there, once; the link forgets `up` at once
  const upAsked = useRef(false)
  useEffect(() => {
    if (upAsked.current || !rows.length) return
    const up = rungOf(new URLSearchParams(window.location.search).get("up"))
    if (!up || !isModel(up.model) || !isEffort(up.effort)) return
    upAsked.current = true
    chosen.current = true
    byPerson.current = true
    setModel(up.model)
    setEffort(up.effort)
    const url = new URL(window.location.href)
    url.searchParams.delete("up")
    window.history.replaceState(window.history.state, "", url)
    const name = `${up.model.charAt(0).toUpperCase()}${up.model.slice(1)}${up.model === "opus" && up.effort === "max" ? " max" : ""}`
    // a refusal is already said under the field (`note`); nothing else to do here
    send({ text: f.upAsk.replace("{m}", name), files: [] }, up.model, up.effort).catch(() => {})
  }, [rows, send, f])

  const pickers = useMemo<ChatPicker[]>(() => [
    { id: "model", label: f.model, value: model, options: MODELS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1), hint: f.models[v] })), onChange: (v) => { chosen.current = true; byPerson.current = true; if (isModel(v)) setModel(v) } },
    // the node's rule (840-4): Sonnet and Haiku run on medium — shown, not opened
    { id: "effort", label: f.effort, value: model === "opus" ? effort : "medium", options: EFFORTS.map((v) => ({ value: v, label: v, short: f.effortShort.replace("{e}", v), hint: f.efforts[v] })), disabled: model !== "opus", onChange: (v) => { chosen.current = true; byPerson.current = true; if (isEffort(v)) setEffort(v) } },
  ], [f, model, effort])

  const voice = useMemo<ChatVoice>(() => ({ lang, url: `/${lang}/tg/api/transcribe` }), [lang])
  const status = waiting ? (
    <p aria-live="polite" className="px-1 py-1 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-matter-working" data-tg-run={waiting.queued ? "queued" : "working"}>
      <Shimmer as="span">{waiting.queued ? f.queued.replace("{n}", String(waiting.queued)) : f.working}</Shimmer>
    </p>
  ) : note ? <p className="px-1 py-1 text-[length:var(--fs-small)] text-destructive" data-block="tg-matter-note" role="alert">{note}</p> : null
  return { onSend, pickers, voice, status }
}

/** The talk stands on its newest words, as a messenger does: it opens there and stays while anything grows — a photo loaded, an answer,
 *  files in the field — unless the person scrolled up to read; then nothing moves under them. */
export function useStayAtEnd(root: React.RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    const el = ready ? root.current : null
    if (!el) return
    let stay = true
    let byHand = 0
    const atEnd = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48
    // only a finger or a wheel means «I read above»: an open list locks the page and moves it too, and that is not the person
    const hand = () => { byHand = Date.now() }
    const onScroll = () => { if (atEnd()) stay = true; else if (Date.now() - byHand < 1000) stay = false }
    const ro = new ResizeObserver(() => { if (stay) toTalkEnd() })
    ro.observe(el)
    window.addEventListener("scroll", onScroll, { passive: true })
    for (const e of ["touchmove", "wheel"] as const) window.addEventListener(e, hand, { passive: true })
    toTalkEnd()
    return () => {
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      for (const e of ["touchmove", "wheel"] as const) window.removeEventListener(e, hand)
    }
  }, [root, ready])
}

/** The person's own words always bring them to the end of the talk. */
export const toTalkEnd = () => window.scrollTo({ top: document.documentElement.scrollHeight })
