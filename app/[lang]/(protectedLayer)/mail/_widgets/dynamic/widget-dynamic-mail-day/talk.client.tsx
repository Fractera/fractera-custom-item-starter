"use client"
// @local — «Чат» of the mail of a day (core step 1015, the agreed screens 7 and 10; Roma, 2026-12-26, Telegram 4764): the person asks about their letters in two words, the answer names the letter it was taken from. Above the talk stands
// the day itself — its numbers are counted at this very opening — or, on the day the mail was connected, its first check. Drawn by the chat tool as every talk of the Mini App. A day behind is read. Bound to this widget.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Chat from "@/_tools/chat/client/chat.client"
import type { ChatButton, ChatMessage, ChatPicker, ChatSendPayload, ChatVoice } from "@/_tools/chat/types/chat"
import { type StoredMessage, toChatMessage } from "@/components/tg/tg-chat-message"
import { TG_DOCK } from "@/components/tg/tg-dock"
import { toTalkEnd, useStayAtEnd } from "@/components/tg/tg-talk-end.client"
import { Button } from "@/components/ui/button"
import { useClock } from "@/lib/clock.client"
import { oneKeyboard } from "@/lib/chat/one-keyboard.mjs"
import { drawDraft, LIVE } from "@/lib/mail/draft-face.mjs"
import { type MailDay, type MailState, namesOf } from "@/lib/mail/face"
import { lastChoice } from "@/lib/matters/choice.mjs"
import { fill, plural } from "@/lib/words"
import { MailGone } from "../../../_components/mail-gone.client"
import type { MailWords } from "../../../_libs/words.i18n"
import { FirstCheck } from "./first.client"
import { useMailTalk } from "./talk-door.client"
import type { TalkUi } from "./talk.i18n"
import { DayWait } from "./wait"

const MODELS = ["opus", "sonnet", "haiku"], EFFORTS = ["low", "medium", "high"]
const NOBODY = { who: {}, voice: {} }
/** A reply that waits for a word stands as its card, one that was dealt with as a thin one; from the press on it says that it is on its way. */
const cardOf = (m: StoredMessage, lang: string, pressed: { id: string; press: string } | null): Partial<ChatMessage> => {
  const d = m.metadata?.draft
  if (!d) return {}
  const card = drawDraft(pressed?.id === m.id && pressed.press === "send" ? { ...d, state: "going" } : d, { lang, base: `/${lang}/mail` })
  return card.form || card.small ? { ...card, text: null } : {}
}

type Props = { lang: string; day: string; today: string; state: MailState; data: MailDay | null; words: MailWords; talk: TalkUi; onToday: () => void; onLetters: () => void; onSettings: () => void }

