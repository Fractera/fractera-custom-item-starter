"use client"
// @local — «Карты» (core step 996, the cabin's part 1; Roma, 2026-12-22, Telegram 3675, 3703, 3722): one person chooses the smallest area that is
// enough, presses once and gets their own street map. Three moments, one focus each: the choice — the weight and the blue button; the
// loading — the percent; after it — the map itself. An answer that needs a map opens this screen with the place filled in (`?find=`).
// 🔒 Nothing loads without the press. The faces — views.client.tsx, the door — door.client.ts. Bound to this widget.

import { useCallback, useEffect, useState } from "react"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { TgDock } from "@/components/tg/tg-dock"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { Button } from "@/components/ui/button"
import { sizeWords, whyWords } from "@/lib/maps/words.mjs"
import { TgHead } from "../../../_components/tg-head.client"
import { currentPoint } from "../../../_components/tg-location.client"
import { TgLocationSettings } from "../../../_components/tg-location-settings.client"
import { fill, plural } from "../../../_libs/words"
import { AboutYou } from "./about.client"
import { AreaWindow } from "./area-window.client"
import { type Area, press, useMine, useSearch } from "./door.client"
import type { MapsUi } from "./ui.i18n"
import { AreaField, AroundRow, Exact, LoadingRow, Mine, nameOf, Pick, Rule } from "./views.client"

const big = "h-12 w-full rounded-xl text-[length:var(--fs-body)]"

