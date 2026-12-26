"use client"
// @local — the talk of the mail of a day in the window (core step 1015): read at the opening, after every answer and when the person comes back; while an answer to a question asked before is still being made it is looked for, and no
// longer. Its door — mail/api/talk. Bound to this widget.
import { useCallback, useEffect, useState } from "react"
import type { StoredMessage } from "@/components/tg/tg-chat-message"

type Read = { messages: StoredMessage[]; before: boolean; busy: boolean; going?: number }
/** An answer takes seconds, two thoughts at the most; after this the screen stops looking — coming back to it reads the talk anyway. */
const LOOK_MS = 2500, LOOK_MAX = 80

export function useMailTalk(lang: string, day: string) {
  const [talk, setTalk] = useState<Read | null>(null), [failed, setFailed] = useState(false)
  const door = `/${lang}/mail/api/talk`
  const read = useCallback(async () => {
    const r = await fetch(`${door}?day=${day}`, { cache: "no-store" }).then((x) => x.json() as Promise<Read & { ok: boolean }>).catch(() => null)
    setFailed(!r?.ok)
    if (r?.ok) setTalk((had) => {
      // what was opened above stays while the newest page is read again
      const first = r.messages[0]?.metadata?.at ?? 0, older = r.before ? had?.messages.filter((m) => (m.metadata?.at ?? 0) < first && !r.messages.some((x) => x.id === m.id)) ?? [] : []
      return { messages: [...older, ...r.messages], before: r.before && older.length ? Boolean(had?.before) : r.before, busy: r.busy, going: r.going }
    })
    return r?.ok ? r : null
  }, [door, day])
  useEffect(() => {
    void read()
    const back = () => { if (!document.hidden) void read() }
    document.addEventListener("visibilitychange", back)
    return () => document.removeEventListener("visibilitychange", back)
  }, [read])
  const busy = Boolean(talk?.busy || talk?.going)
  useEffect(() => {
    if (!busy) return
    let n = 0
    const t = setInterval(() => { if (++n > LOOK_MAX) clearInterval(t); else if (!document.hidden) void read() }, LOOK_MS)
    return () => clearInterval(t)
  }, [busy, read])
  const earlier = useCallback(async () => {
    const first = talk?.messages[0]
    if (!first) return
    const r = await fetch(`${door}?${new URLSearchParams({ day, before: first.id })}`, { cache: "no-store" }).then((x) => x.json() as Promise<Read & { ok: boolean }>).catch(() => null)
    if (r?.ok) setTalk((had) => (had ? { ...had, messages: [...r.messages, ...had.messages], before: r.before } : had))
  }, [door, day, talk])
  const ask = useCallback(async (body: object): Promise<{ ok: boolean; error?: string }> =>
    fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, day }) }).then((x) => x.json() as Promise<{ ok: boolean; error?: string }>).catch(() => ({ ok: false, error: "offline" })), [door, day])
  return { talk, failed: failed && !talk, read, earlier, ask }
}