export function MailTalk({ lang, day, today, state, data, words: w, talk: ui, onToday, onLetters, onSettings }: Props) {
  const { talk, failed, read, earlier, ask } = useMailTalk(lang, day)
  const [mine, setMine] = useState<string | null>(null) // their words, on the screen from the press until the kept ones are here
  const [note, setNote] = useState(""), [picked, setPicked] = useState<{ model: string; effort: string } | null>(null)
  const box = useRef<HTMLDivElement>(null), t = w.talk, behind = day < today
  useStayAtEnd(box, talk !== null)
  const last = useMemo(() => lastChoice(talk?.messages ?? []), [talk]), how = picked ?? { model: last.model ?? "sonnet", effort: last.effort ?? "medium" }

  const onSend = useCallback(async ({ text, files }: ChatSendPayload) => {
    setNote("")
    // thrown: the field keeps the words
    if (files.length) { setNote(t.noFiles); throw new Error("files") }
    setMine(text)
    requestAnimationFrame(toTalkEnd)
    // the field is free at once: the answer comes into the talk by itself, a refusal stands under it
    void ask({ text, ...(picked || last.model ? { model: how.model, effort: how.model === "opus" ? how.effort : "medium" } : {}) }).then(async (r) => {
      if (!r.ok) setNote(r.error === "busy" ? t.busy : t.notSent)
      await read()
      setMine(null)
      requestAnimationFrame(toTalkEnd)
    })
  }, [ask, read, picked, last.model, how.model, how.effort, t])

  // a key of a reply that waits: the text it is for goes with it by its hash, so what is sent is what stands on this screen
  const [pressed, setPressed] = useState<{ id: string; press: string } | null>(null)
  const onKey = useCallback((key: ChatButton, m: ChatMessage) => {
    if (!key.press || pressed) return
    setNote("")
    setPressed({ id: m.id, press: key.press })
    void ask({ id: m.id, press: key.press, hash: talk?.messages.find((x) => x.id === m.id)?.metadata?.draft?.hash }).then(async (r) => {
      if (!r.ok) setNote(r.error === "busy" ? t.busy : r.error === "over" || r.error === "other_text" ? t.over : t.notSent)
      await read()
      setPressed(null)
      if (r.ok) requestAnimationFrame(toTalkEnd)
    })
  }, [ask, read, pressed, talk, t])

  // the first check belongs to the day it ended on; while it goes on — to today
  const clock = useClock(), first = state.first ?? null, checked = first && (first.ended ? clock.dayAt(first.ended * 1000) === day : day === today) ? first : null
  const kept = useMemo<ChatMessage[]>(() => (talk?.messages ?? []).map((m) => ({ ...toChatMessage(m, lang, NOBODY), who: null, day: null, ...cardOf(m, lang, pressed) })), [talk, lang, pressed, clock])
  const live = useMemo<ChatMessage[]>(() => {
    if (checked || !data) return []
    const n = plural(w.letters.count, data.letters, lang), k = data.waiting.length + (data.more?.waiting ?? 0), names = namesOf(data.waiting, lang, w.letters.more, k)
    const line = names ? fill(t.waits, { n, k, names }) : data.letters ? fill(t.nobody, { n }) : t.none
    return [{ id: "mail-day", from: "assistant", text: `**${behind ? w.title : t.day}**\n${line}` }]
  }, [checked, data, behind, lang, t, w])
  useEffect(() => { if (mine) toTalkEnd() }, [mine])

  if (!talk) return failed ? <MailGone absent={false} onAgain={() => void read()} words={w} /> : <DayWait />
  const making = pressed !== null && pressed.press.startsWith("to:"), thinking = mine !== null || talk.busy || making, f = ui.field
  // nothing was said yet on the day of the connection: the talk begins with what the person did, and the first check stands last, by the field (the agreed screen 7)
  const said = kept.length > 0 || mine !== null, chose: ChatMessage[] = checked && !said ? [{ id: "mail-chose", from: "user", text: fill(w.first.chose, { what: w.first.enter }), note: {} }] : []
  const messages: ChatMessage[] = [...live, ...chose, ...kept, ...(mine ? [{ id: "mail-mine", from: "user" as const, text: mine }] : [])]
  // a reply left on a day behind still takes a word
  const waiting = LIVE.includes(String(talk.messages.at(-1)?.metadata?.draft?.state))
  const pickers: ChatPicker[] = [
    { id: "model", label: f.model, value: how.model, options: MODELS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1), hint: f.models[v] })), onChange: (model) => setPicked({ ...how, model }) },
    { id: "effort", label: f.effort, value: how.model === "opus" ? how.effort : "medium", options: EFFORTS.map((v) => ({ value: v, label: v, short: f.effortShort.replace("{e}", v), hint: f.efforts[v] })), disabled: how.model !== "opus", onChange: (effort) => setPicked({ ...how, effort }) },
  ]
  const voice: ChatVoice = { lang, url: `/${lang}/tg/api/transcribe` }
  const check = checked ? <FirstCheck first={checked} lang={lang} onLetters={onLetters} onSettings={onSettings} state={state} words={w} /> : null
  return (
    <div className="flex flex-1 flex-col px-3" data-block="mail-talk" data-thinking={thinking || undefined} ref={box}>
      <Chat
        bottom={<>
          {check && !said ? check : null}
          {note ? <p className="self-center rounded-xl bg-[var(--tg-card)] px-3 py-2 text-[length:var(--fs-small)] text-destructive" data-block="mail-talk-note" role="alert">{note}</p> : null}
        </>}
        className="flex-1"
        composerClassName={TG_DOCK}
        keysBusy={thinking || pressed !== null}
        look="bubbles"
        messages={oneKeyboard(messages, { closed: thinking })}
        onKey={onKey}
        onSend={behind && !waiting ? undefined : onSend}
        pickers={pickers}
        size="large"
        thinking={thinking ? { text: making ? t.writing : t.thinking } : null}
        top={<>
          {talk.before ? <Button className="self-center" onClick={() => void earlier()} size="sm" type="button" variant="outline">{t.earlier}</Button> : null}
          {check && said ? check : null}
        </>}
        ui={{ ...ui.chat, placeholder: waiting ? t.answer : t.placeholder, emptyTitle: behind ? t.emptyPast.title : t.empty.title, emptyNote: behind ? t.emptyPast.text : t.empty.text }}
        voice={voice}
      />
      {behind && !waiting ? <div className={TG_DOCK} data-block="mail-talk-behind"><Button className="h-12 w-full rounded-xl text-[length:var(--fs-body)]" onClick={onToday} type="button">{t.toToday}</Button></div> : null}
    </div>
  )
}
