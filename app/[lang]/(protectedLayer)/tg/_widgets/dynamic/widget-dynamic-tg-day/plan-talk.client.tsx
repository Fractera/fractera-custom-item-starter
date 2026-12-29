"use client"
// @local — the chat of a day (core step 1011-11; Roma, 2026-12-24, Telegram 4252, 4270, 4285, 4293): the planner's questions with their keys, the person's words and choices, the cards of the matters that stand
// on this day — drawn by the chat tool as a messenger. A key is pressed here; a key that wants a place opens its window; a shop is shown first. The field gives the words to the planner, never to the
// router, with the model the person chose. A day behind is read, a day ahead has a talk of its own. Bound to this widget.

import { X } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatButton, ChatMessage, ChatPicker, ChatSendPayload, ChatSmall, ChatUi, ChatVoice } from "@/_tools/chat/types/chat"
import { TG_DOCK } from "@/components/tg/tg-dock"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { oneKeyboard } from "@/lib/chat/one-keyboard.mjs"
import { useClock } from "@/lib/clock.client"
import { lastChoice } from "@/lib/matters/choice.mjs"
import { type ChatMessageWords, toChatMessage } from "@/components/tg/tg-chat-message"
import { currentPoint } from "../../../_components/tg-location.client"
import type { PlaceFinderUi } from "../../../_components/tg-place-finder.i18n"
import { toTalkEnd, useStayAtEnd } from "@/components/tg/tg-talk-end.client"
import { fill } from "../../../_libs/words"
import type { PlanUi } from "./plan.i18n"
import { type PlanPoint, usePlanTalk } from "./plan-door.client"
import { type PlaceAs, PlanPlaceWindow, PlanShopWindow } from "./plan-windows.client"
import type { DayUi } from "./ui.i18n"

type FieldWords = { model: string; effort: string; effortShort: string; models: Record<string, string>; efforts: Record<string, string> }
/** The words a talk of the Mini App is drawn with, given by the branch: no widget reads another's. */
export type TalkWords = ChatMessageWords & ChatUi & { field: FieldWords; run: { copy: string } }
type Asked = { v: string; as: PlaceAs; at: PlanPoint | null }

const MODELS = ["opus", "sonnet", "haiku"], EFFORTS = ["low", "medium", "high", "xhigh", "max"]
/** Whose place a key wants when it is pressed. */
const AS: Record<string, PlaceAs> = { home: "home", work: "work", name: "name", spot: "spot", shop: "shop", map: "spot" }

