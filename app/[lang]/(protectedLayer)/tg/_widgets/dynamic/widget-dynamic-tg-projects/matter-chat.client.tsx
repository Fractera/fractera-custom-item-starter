"use client"
// @local — the loader of ONE matter's chat for this screen (node step 968-B1; Roma 1151: «чат дела — его единственный источник
// правды», the mock round 2 approved in 1156). It reads the element's chat store through the Mini App's locked door `tg/api/chat`
// (968-A3), ten messages at a time, older ones on «Показать раньше», and hands them to the core's chat tool (`_tools/chat` 1.1.0, taken
// whole): pictures at the bubble's width, the person's bubble on the card colour (the mock's finding: `bg-secondary` melted into the
// Mini App's grey page). Read only: the law (CLAUDE.md §3) forbids a new path that pastes a matter's words into the face, so the input
// comes with the matter's executor (968-B3); until then the person writes through «Перейти в чат».
// 968-D2: the branches — the trunk's own talk with its tiles, a branch's own talk with its head and its sub-branches (matter-branches).
// 🔒 A file part's `storage:<id>` never reaches the browser: its picture is read at the part's address through `tg/api/chat/file`.
// 968-B4 (Roma 1209 and 1225, the mock round 3): the talk is a messenger — the chat tool 1.2.0 `look="bubbles"` at `size="large"` (18 px),
// both sides in bubbles with a tail, the time inside, a day line between days; the Mini App's own colours (`--chat-*`, globals.css). The
// Telegram plugin's words for a message with no caption («(photo)» …) are not shown beside its file — talk kept before the writer
// dropped them (core 968-B4-a) still holds them.
// 968-B3 (Roma 1209, 1265): the field — the chat tool 1.3.0's own (files before sending, the microphone, model and effort), stuck to the
// bottom of the screen; its words go to this matter's executor (matter-field). A matter with no talk yet opens as an empty talk with the
// field — the person starts it here (B1 kept the old screen for it only because nobody could write there). A closed branch has no field.
// core step 993-11-1 (Roma 3499, the mock 3564–3567): a message kept with the keyboard it carried in Telegram (`data-buttons`) shows it under
// its bubble — the chat tool 1.4.0 draws Telegram's inline keyboard; a key opens the same window it opens in Telegram, in place.
// Round 2 (Roma, 2026-12-22, Telegram 3598: the buttons never stand twice in a talk): the last message that carries a keyboard
// draws it, the earlier ones lose theirs on the screen (`lib/chat/one-keyboard.mjs`) — the store keeps them.
// core step 993-11-2: while the matter's executor works, the talk ends with its live cloud — Telegram's lines of steps (matter-run, the chat
// tool 1.7.0's `thinking.lines`); its end reloads the talk, so the answer stands where the cloud stood.
// core step 993-11-5: what stands in the agent's way — the subscription, Claude's question, the person's card — is the talk's last message with
// «📲 Открыть» and a window that comes up here (matter-stands).
// core step 993-11-4: the secretary's morning question is a message of this talk with its two keys (review.client).
// core step 1016 (Roma, 2026-12-26, Telegram 4778): dealt with — by a key, by words, by the voice — it stands as the matter's small card; a run that ends reads the matter anew too, for its words may have closed it.
// core step 993-11-3: a build's card (`data-card`) is drawn at the top of its bubble — state, model, bar, steps ✅ ⏳ ○ — and moves in place:
// while a build card stands at work, the talk reads itself again every 10 s while visible; its words (the order) give way to the card.

import { useCallback, useEffect, useRef, useState } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import { TG_DOCK } from "@/components/tg/tg-dock"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { oneKeyboard } from "@/lib/chat/one-keyboard.mjs"
import { AT_WORK, type MatterFace, type StoredMessage, toChatMessage } from "@/components/tg/tg-chat-message"
import { TgBranchHead, TgBranchTiles, TgClosedNotice, useBranchHash, useBranchState, type Here, type Tile } from "./matter-branches.client"
import { useStayAtEnd } from "@/components/tg/tg-talk-end.client"
import { useClock } from "@/lib/clock.client"
import { useMatterAsk } from "./asked.client"
import { useMatterField } from "./matter-field.client"
import { useMatterRun } from "./matter-run.client"
import { type StandWords, useMatterStands } from "./matter-stands.client"
import { type MatterReview, useMatterReview } from "./review.client"
import type { TreeUi } from "./ui.i18n"

