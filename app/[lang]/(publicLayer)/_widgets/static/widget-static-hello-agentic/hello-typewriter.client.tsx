"use client"
// @local — the first screen's lead typed on a wide screen, one route's motion over the static page (core step 915-8; Roma, Telegram 4112:
// «сначала мигает курсор затем быстро печатается первая часть предложения … задержка 1 секунда … пауза 3 секунды и повторения цикла
// новой фразой … не более двух строк если они не помещаются, то сообщения продолжаются после сброса»). The intro is typed in its parts
// with the pauses the page data names, held, then every phrase of the list in turn — typed, held 3 s, erased — and the cycle starts over.
// Two lines at most, measured by the browser at the real width and font: a word that would make a third line waits, the box is cleared and
// the phrase goes on. Runs only where the CSS shows it (a wide screen, motion allowed); the static lead stays for everyone else.
import { useEffect, useRef, useState } from "react"
import s from "./hello.module.css"

export type TypeChunk = [string, number]
const WIDE = "(min-width: 768px) and (prefers-reduced-motion: no-preference)"
const TYPE_MS = 34
const JITTER_MS = 22
const ERASE_MS = 8
const HOLD_MS = 3000
const START_MS = 1100

export function HelloTypewriter({ intro, phrases }: { intro: TypeChunk[]; phrases: string[] }) {
  const [text, setText] = useState("")
  const [typing, setTyping] = useState(false)
  const probe = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!window.matchMedia(WIDE).matches) return
    let alive = true
    let shown = ""
    const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
    const put = (t: string) => { shown = t; if (alive) setText(t) }
    const fits = (t: string) => {
      const p = probe.current
      if (!p) return true
      p.textContent = `${t} |`
      return p.scrollHeight <= p.clientHeight + 1
    }
    const erase = async () => {
      setTyping(true)
      while (alive && shown) { put(shown.slice(0, -2)); await sleep(ERASE_MS) }
      setTyping(false)
    }
    const type = async (piece: string) => {
      for (const word of piece.split(/(?<=\s)/)) {
        if (!alive) return
        if (shown && !fits(shown + word)) { await sleep(1200); await erase(); await sleep(300) }
        const add = shown ? word : word.trimStart()
        setTyping(true)
        for (const ch of add) { if (!alive) return; put(shown + ch); await sleep(TYPE_MS + Math.random() * JITTER_MS) }
        setTyping(false)
      }
    }
    void (async () => {
      await sleep(START_MS)
      while (alive) {
        for (const [piece, pause] of intro) { await type(piece); await sleep(pause) }
        await sleep(HOLD_MS)
        for (const phrase of phrases) {
          if (!alive) return
          await erase(); await sleep(450); await type(phrase); await sleep(HOLD_MS)
        }
        await erase(); await sleep(450)
      }
    })()
    return () => { alive = false }
  }, [intro, phrases])
  return (
    <div aria-hidden className={s.typeBox} data-block="hla15">
      <div className={s.typeProbe} data-block="hla16" ref={probe} />
      <div className={s.typeText} data-block="hla17">{text}<span className={s.cursor} data-block="hla18" data-typing={typing ? "yes" : "no"} /></div>
    </div>
  )
}
