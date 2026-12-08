"use client"
// @local — the list island of «Ключи» (core step 927): asks the keys door after hydration; «Ввести» gets a one-time address of the core's
// secure form and goes there with this launch's signed data, as a key card of «Ждёт подтверждения» does (core step 893-9).

import { KeyRound } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { TgGroup, TgNote } from "../../../_components/tg-list"
import { TgRowView } from "../../../_components/tg-row"
import { fill } from "../../../_libs/words"
import type { KeysUi } from "./ui.i18n"

type Key = { name: string; help: string; where: string | null; set: boolean; tail: string | null; core: boolean; stripe: boolean }

const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

export function TgKeys({ lang, ui }: { lang: string; ui: KeysUi }) {
  const [keys, setKeys] = useState<Key[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  useEffect(() => {
    fetch(`/${lang}/tg/api/keys`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; keys?: Key[]; reason?: string }) => (d.ok ? setKeys(d.keys ?? []) : setMsg(fill(ui.failed, { reason: d.reason ?? "?" }))))
      .catch((e) => setMsg(fill(ui.failed, { reason: String(e) })))
  }, [lang, ui.failed])

  const enter = async (name: string) => {
    const init = launch()
    if (!init) { setMsg(ui.inBot); return }
    setBusy(name)
    const d = await fetch(`/${lang}/tg/api/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, lang }) })
      .then((r) => r.json() as Promise<{ ok?: boolean; url?: string; reason?: string }>).catch((e): { ok?: boolean; url?: string; reason?: string } => ({ ok: false, reason: String(e) }))
    if (d.ok && d.url) { window.location.href = `${d.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setBusy(null)
    setMsg(fill(ui.failed, { reason: d.reason ?? "?" }))
  }

  if (!keys) return <TgNote>{msg ?? ui.loading}</TgNote>
  if (!keys.length) return <TgNote>{ui.empty}</TgNote>
  return (
    <>
      <TgGroup foot={msg ? <p className="px-4 text-[length:var(--fs-small)] text-destructive" data-block="tg-keys-msg">{msg}</p> : null}>
        {keys.map((k, i) => (
          // 927 (Roma, Telegram 4511 — on a phone the name, the button and the state ran over each other): the name breaks at its
          // underscores, the state is the line under it, only the button stays on the right
          <TgRowView
            divided={i > 0}
            hint={k.stripe ? ui.stripe : k.set ? (k.tail ? fill(ui.set, { t: k.tail }) : ui.setShort) : k.core ? ui.core : ui.none}
            key={k.name}
            marks={k.stripe ? null : (
              <Button data-block="tg-keys-enter" disabled={busy !== null} onClick={() => void enter(k.name)} size="sm" type="button" variant={k.set || k.core ? "outline" : "default"}>
                {busy === k.name ? ui.opening : k.set ? ui.change : ui.enter}
              </Button>
            )}
            media={<KeyRound aria-hidden className="size-[18px]" />}
            title={k.name.replaceAll("_", "_\u200b")}
          >
            {ui.known[k.name] ?? k.help ? <span className="text-[length:var(--fs-small)] text-muted-foreground text-pretty" data-block="tg-keys-help">{ui.known[k.name] ?? k.help}</span> : null}
            {k.where && !k.stripe ? <a className="text-[length:var(--fs-small)] text-primary underline" data-block="tg-keys-where" href={k.where} rel="noreferrer" target="_blank">{ui.where}</a> : null}
          </TgRowView>
        ))}
      </TgGroup>
      <TgNote>{ui.note}</TgNote>
    </>
  )
}
