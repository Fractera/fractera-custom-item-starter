"use client"
// @local — the list island of «Ключи» (core step 927): asks the keys door after hydration; a row gets a one-time address of the core's
// secure form and goes there with this launch's signed data, as a key card of «Ждёт подтверждения» does (core step 893-9). The form
// comes back here after «Сохранить» or «Назад» (core 928, 929); a page a WebView restores from its cache reads its state again.

import { useCallback, useEffect, useState } from "react"
import { TgGroup, TgNote, TgRow } from "@/components/tg/tg-list.client"
import { fill } from "../../../_libs/words"
import type { KeysUi } from "./ui.i18n"

/** The state is this element's own key file (core 929): «not set» while its `.env.local` has none, whatever the core holds. */
type Key = { name: string; help: string; where: string | null; set: boolean; tail: string | null; stripe: boolean }

const launch = () => { try { return sessionStorage.getItem("tg-init") ?? "" } catch { return "" } }

export function TgKeys({ lang, ui }: { lang: string; ui: KeysUi }) {
  const [keys, setKeys] = useState<Key[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const load = useCallback(() => {
    fetch(`/${lang}/tg/api/keys`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; keys?: Key[]; reason?: string }) => (d.ok ? setKeys(d.keys ?? []) : setMsg(fill(ui.failed, { reason: d.reason ?? "?" }))))
      .catch((e) => setMsg(fill(ui.failed, { reason: String(e) })))
  }, [lang, ui.failed])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(null); load() } }
    window.addEventListener("pageshow", back)
    return () => window.removeEventListener("pageshow", back)
  }, [load])

  const enter = async (name: string) => {
    const init = launch()
    if (!init) { setMsg(ui.inBot); return }
    setBusy(name); setMsg(null)
    const d = await fetch(`/${lang}/tg/api/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, lang }) })
      .then((r) => r.json() as Promise<{ ok?: boolean; url?: string; reason?: string }>).catch((e): { ok?: boolean; url?: string; reason?: string } => ({ ok: false, reason: String(e) }))
    if (d.ok && d.url) { window.location.href = `${d.url}#tgWebAppData=${encodeURIComponent(init)}`; return }
    setBusy(null)
    setMsg(fill(ui.openFailed, { reason: d.reason ?? "?" }))
  }

  if (!keys) return <TgNote>{msg ?? ui.loading}</TgNote>
  if (!keys.length) return <TgNote>{ui.empty}</TgNote>
  // 927 (Roma, Telegram 4537: «вместо компактной аккуратной красивой карточки … кнопку ввести … Зачем нужна кнопка ввести если вместо этого
  // ты можешь сделать стрелочку вправо. Зачем нужно это дополнительное описание»): one row per key like every list of this Mini App — the
  // name, its short state on the right, the chevron; the whole row opens the core's secure form. A Stripe key has its own screen — no row act.
  return (
    <TgGroup foot={msg ? <p className="px-4 text-[length:var(--fs-small)] text-destructive" data-block="tg-keys-msg">{msg}</p> : null}>
      {keys.map((k, i) => (
        <div data-block="tg-keys-row" key={k.name} onClickCapture={(e) => { e.preventDefault(); if (k.stripe || busy) return; void enter(k.name) }}>
          <TgRow
            aside={busy === k.name ? ui.opening : k.stripe ? ui.stripe : k.set ? (k.tail ? `…${k.tail}` : ui.setShort) : ui.none}
            divided={i > 0}
            external
            href={k.stripe ? null : "#"}
            icon="key-round"
            title={k.name}
          />
        </div>
      ))}
    </TgGroup>
  )
}