export function TgMaps({ lang, ui, dialogUi }: { lang: string; ui: MapsUi; dialogUi: AppDialogUi }) {
  const { mine, away, refresh } = useMine(lang)
  const { search, run, stop } = useSearch(lang)
  const [words, setWords] = useState("")
  const [asking, setAsking] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const noPoint = error === ui.denied // Telegram asks for the point once per bot; after a «no» only its settings give it back

  useEffect(() => { const f = new URLSearchParams(window.location.search).get("find"); if (f) setWords(f.slice(0, 80)) }, [])
  const look = useCallback((v: string) => { const text = v.trim(); setPicked(null); setError(null); if (text.length > 1) void run({ find: text }) }, [run])
  // a pause in the typing is the question; the first answer weighs an area over the internet, so not a letter at a time
  useEffect(() => { if (words.trim().length < 2) return; const t = setTimeout(() => look(words), 700); return () => clearTimeout(t) }, [words, look])
  const type = (v: string) => { setWords(v); setError(null); if (v.trim().length < 2) stop() }

  const around = async () => {
    setAsking(true); setError(null)
    const p = await currentPoint()
    setAsking(false)
    if (typeof p === "string") { setError(p === "denied" ? ui.denied : ui.unavailable); return }
    setWords(""); setPicked(null)
    void run({ lat: String(p.lat), lon: String(p.lon) })
  }
  const order = async (area: Area) => {
    setBusy(true); setError(null)
    const r = await press(lang, { do: "order", area: { ...area, name: nameOf(area, ui) } })
    setBusy(false)
    if (!r.ok) { setError(r.reason === "away" ? (r.away === "none" ? ui.noEngine : ui.silent) : fill(ui.refused, { why: whyWords(r.reason, lang) })); return }
    setWords(""); setPicked(null); setOpen(null); stop()
    window.history.replaceState(null, "", window.location.pathname)
    await refresh()
    window.scrollTo({ top: 0 })
  }
  const drop = async (id: string) => {
    setBusy(true); setError(null)
    const r = await press(lang, { do: "drop", id })
    setBusy(false)
    if (!r.ok) { setError(r.away === "none" ? ui.noEngine : ui.silent); return }
    setOpen(null)
    await refresh()
  }

  const choosing = search.busy || search.found !== null
  const loading = (mine ?? []).filter((a) => a.state === "loading")
  const kept = (mine ?? []).filter((a) => a.state !== "loading")
  const ready = kept.filter((a) => a.state === "ready")
  const chosen = search.found?.find((a) => a.id === picked) ?? search.found?.[0] ?? null
  const have = chosen ? ready.some((a) => a.id === chosen.id) || loading.some((a) => a.id === chosen.id) : false
  const window1 = mine?.find((a) => a.id === open) ?? null
  const total = sizeWords(ready.reduce((n, a) => n + (a.bytes ?? 0), 0), lang)
  const line = mine === null ? ui.asking : loading.length ? fill(ui.loadingLine, { name: loading[0].name })
    : ready.length ? fill(ui.manyLine, { maps: ready.length === 1 ? ready[0].name : plural(ui.maps, ready.length, lang), size: total ?? "" }) : ui.noneYet
  const size = chosen ? sizeWords(chosen.bytes, lang) : null
  const field = (hint: string) => <AreaField hint={hint} onChange={type} onEnter={() => look(words)} ui={ui} value={words} />
  const trouble = error && !window1 ? (
    <div className="flex flex-col items-start gap-2.5 px-4" data-block="tg-maps-error" role="alert">
      <p className={`text-[length:var(--fs-small)] leading-normal ${noPoint ? "text-muted-foreground" : "text-destructive"}`} data-block="tg-maps-error-text">{error}</p>
      {noPoint ? <TgLocationSettings className="text-[length:var(--fs-body)]" label={ui.settings} /> : null}
    </div>
  ) : null

  return (
    <div className="flex min-h-dvh flex-col gap-5" data-app-column="" data-block="tg-maps">
      <TgHead back={{ href: `/${lang}/tg/settings`, label: ui.back }} line={line} title={ui.title} />
      <div className="flex flex-1 flex-col gap-6 px-3" data-block="tg-maps-body">
        {choosing ? (
          <>
            {field(ui.field)}
            <Pick chosen={chosen} lang={lang} onPick={setPicked} search={search} ui={ui} />
            {search.found && !search.found.length && !search.away ? <AroundRow onPress={() => void around()} ui={ui} waiting={asking} /> : null}
            {trouble}
            {chosen ? (
              <TgDock name="tg-maps">
                <Button className={big} disabled={busy || have} onClick={() => void order(chosen)}>
                  {have ? ui.have : fill(size ? ui.load : ui.loadBare, { name: nameOf(chosen, ui), size: size ?? "" })}
                </Button>
              </TgDock>
            ) : null}
          </>
        ) : mine === null ? null : (
          <>
            {away ? <TgNote>{away === "none" ? ui.noEngine : ui.silent}</TgNote> : null}
            {loading.length ? (
              <>
                <TgGroup>{loading.map((a, i) => <LoadingRow area={a} divided={i > 0} key={a.id} lang={lang} onPress={() => { setError(null); setOpen(a.id) }} ui={ui} />)}</TgGroup>
                <TgNote>{ui.note}</TgNote>
                {loading.length === 1 ? <Button className={big} disabled={busy} onClick={() => void drop(loading[0].id)} variant="secondary">{ui.stop}</Button> : null}
              </>
            ) : null}
            {kept.length ? <Mine areas={kept} lang={lang} onOpen={(id) => { setError(null); setOpen(id) }} ui={ui} /> : null}
            {mine.length ? (
              <>
                {field(ui.add)}
                {trouble}
                <AboutYou always lang={lang} ui={ui} />
                {kept.length ? <TgNote>{ui.foot}</TgNote> : null}
              </>
            ) : (
              <>
                <div className="flex flex-col gap-3" data-block="tg-maps-first">
                  <Rule ui={ui} />
                  {field(ui.field)}
                  <AroundRow onPress={() => void around()} ui={ui} waiting={asking} />
                  {trouble}
                </div>
                <Exact ui={ui} />
                <AboutYou always={false} lang={lang} ui={ui} />
              </>
            )}
            <div className="pb-10" data-block="tg-maps-end" />
          </>
        )}
      </div>
      {window1 ? <AreaWindow area={window1} busy={busy} dialogUi={dialogUi} error={error} lang={lang} onAgain={() => void order(window1)} onClose={() => { setOpen(null); setError(null) }} onDrop={() => void drop(window1.id)} ui={ui} /> : null}
    </div>
  )
}
