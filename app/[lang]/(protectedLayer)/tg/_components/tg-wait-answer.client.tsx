"use client"
// @local — the standard form of a card's window in this element's Mini App (core step 918-8; Roma, Telegram 4102: «нету возможности
// отреагировать на это уведомления так чтобы написать комментарий записать аудио голос или приложить картинку или документ … каждая
// подобное уведомление это стандартная форма … в равной степени нативных элементов и кастомных»): the comment, typed or dictated (the
// element's own transcription proxy), and up to five photos or documents — the same as the core's Pult. An answer card requires text or a
// file; any other card takes them when given. A file goes to the core as base64; the core keeps it in this element's own data and its path
// rides the agent's wake line.
import { Paperclip, X } from "lucide-react"
import { useRef, useState } from "react"
import { VoiceControl } from "@/components/form/voice-control.client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Small } from "@/components/ui/typography"
import type { TgWaitUi } from "./tg-wait.i18n"

export type WaitFile = { name: string; type: string; size: number }
type Act = (body: Record<string, unknown>) => Promise<{ ok?: boolean; reason?: string; file?: WaitFile } | null>

const FILES_MAX = 5
const FILE_MAX = 7 * 1024 * 1024
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (h, k: string) => v[k] ?? h)
const base64 = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf)
  let out = ""
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(out)
}

export function TgWaitAnswer({ id, answer, lang, ui, text, onText, files, onFiles, act, busy }: {
  id: string; answer: boolean; lang: string; ui: TgWaitUi; text: string; onText: (t: string) => void
  files: WaitFile[]; onFiles: (f: WaitFile[]) => void; act: Act; busy: boolean
}) {
  const pick = useRef<HTMLInputElement>(null)
  const [err, setErr] = useState("")
  const add = async (list: FileList | null) => {
    setErr("")
    let now = files
    for (const f of Array.from(list ?? [])) {
      if (now.length >= FILES_MAX) { setErr(ui.filesMax); break }
      if (f.size > FILE_MAX) { setErr(fill(ui.fileTooBig, { name: f.name })); continue }
      const d = await act({ act: "attach", id, file: { name: f.name, type: f.type || "application/octet-stream", data: base64(await f.arrayBuffer()) } })
      if (d?.ok && d.file) { now = [...now, d.file]; onFiles(now) } else setErr(fill(ui.fileFailed, { name: f.name, reason: d?.reason ?? "?" }))
    }
    if (pick.current) pick.current.value = ""
  }
  const drop = async (name: string) => {
    const d = await act({ act: "unattach", id, name })
    if (d?.ok) onFiles(files.filter((f) => f.name !== name))
  }
  return (
    <div className="flex flex-col gap-2" data-block="tg-wait-answer" data-answer={answer ? "required" : "optional"}>
      <Small data-block="tgwa1" id={`tg-wait-answer-${id}`}>{answer ? ui.answerLabel : ui.commentLabel}</Small>
      <VoiceControl apiUrl="/api/agent-kit/core/api/transcribe" id={`tg-wait-text-${id}`} labelledBy={`tg-wait-answer-${id}`} lang={lang} onChange={onText}
        placeholder={answer ? ui.answerHint : ui.commentHint} rows={answer ? 4 : 3} value={text} variant="textarea" />
      <Input accept="image/*,application/pdf,.doc,.docx,.txt,.md" className="hidden" data-block="tg-wait-file-input" multiple onChange={(e) => void add(e.target.files)} ref={pick} type="file" />
      <Button className="self-start" data-block="tg-wait-attach" disabled={busy || files.length >= FILES_MAX} onClick={() => pick.current?.click()} size="sm" type="button" variant="outline">
        <Paperclip aria-hidden data-icon="inline-start" />{ui.attach}
      </Button>
      {files.length ? (
        <div className="flex flex-wrap gap-1.5" data-block="tg-wait-files">
          {files.map((f) => (
            <Badge className="gap-1 pr-1" data-block="tg-wait-file" key={f.name} variant="secondary">
              <span className="max-w-40 truncate">{f.name}</span>
              <Button aria-label={fill(ui.removeFile, { name: f.name })} className="size-5" disabled={busy} onClick={() => void drop(f.name)} size="icon" type="button" variant="ghost"><X aria-hidden /></Button>
            </Badge>
          ))}
        </div>
      ) : null}
      {err ? <Small data-block="tgwa2" className="text-destructive">{err}</Small> : null}
    </div>
  )
}
