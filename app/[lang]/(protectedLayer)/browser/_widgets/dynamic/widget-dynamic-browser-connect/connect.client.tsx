"use client"
// @local — the helper that connects the person's browser (core step 1012-2, the agreed screens 7, 8, 9): one step, one drawing, a check after each, and a
// proof by deed at the end. The step is worked out by «Браузер» at every opening; this talk is kept nowhere, words and photos go to one question of a
// model and are forgotten (its contract, GET /api/contract → `helper`). Drawn by the chat tool as every talk of the Mini App.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatButton, ChatMessage, ChatPicker, ChatSendPayload, ChatSmall, ChatVoice } from "@/_tools/chat/types/chat"
import { TG_DOCK } from "@/components/tg/tg-dock"
import { toTalkEnd, useStayAtEnd } from "@/components/tg/tg-talk-end.client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { doorOf, hearMessage, press } from "@/lib/browser/door.client"
import type { BrowserState } from "@/lib/browser/face"
import { oneKeyboard } from "@/lib/chat/one-keyboard.mjs"
import { TgNotice } from "@/components/tg/tg-notice"
import { theClock } from "@/lib/clock-window.mjs"
import { drawing } from "../../../_libs/drawings"
import { shrink } from "./photo.client"
import { ConnectTop, type Mark } from "./top.client"
import type { ConnectUi } from "./ui.i18n"

