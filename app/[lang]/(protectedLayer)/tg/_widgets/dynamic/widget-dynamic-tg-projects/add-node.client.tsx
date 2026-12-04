"use client"
// @local — «＋ Добавить» on any level of the Mini App's Projects tree and its window (node step 912-2; «＋» on every level — my decision
// said to Roma in Telegram 3631, uniform with his 826 for a group's items): a folder or a chat, by name, into this level — the tree's door
// `tg/api/level` writes it and the list is asked again. Renaming and deleting stay the agent's work, as for items (the owner, 505).

import { useState } from "react"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TgAddRow } from "../../../_components/tg-add-row"
import type { TreeUi } from "./ui.i18n"

type Why = keyof TreeUi["add"]["errors"]
const KNOWN: Why[] = ["no-title", "title-long", "no-folder"]

export function TgAddNode({ lang, at, place, divided, ui, dialogUi, onAdded }: {
  lang: string; at: string; place: string; divided: boolean; ui: TreeUi["add"]; dialogUi: AppDialogUi; onAdded: () => void
}) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<"folder" | "file">("file")
  const [name, setName] = useState("")
  const [sending, setSending] = useState(false)
  const [why, setWhy] = useState<Why | null>(null)
  const fits = name.trim().length > 0 && [...name.trim()].length <= 120

  const start = () => { setName(""); setWhy(null); setSending(false); setOpen(true) }

  async function add() {
    setSending(true)
    setWhy(null)
    try {
      const r = await fetch(`/${lang}/tg/api/level`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ at, kind, title: name.trim() }) })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (r.ok && j.ok) {
        setOpen(false)
        setSending(false)
        onAdded()
        return
      }
      setWhy(r.status === 401 || r.status === 403 ? "forbidden" : KNOWN.includes(j.error as Why) ? (j.error as Why) : "failed")
    } catch {
      setWhy("failed")
    }
    setSending(false)
  }

  return (
    <>
      <TgAddRow data-tg-add-node="" divided={divided} label={ui.button} onClick={start} />
      <AppDialog
        description={ui.text}
        footer={
          <>
            <Button disabled={sending} onClick={() => setOpen(false)} variant="outline">{ui.cancel}</Button>
            <Button data-tg-add-node-create="" disabled={!fits || sending} onClick={() => void add()}>{sending ? ui.creating : ui.create}</Button>
          </>
        }
        onOpenChange={(o) => { if (!sending) setOpen(o) }}
        open={open}
        size="sm"
        title={ui.title.replace("{place}", place)}
        ui={dialogUi}
      >
        <div className="flex flex-col gap-4" data-block="tg-add-node-form">
          <ButtonGroup className="w-full" data-block="tg-add-node-kind">
            {(["file", "folder"] as const).map((k) => (
              <Button aria-pressed={kind === k} className="flex-1" disabled={sending} key={k} onClick={() => setKind(k)} variant={kind === k ? "secondary" : "outline"}>
                {k === "file" ? ui.file : ui.folder}
              </Button>
            ))}
          </ButtonGroup>
          <div className="flex flex-col gap-1.5" data-block="tg-add-node-name">
            <Label htmlFor="tg-add-node-name">{ui.name}</Label>
            <Input autoComplete="off" data-tg-add-node-name="" disabled={sending} id="tg-add-node-name" maxLength={120} onChange={(e) => { setName(e.target.value); setWhy(null) }} placeholder={ui.namePlaceholder} value={name} />
          </div>
          {why ? <Alert data-block="tg-add-node-error" variant="destructive"><AlertDescription>{ui.errors[why]}</AlertDescription></Alert> : null}
        </div>
      </AppDialog>
    </>
  )
}
