"use client"
// @local — the planner's question inside the chat of ITS matter (core step 1015, the agreed screen 3: a press on a row of «Ждут вас» leads «в чат дела», to where it is decided). ✗ 26 Dec 2026, found while the feed was built: a question
// that rang as a reminder stood in the bot alone — the matter opened and did not say what it waits for. Opened with `?ask=<id>`, the question is the talk's last message with its own keys, as the secretary's morning one is
// (`review.client`). A key is the answer: the question then stands as the small card of every feed; words in the field are an answer too — the engine reads them (`tg/api/chat`) and the keys go. One door — `tg/api/ask`.
import { useCallback, useEffect, useRef, useState } from "react"
import type { ChatButton, ChatMessage } from "@/_tools/chat/types/chat"
import { smallCard } from "@/lib/chat/small-card.mjs"
import { theClock } from "@/lib/clock-window.mjs"
import { useClock } from "@/lib/clock.client"
import { askOf } from "@/lib/waits/face"
import { fill } from "@/lib/words"
import type { TreeUi } from "./ui.i18n"

type Option = { v: number; label: string; href?: string }
type Ask = { id: string; open: boolean; text: string; at: number; options: Option[] }
type Said = { ok?: boolean; error?: string; label?: string; ask?: Ask }

const ID = /^[a-z0-9]{8,40}$/, PRESS = "ask:"
/** Two or three short answers share a row; longer ones stand under one another. */
const inRows = (keys: ChatButton[]) => (keys.length < 4 && keys.every((k) => k.label.length < 15) ? [keys] : keys.map((k) => [k]))
const call = async (url: string, body?: object): Promise<Said> => {
  try { return (await (await fetch(url, { cache: "no-store", ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) })).json()) as Said } catch { return { ok: false, error: "offline" } }
}

export function useMatterAsk({ lang, matter, inside, rows, ui, onDone }: {
  lang: string; matter: string; /** a branch is open: the question belongs to the matter's own talk */ inside: boolean; rows: { id: string; metadata?: { at?: number } }[]; ui: TreeUi["chat"]["asked"]; onDone: () => void
}): { place: (list: ChatMessage[]) => ChatMessage[]; onKey: (key: ChatButton) => void; busy: boolean; failed: string } {
  const [id, setId] = useState<string | null>(null), [ask, setAsk] = useState<Ask | null>(null), [taken, setTaken] = useState<string | null>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState("")
  const clock = useClock(), opened = useRef(0), door = `/${lang}/tg/api/ask`
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("ask") ?? ""; opened.current = theClock().now(); if (ID.test(v)) setId(v) }, [])
  // asked again whenever the talk is read again — it is while their words are thought over: they may have been the answer. One that was open when they came stays, without its keys; one answered long ago never comes
  useEffect(() => {
    if (!id) return
    let gone = false
    void call(`${door}?id=${id}`).then((r) => { if (!gone && r.ask) setAsk((had) => (r.ask?.open || had ? r.ask ?? null : null)) })
    return () => { gone = true }
  }, [id, door, rows])

  const onKey = useCallback((key: ChatButton) => {
    if (!id || !key.press?.startsWith(PRESS)) return
    setBusy(true)
    setFailed("")
    void call(door, { id, v: Number(key.press.slice(PRESS.length)) }).then((r) => {
      setBusy(false)
      if (r.ok) { setTaken(r.label ?? key.label); onDone() }
      else if (r.error === "answered" || r.error === "gone") setAsk((had) => (had ? { ...had, open: false } : null))
      else setFailed(r.error === "past" ? ui.past : r.error === "no-hour" ? ui.noHour : ui.failed)
    })
  }, [id, door, onDone, ui])

  const words = ask ? askOf(ask.text, matter) : ""
  const message: ChatMessage | null = !ask || inside ? null
    : taken !== null ? { id: `${PRESS}${ask.id}`, from: "assistant", text: null, small: smallCard({ title: words, line: fill(ui.answered, { what: taken }) }, { lang }) }
    : {
      id: `${PRESS}${ask.id}`, from: "assistant", text: words, who: ui.who, time: clock.hour(ask.at * 1000, lang),
      buttons: ask.open && ask.options.length ? inRows(ask.options.map((o) => (o.href ? { label: o.label, href: o.href } : { label: o.label, press: `${PRESS}${o.v}` }))) : undefined,
    }
  return {
    // it ends the talk they came to; what was said after they came stands under it
    place: (list) => {
      if (!message) return list
      const after = rows.find((m) => (m.metadata?.at ?? 0) > opened.current)?.id, i = after ? list.findIndex((m) => m.id === after) : -1
      return i < 0 ? [...list, message] : [...list.slice(0, i), message, ...list.slice(i)]
    },
    onKey, busy, failed,
  }
}