export function PlanTalk({ lang, day, today, change, offer, ui, way, talk: words, finder, onToday, onChanged }: {
  lang: string; day: string; today: string; change: string | null; offer: string | null; ui: PlanUi; way: DayUi["way"]; talk: TalkWords; finder: PlaceFinderUi; onToday: () => void; onChanged: () => void
}) {
  useClock() // its hours are drawn again when the clock is changed
  const [picked, setPicked] = useState<{ model: string; effort: string } | null>(null) // the person's own touch in this window
  const [model, setModel] = useState<string | null>(null) // null — not known before the first reading: the door names it
  const { talk, failed, read, post, earlier } = usePlanTalk(lang, day, model, change, offer)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const [asked, setAsked] = useState<Asked | null>(null)
  const [shown, setShown] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useStayAtEnd(box, talk !== null)

  // the field opens on the choice kept with their last words
  const last = useMemo(() => lastChoice(talk?.messages ?? []), [talk])
  const how = picked ?? talk?.how ?? { model: last.model ?? "sonnet", effort: last.effort ?? "high" }
  const byPerson = picked !== null || Boolean(talk?.how) || last.by === "person"
  const known = talk !== null
  useEffect(() => { if (known) setModel(how.model) }, [known, how.model])

  const q = talk?.question ?? null
  const press = useCallback(async (v: string, place: PlanPoint | null = null, keep = false): Promise<void> => {
    if (!q) return
    setBusy(true)
    setNote("")
    const r = await post({ do: "press", question: q.id, v, ...(place ? { place } : {}), keep })
    if (!r.ok && r.error === "need-place") {
      const as = AS[r.as ?? ""] ?? "spot"
      // «где ты сейчас» is the phone's to say; it does not — they find it on the map
      const p = q.kind === "here" ? await currentPoint() : "denied"
      setBusy(false)
      if (typeof p === "string") { setAsked({ v, as, at: place }); return }
      if (as === "name") { setAsked({ v, as, at: { lat: p.lat, lon: p.lon } }); return }
      return press(v, { lat: p.lat, lon: p.lon }, keep)
    }
    if (r.ok) { setAsked(null); setShown(null) } else setNote(r.error === "gone" ? ui.gone : r.error === "nothing" ? ui.nothing : ui.failed)
    if (r.model) setPicked({ model: r.model, effort: "high" })
    await read()
    setBusy(false)
    requestAnimationFrame(toTalkEnd)
  }, [q, post, read, ui])

  const onKey = useCallback((k: ChatButton) => {
    const v = k.press ?? "", key = q?.keys.flat().find((x) => x.v === v)
    if (key?.show !== undefined) { setShown(key.show); return }
    if (v === "box") { window.location.href = `/${lang}/tg/mail`; return } // no mailbox yet: its own screen, the letter goes by itself after it
    if (v === "own") { setAsked({ v, as: "shop", at: null }); return }
    // they have named it already («я дома»): the map is asked for the place of that name
    if (v === "map") { setAsked({ v: q?.as ?? v, as: q?.as ?? (q?.kind === "here" ? "name" : "spot"), at: null }); return }
    void press(v)
  }, [q, press, lang])

  const onSend = useCallback(async ({ text, files }: ChatSendPayload) => {
    setNote("")
    // thrown: the field keeps the words and the files
    if (files.length) { setNote(ui.noFiles); throw new Error("files") }
    const r = await post({ do: "write", text, day, model: how.model, effort: how.model === "opus" ? how.effort : "medium", ...(byPerson ? { by: "person" } : {}), ...(change ? { change } : {}) })
    if (!r.ok) { setNote(ui.notSent); throw new Error(r.error ?? "failed") }
    if (change) onChanged()
    await read()
    requestAnimationFrame(toTalkEnd)
  }, [post, read, day, how.model, how.effort, byPerson, change, onChanged, ui])

  const f = words.field
  const pickers: ChatPicker[] = [
    { id: "model", label: f.model, value: how.model, options: MODELS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1), hint: f.models[v] })), onChange: (v) => setPicked({ ...how, model: v }) },
    { id: "effort", label: f.effort, value: how.model === "opus" ? how.effort : "medium", options: EFFORTS.map((v) => ({ value: v, label: v, short: f.effortShort.replace("{e}", v), hint: f.efforts[v] })), disabled: how.model !== "opus", onChange: (v) => setPicked({ ...how, effort: v }) },
  ]
  const voice = useMemo<ChatVoice>(() => ({ lang, url: `/${lang}/tg/api/transcribe` }), [lang])

  const messages = useMemo<(ChatMessage & { past: ChatSmall | null })[]>(() => {
    const rows = talk?.messages ?? [], at = q ? rows.findLastIndex((m) => m.metadata?.ask === q.id) : -1
    return rows.map((m, i) => ({
      ...toChatMessage(m, lang, words), who: null, day: null, past: m.metadata?.past ?? null,
      // 🔒 the keys belong to the open question alone: they stand under its message and are kept nowhere
      ...(i === at ? { buttons: q?.keys.map((row) => row.map((k) => ({ label: k.label, press: k.v, ...(k.on ? { on: true } : {}) }))) } : {}),
    }))
  }, [talk, q, lang, words])

  if (!talk) return failed ? <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center" data-block="tg-plan-failed" role="alert"><p data-block="pt1fl">{ui.failed}</p><Button className="h-11" onClick={() => void read()} variant="secondary">{ui.again}</Button></div>
    : <div aria-busy="true" className="flex flex-1 flex-col justify-end gap-3 px-3 pb-24" data-block="tg-plan-wait"><Skeleton className="h-12 w-3/5 self-end rounded-2xl" /><Skeleton className="h-24 w-4/5 rounded-2xl" /></div>
  const behind = day < today, shop = shown === null ? null : q?.places?.find((p) => p.i === shown) ?? null
  return (
    <div className="flex flex-1 flex-col px-3" data-block="tg-plan-talk" data-tg-thinking={talk.thinking || undefined} ref={box}>
      <Chat
        bottom={<>
          {note ? <p className="self-center rounded-xl bg-[var(--tg-card)] px-3 py-2 text-[length:var(--fs-small)] text-destructive" data-block="tg-plan-note" role="alert">{note}</p> : null}
          {talk.change ? (
            <div className="flex items-center gap-2 rounded-xl bg-[var(--tg-card)] py-1 pr-1 pl-4" data-block="tg-plan-change">
              <span className="min-w-0 flex-1 truncate font-medium text-[length:var(--fs-body)] text-primary">{fill(ui.changing, { m: talk.change.title })}</span>
              <Button aria-label={ui.stopChanging} className="size-11" onClick={onChanged} size="icon" type="button" variant="ghost"><X aria-hidden className="size-4" /></Button>
            </div>
          ) : null}
        </>}
        className="flex-1"
        composerClassName={TG_DOCK}
        keysBusy={busy || talk.thinking}
        look="bubbles"
        messages={oneKeyboard(messages, { closed: talk.thinking })}
        onKey={onKey}
        onSend={behind ? undefined : onSend}
        photos="large"
        pickers={pickers}
        size="large"
        thinking={talk.thinking ? { text: ui.thinking } : null}
        top={talk.before ? <Button className="self-center" onClick={() => void earlier()} size="sm" type="button" variant="outline">{ui.earlier}</Button> : null}
        ui={{ ...words, placeholder: ui.placeholder, emptyTitle: behind ? ui.emptyPast : ui.empty, emptyNote: behind ? ui.emptyPastNote : ui.emptyNote }}
        voice={voice}
      />
      {behind ? <div className={TG_DOCK} data-block="tg-plan-behind"><Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" onClick={onToday}>{ui.toToday}</Button></div> : null}
      {asked ? <PlanPlaceWindow as={asked.as} at={asked.at} busy={busy} finder={finder} lang={lang} onAdd={(p, keep) => void press(asked.v, p, keep)} onClose={() => setAsked(null)} ui={ui.place} /> : null}
      {shop && q ? <PlanShopWindow back={ui.place.back} busy={busy} lang={lang} onChoose={(on) => { if (on === shop.on) setShown(null); else void press(`${on ? "pick" : "drop"}:${shop.i}`) }} onClose={() => setShown(null)} question={q} shop={shop} ui={ui.shop} way={way} /> : null}
    </div>
  )
}