type Stored = StoredMessage
type Page = { ok?: boolean; messages?: Stored[]; before?: boolean; face?: MatterFace }
export type MatterChatState = "loading" | "empty" | "ready" | "failed"

const PAGE = 10
/** The field at the bottom of the screen, full width over the page's padding, above the phone's home line (Telegram's and the browser's). */
const FIELD = TG_DOCK
/** 993-11-3: how often the talk reads itself again while a build's card moves */
const MOVING_MS = 10_000

export function TgMatterChat({ lang, chat, matter, ui, dialogUi, onState, stands: standWords, review }: {
  lang: string; chat: string; matter: string; ui: TreeUi["chat"]; dialogUi: AppDialogUi; onState: (s: MatterChatState) => void; stands: StandWords; review: MatterReview
}) {
  useClock() // its hours are drawn again when the clock is changed
  const branch = useBranchHash()
  const [rows, setRows] = useState<Stored[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tiles, setTiles] = useState<Tile[]>([])
  const [here, setHere] = useState<Here | null>(null)
  const [face, setFace] = useState<MatterFace | null>(null)
  const [tick, setTick] = useState(0)
  // loaded once, the talk stays on the screen while it is read again — the field keeps what is being written
  const [loaded, setLoaded] = useState(false)
  const ever = useRef(false)
  const shown = useCallback((s: MatterChatState) => {
    if (s === "ready") { ever.current = true; setLoaded(true) }
    // a second reading is silent: the head and the wallpaper around the talk do not blink
    if (s !== "loading" || !ever.current) onState(s)
  }, [onState])

  // 968-D2: the trunk's own talk on the matter's level, a branch's own talk inside it (its sub-branches are tiles, never mixed in)
  const page = useCallback(async (before?: string): Promise<Page | null> => {
    const q = new URLSearchParams({ chat, limit: String(PAGE) })
    if (branch) q.set("branch", branch)
    else q.set("trunk", "1")
    if (before) q.set("before", before)
    const r = await fetch(`/${lang}/tg/api/chat?${q}`, { cache: "no-store" }).catch(() => null)
    if (!r) return null
    if (r.status === 404) return { ok: true, messages: [], before: false }
    const p = r.ok ? ((await r.json()) as Page) : null
    if (p?.face) setFace(p.face)
    return p
  }, [lang, chat, branch])

  useEffect(() => {
    let live = true
    shown("loading")
    const q = new URLSearchParams({ chat, tiles: "1", parent: branch ?? "" })
    void Promise.all([
      page(),
      fetch(`/${lang}/tg/api/chat?${q}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Promise<{ tiles?: Tile[]; here?: Here | null } | null>,
    ]).then(([p, t]) => {
      if (!live) return
      if (!p?.ok) { shown("failed"); return }
      const list = p.messages ?? []
      setRows(list)
      setMore(Boolean(p.before))
      setTiles(t?.tiles ?? [])
      setHere(t?.here ?? null)
      // 968-B3: an empty talk is a talk — its field is where it starts
      shown("ready")
    })
    return () => { live = false }
  }, [page, shown, lang, chat, branch, tick])

  const earlier = useCallback(async () => {
    if (!rows.length) return
    setBusy(true)
    const p = await page(rows[0].id)
    setBusy(false)
    if (!p?.ok) return
    setRows((now) => [...(p.messages ?? []).filter((m) => !now.some((n) => n.id === m.id)), ...now])
    setMore(Boolean(p.before))
  }, [rows, page])

  // the newest page again — after the person's words and while the executor works; what was opened above stays
  const reload = useCallback(async (): Promise<Stored[] | null> => {
    const p = await page()
    if (!p?.ok) return null
    const list = p.messages ?? []
    setRows((now) => {
      const from = list[0]?.metadata?.at ?? 0
      return [...now.filter((m) => (m.metadata?.at ?? 0) < from && !list.some((l) => l.id === m.id)), ...list]
    })
    return list
  }, [page])

  const state = useBranchState({ lang, chat, ui: ui.branch, dialogUi, onDone: () => setTick((n) => n + 1) })
  const field = useMatterField({ lang, chat, matter, branch, ui, rows, reload })
  // the run began (the words it answers) or ended (its answer) — the talk reads itself again
  const onRun = useCallback(() => { void reload() }, [reload])
  const { onDone } = review
  const thinking = useMatterRun({ lang, chat, ui, onStart: onRun, onEnd: useCallback(() => { onRun(); onDone() }, [onRun, onDone]) })
  const stands = useMatterStands({ lang, ui, words: standWords, dialogUi })
  const question = useMatterReview({ file: chat, matter, face, inside: branch !== null, lang, review, reload: onRun })
  // 1015: opened from «Ждут вас» — the planner's question this matter waits with
  const asked = useMatterAsk({ lang, matter, inside: branch !== null, rows, ui: ui.asked, onDone: useCallback(() => { onRun(); onDone() }, [onRun, onDone]) })
  // 993-11-3: a build card at work moves in place — the talk reads itself again while the screen is visible
  const moving = rows.some((m) => AT_WORK.includes(m.metadata?.build?.state ?? ""))
  useEffect(() => {
    if (!moving) return
    const t = setInterval(() => { if (document.visibilityState === "visible") void reload() }, MOVING_MS)
    return () => clearInterval(t)
  }, [moving, reload])
  const box = useRef<HTMLDivElement>(null)
  useStayAtEnd(box, loaded)
  const writable = here?.state !== "closed"
  if (!loaded) return null
  return (
    <div className="flex flex-1 flex-col gap-4" data-block="tg-matter-chat" data-tg-branch={branch ?? ""} onClickCapture={(e) => { stands.onOpen(e); question.onOpen(e) }} ref={box}>
      {here ? <TgBranchHead here={here} lang={lang} matter={matter} onClose={() => state.ask(here)} ui={ui.branch} /> : null}
      {here?.state === "closed" ? <TgClosedNotice busy={state.busy} here={here} lang={lang} onReopen={() => void state.reopen(here)} ui={ui.branch} /> : null}
      {state.error && here?.state === "closed" ? <p className="text-[length:var(--fs-small)] text-destructive" data-block="tg-branch-failed">{state.error}</p> : null}
      {/* the page scrolls, not a box inside it (the mock r1): ten messages read top to bottom, the newest last, the tiles under them */}
      <Chat
        bottom={<>{thinking ? null : field.status}<TgBranchTiles inside={Boolean(here)} lang={lang} tiles={tiles} ui={ui.branch} />{question.failed}{asked.failed ? <Alert className="bg-[var(--tg-card)]" data-block="tg-asked-failed" variant="destructive"><AlertDescription>{asked.failed}</AlertDescription></Alert> : null}</>}
        className="flex-1"
        composerClassName={FIELD}
        keysBusy={asked.busy}
        messages={oneKeyboard(asked.place(question.place(rows, rows.map((m) => toChatMessage(m, lang, ui, face)), stands.message)))}
        onKey={asked.onKey}
        onSend={writable ? field.onSend : undefined}
        pickers={field.pickers}
        voice={field.voice}
        photos="large"
        top={more ? (
          <Button className="self-center" data-block="tg-matter-chat-earlier" disabled={busy} onClick={() => void earlier()} size="sm" type="button" variant="outline">
            {busy ? ui.loading : ui.earlier}
          </Button>
        ) : null}
        look="bubbles"
        size="large"
        thinking={thinking}
        ui={{ ...ui, copy: ui.run.copy }}
      />
      {state.dialog}
      {stands.windows}
      {question.sheet}
    </div>
  )
}
