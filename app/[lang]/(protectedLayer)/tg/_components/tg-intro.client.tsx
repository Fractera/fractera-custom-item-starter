"use client"
// @local — «Как начать» on the home screen of this element's Mini App (node step 840-4; the owner, Telegram 954: «первый вводный текст
// который пользователь должен закрывать … кнопку прочитано»): shown until «Прочитано», remembered in this browser (localStorage); the
// drawer's item «Как начать» opens the same text as its own screen, so it is never lost. ✗ 25 Dec 2026: drawn only after the scripts had woken, it pushed
// the whole home down; now it stands in the first frame, and `INTRO_READ` hides it before that frame is painted for whoever has read it (1013-4).

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import type { TgIntroUi } from "./tg-intro.i18n"

// 987-0: a new text (Roma 2589) is shown once more to everyone who closed the old one
const KEY = "tg-intro-read-2"

/** The inline script right before the card: runs before the first paint. */
export const INTRO_READ = `try{if(localStorage.getItem("${KEY}")==="1")document.documentElement.dataset.tgIntro="read"}catch(e){}`

/** The text itself — the home card and the screen «Как начать» share it. */
export function TgIntroText({ ui }: { ui: TgIntroUi }) {
  return (
    <div className="flex flex-col gap-2 text-[length:var(--fs-body)] leading-normal" data-block="tg-intro-text">
      <p data-block="tgi01">{ui.start}</p>
      <p data-block="tgi02" className="text-muted-foreground">{ui.build}</p>
      <p data-block="tgi03" className="font-medium">{ui.wish}</p>
    </div>
  )
}

export function TgIntro({ ui }: { ui: TgIntroUi }) {
  const [show, setShow] = useState(true)
  useEffect(() => {
    try { if (localStorage.getItem(KEY) === "1") setShow(false) } catch { /* private mode: it stays */ }
  }, [])
  if (!show) return null
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-[var(--tg-card)] px-4 py-4 [:root[data-tg-intro=read]_&]:hidden" data-block="tg-intro">
      <script dangerouslySetInnerHTML={{ __html: INTRO_READ }} />
      <TgIntroText ui={ui} />
      <Button className="self-start" data-block="tg-intro-read" onClick={() => { try { localStorage.setItem(KEY, "1") } catch { /* private mode */ } setShow(false) }} type="button">{ui.read}</Button>
    </section>
  )
}