type Known = { id: string; name?: string | null }
type Said = { ok?: boolean; error?: string; step?: number; marks?: Mark[]; check?: "look" | "check" | "probe" | null; draw?: number | null; again?: number | null; proven?: boolean; state?: BrowserState; browsers?: Known[]; answer?: string }
type Line = ChatMessage & { past?: ChatSmall | null }
const FRESH: Mark[] = ["now", "next", "next", "next", "next"]
const MODELS = ["sonnet", "haiku", "opus"], EFFORTS = ["low", "medium", "high"]
const rest = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function Connect({ lang, ui, workWord }: { lang: string; ui: ConnectUi; workWord: string }) {
  const [lines, setLines] = useState<Line[]>([])
  const [marks, setMarks] = useState<Mark[]>(FRESH)
  const [busy, setBusy] = useState<string | null>(null) // the words of the cloud while something goes on
  const [how, setHow] = useState({ model: "sonnet", effort: "medium" })
  const [done, setDone] = useState(false)
  const now = useRef<Said>({}), profile = useRef(false), n = useRef(0)
  const box = useRef<HTMLDivElement>(null)
  const router = useRouter()
  useStayAtEnd(box, true)

  const add = useCallback((from: "user" | "assistant", text: string, more: Partial<Line> = {}) => {
    n.current += 1
    const id = `c${n.current}`, clock = theClock(), time = clock.hour(clock.now(), lang)
    setLines((l) => [...l, { id, from, text, time, ...more }])
  }, [lang])
  const key = (label: string, v: string): ChatButton[] => [{ label, press: v }]

  /** One step on the screen: what is already there, what to do, where to press. `same` — the check came back with the same step. */
  const show = useCallback((s: Said, same = false) => {
    now.current = s
    if (s.marks) setMarks(s.marks)
    if (s.step === 6) { setDone(true); return }
    const step = (s.step ?? 1) as 1 | 2 | 3 | 4 | 5, w = ui.step[step], why = s.state?.reason
    const keys = [key(ui.check, "check"), key(ui.noSee, "photo")]
    if (why === "claude_limit" || why === "away") { add("assistant", why === "away" ? ui.away : ui.limit, { buttons: [key(ui.check, "check"), key(ui.later, "later")] }); return }
    const account = s.state?.account ?? ""
    const what = same ? (step === 3 ? ui.again3 : ui.again) : step === 4 && account ? ui.asAccount.replace("{account}", account) : `**${w.do}**`
    const draw = (same ? s.again : s.draw) ?? step
    add("assistant", `${same || !w.have ? "" : `🟢 ${w.have}\n`}${what}`, { attachments: [{ kind: "image", url: drawing(draw, ui.draw, account), mediaType: "image/svg+xml", name: ui.step[draw as 1].draw }], photoBelow: true, buttons: keys })
  }, [add, ui])

  const ask = useCallback(async (): Promise<Said> => {
    try { return (await (await fetch(`${doorOf(lang)}?step=${profile.current ? "profile" : "now"}`, { cache: "no-store" })).json()) as Said } catch { return { ok: false, error: "silent" } }
  }, [lang])

  /** A refusal in words; the question stands with its keys again. */
  const wrong = useCallback((e: string | undefined, retry: string) => {
    const text = e === "silent" ? ui.silent : e === "stale" || e === "no-data" ? ui.stale : e === "not-owner" || e === "not-allowed" ? ui.notOwner : ui.failed
    add("assistant", text, { buttons: [key(ui.check, retry), key(ui.later, "later")] })
  }, [add, ui])

  const hello = useRef(false)
  useEffect(() => {
    if (hello.current) return
    hello.current = true
    void hearMessage(lang)
    add("assistant", ui.hello)
    add("assistant", ui.atComputer, { buttons: [key(ui.yes, "yes"), key(ui.link, "link"), key(ui.later, "later")] })
    void ask().then((s) => { if (s.ok) { now.current = s; if (s.marks) setMarks(s.marks) } })
  }, [add, ask, lang, ui])

  /** «Сделал, проверь»: what it does is the step's own (`check` of the contract). */
  const check = useCallback(async () => {
    const was = now.current
    if (!was.check || was.check === "look") {
      if ((was.step ?? 1) >= 2) profile.current = true
      setBusy(ui.checking)
      const s = await ask()
      setBusy(null)
      if (!s.ok) return wrong(s.error, "check")
      return show(s, s.step === was.step)
    }
    const probe = was.check === "probe"
    setBusy(probe ? ui.opening : ui.checking)
    let s = (await press(lang, { do: was.check, ...(profile.current ? { profile: true } : {}) })) as Said
    // the road to the phone gives up before two minutes; the check itself goes on — its end is seen by the step
    for (let i = 0; probe && !s.ok && s.error === "silent" && i < 12; i++) { await rest(5000); const again = await ask(); if (again.step === 6) s = { ...again, proven: true } }
    setBusy(null)
    if (!s.ok) return wrong(s.error, "check")
    if (was.check === "check" && (s.browsers?.length ?? 0) > 1) {
      now.current = s
      if (s.marks) setMarks(s.marks)
      return add("assistant", ui.which, { buttons: s.browsers?.map((b) => key(b.name || ui.nameless, `b:${b.id}`)) })
    }
    if (probe && !s.proven) { add("assistant", ui.notOpened); return show(s, true) }
    show(s, s.step === was.step)
  }, [add, ask, lang, show, ui, wrong])

  const onKey = useCallback(async (k: ChatButton, m: ChatMessage) => {
    const v = k.press ?? ""
    requestAnimationFrame(toTalkEnd)
    setLines((l) => l.map((x) => (x.id === m.id ? { ...x, past: null, buttons: undefined } : x)))
    n.current += 1
    setLines((l) => [...l, { id: `c${n.current}`, from: "user", text: ui.chose.replace("{what}", k.label), note: {} }])
    if (v === "later") { router.push(`/${lang}/browser`); return }
    if (v === "photo") { add("assistant", ui.photo, { buttons: [key(ui.check, "check")] }); return }
    if (v === "link") {
      setBusy(ui.checking)
      const r = await press(lang, { do: "link" })
      setBusy(null)
      add("assistant", r.ok ? ui.linkSent : ui.linkFailed, { buttons: [key(ui.yes, "yes"), ...(r.ok ? [] : [key(ui.link, "link")]), key(ui.later, "later")] })
      return
    }
    if (v === "yes") {
      setBusy(ui.checking)
      const s = await ask()
      setBusy(null)
      if (!s.ok) return wrong(s.error, "yes")
      return show(s)
    }
    if (v.startsWith("b:")) {
      setBusy(ui.checking)
      const s = (await press(lang, { do: "browser", id: v.slice(2) })) as Said
      setBusy(null)
      if (!s.ok) return wrong(s.error, "check")
      return show(s)
    }
    void check()
  }, [add, ask, check, lang, router, show, ui, wrong])

  const onSend = useCallback(async ({ text, files }: ChatSendPayload) => {
    const photo = files[0]
    if (photo && !photo.mediaType.startsWith("image/")) { add("assistant", ui.onlyPhoto); throw new Error("not a photo") }
    const url = photo ? await shrink(photo.url) : null
    add("user", text, url ? { attachments: [{ kind: "image", url, mediaType: "image/jpeg" }] } : {})
    setBusy(ui.thinking)
    const r = (await press(lang, { do: "ask", ...(text.trim() ? { words: text.slice(0, 1000) } : {}), ...(url ? { photo: url } : {}), step: Math.min(5, now.current.step ?? 1), ...how })) as Said
    setBusy(null)
    if (r.ok && r.answer) add("assistant", r.answer, { buttons: [key(ui.check, "check"), key(ui.noSee, "photo")] })
    else add("assistant", r.error === "busy" ? ui.busy : r.error === "claude_limit" ? ui.limit : r.error === "stale" || r.error === "no-data" ? ui.stale : ui.noAnswer, { buttons: [key(ui.check, "check"), key(ui.later, "later")] })
  }, [add, how, lang, ui])

  const f = ui.field
  const pickers: ChatPicker[] = [
    { id: "model", label: f.model, value: how.model, options: MODELS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1), hint: f.models[v] })), onChange: (model) => setHow((h) => ({ ...h, model })) },
    { id: "effort", label: f.effort, value: how.effort, options: EFFORTS.map((v) => ({ value: v, label: v, short: f.effortShort.replace("{e}", v), hint: f.efforts[v] })), onChange: (effort) => setHow((h) => ({ ...h, effort })) },
  ]
  const voice = useMemo<ChatVoice>(() => ({ lang, url: `/${lang}/tg/api/transcribe` }), [lang])
  return (
    <div className="flex min-h-dvh flex-col" data-app-column="" data-block="browser-connect" data-step={done ? 6 : marks.indexOf("now") + 1} data-tg-wallpaper="">
      <ConnectTop marks={marks} ui={ui} ways={[{ label: workWord, href: `/${lang}/browser` }, { label: ui.home, href: `/${lang}/tg` }]} />
      <div className="flex flex-1 flex-col px-3" data-block="browser-connect-talk" ref={box}>
        <Chat
          bottom={done ? (
            <TgNotice about={ui.done.site} text={ui.done.text} title={ui.done.title} tone="done">
              <Button className="h-11 rounded-[11px] text-[length:var(--fs-body)]" onClick={() => router.push(`/${lang}/tg`)} type="button">{ui.done.back}</Button>
              <Button className="h-11 rounded-[11px] text-[length:var(--fs-body)]" disabled type="button" variant="secondary">{ui.done.practise}<Badge data-block="brcs1" variant="outline">{ui.done.soon}</Badge></Button>
            </TgNotice>
          ) : null}
          className="flex-1"
          composerClassName={TG_DOCK}
          keysBusy={busy !== null}
          look="bubbles"
          messages={oneKeyboard(lines, { closed: busy !== null })}
          onKey={(k, m) => void onKey(k, m)}
          onSend={onSend}
          photos="large"
          pickers={pickers}
          size="large"
          thinking={busy ? { text: busy } : null}
          ui={ui.chat}
          voice={voice}
        />
      </div>
    </div>
  )
}
