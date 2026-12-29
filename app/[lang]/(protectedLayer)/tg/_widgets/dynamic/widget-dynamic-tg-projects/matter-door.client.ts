"use client"
// @local — what the artifact and the map of a matter are drawn from (core step 1011-11, lib/engine/matter-sheet.mjs): read when one of them opens and after a tick, never on a timer. Its door — tg/api/plan.

import { useCallback, useEffect, useState } from "react"

export type MatterEvent = { id: string; title: string; what: string | null; done: boolean; doneAt?: number | null; day: string | null; time: string | null; until: string | null; /** by whose clock its hour lives (1036-5) */ mark?: string | null; place: { name: string; address: string | null; lat: number | null; lon: number | null } | null }
export type MatterPaper = { id: string; title: string; state: string; today: string; day: string | null; draft: boolean; events: MatterEvent[]; people: string[] }

export function useMatterPaper(lang: string, id: string, on: boolean) {
  const [paper, setPaper] = useState<MatterPaper | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [undone, setUndone] = useState<string | null>(null) // the event whose tick was not taken
  const door = `/${lang}/tg/api/plan`
  const read = useCallback(async () => {
    const r = await fetch(`${door}?${new URLSearchParams({ matter: id })}`, { cache: "no-store" }).then((x) => x.json() as Promise<{ ok: boolean; matter?: MatterPaper }>).catch(() => null)
    if (r?.ok && r.matter) setPaper(r.matter)
    setFailed(!r?.ok)
  }, [door, id])
  useEffect(() => { if (on) void read() }, [on, read])
  /** → was it taken */
  const tick = useCallback(async (event: string, back = false): Promise<boolean> => {
    setBusy(true)
    setUndone(null)
    const r = await fetch(door, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: back ? "untick" : "tick", matter: id, event }) }).then((x) => x.json() as Promise<{ ok: boolean }>).catch(() => null)
    await read()
    if (!r?.ok) setUndone(event)
    setBusy(false)
    return Boolean(r?.ok)
  }, [door, id, read])
  return { paper, failed: failed && !paper, busy, undone, read, tick }
}
