"use client"
// @local — the first screen's lead typed by an agent, one route's motion over the static page (core step 915-8; Roma, Telegram 4112:
// «сначала мигает курсор … пауза 3 секунды и повторения цикла новой фразой … если они не помещаются, то сообщения продолжаются после
// сброса»; 4123: «шрифт похожий на код … пишет не человек а именно компьютер или агент … текст изначально появился бледно серый почти не
// читаемый … набор текста просто позволяет эти буквам проявиться на том же самом месте где они уже были»; 4124: «горизонтальную палочку
// нижней подчёркивания … больше на 20% чем шрифт текста»). Every page of a phrase lies in place from the start as a pale ghost — the
// browser lays it out once at the real width and font, so no line ever jumps — and the typing only develops each letter where it already
// stood; the caret, a blinking underscore 20 % larger than the letters, stands on the next letter and goes to the start of the next line
// with it. A phrase longer than the box (three lines on a wide screen, four on a phone) goes on as the next page after the box is cleared.
// The intro is typed with the pauses the page data names, held, then every phrase in turn — typed, held 5 s, taken back — and the cycle
// starts over. Runs wherever motion is allowed; the static lead stays for search engines, screen readers and reduced motion.
// 915-9 (Roma, Telegram 4271): a pause under the text — «Пауза» becomes «Продолжить» and back; a press on the text itself does the same;
// a space at a soft wrap lies at the start of the next row, so the caret never stands on it: it waits after the row's last letter.
// 915-10 (Roma, Telegram 4296: «слева и справа добавь значки перемотки вперёд и назад вдруг пользователи не успеют до конца прочитать и
// захотят откатиться назад»): «Назад» brings the phrase before the one on screen — or the one just leaving, while it is taken back —
// and «Вперёд» the next; the page clears at once, the phrase is typed again and held, and a pause is let go.
import { FastForward, Pause, Play, Rewind } from "lucide-react"
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import s from "./hello.module.css"

export type TypeChunk = [string, number]
type Page = { from: number; to: number }
const MOTION = "(prefers-reduced-motion: no-preference)"
/** An agent prints evenly — no human jitter. */
const TYPE_MS = 30
const ERASE_MS = 8
const HOLD_MS = 5000
const PAGE_HOLD_MS = 3400
/** The pale page shows, the caret blinking on its first letter, before the first letter develops. */
const GHOST_MS = 420
const START_MS = 1100

const isSpace = (c: string) => /\s/.test(c)

/** The pages of a text (its letters) that fit the box, by whole words, measured by the probe at the real width and font — the first
 *  page as full as it goes. */
function greedyPages(chars: string[], fits: (t: string) => boolean): Page[] {
  const pages: Page[] = []
  let from = chars.findIndex((c) => !isSpace(c))
  if (from < 0) return pages
  let end = from
  let i = from
  while (i < chars.length) {
    while (i < chars.length && isSpace(chars[i])) i++
    if (i >= chars.length) break
    const start = i
    while (i < chars.length && !isSpace(chars[i])) i++
    if (end > from && !fits(chars.slice(from, i).join(""))) { pages.push({ from, to: end }); from = start }
    end = i
  }
  if (end > from) pages.push({ from, to: end })
  return pages
}

/** Two pages are evened out — never a lone word left for the second — and break where the words do: after a part of the intro (its
 *  pause) first, after a comma, a colon or a dash next. Three or more stay as they go. `strong` — the ends of the intro's parts. */
function pagesOf(chars: string[], fits: (t: string) => boolean, strong: Set<number>): Page[] {
  const greedy = greedyPages(chars, fits)
  if (greedy.length !== 2) return greedy
  const from = greedy[0].from
  const to = greedy[1].to
  let best: { cost: number; pages: Page[] } | null = null
  for (let b = from + 1; b < to; b++) {
    if (isSpace(chars[b]) || !isSpace(chars[b - 1])) continue
    let end = b
    while (end > from && isSpace(chars[end - 1])) end--
    const one = { from, to: end }
    const two = { from: b, to }
    const bonus = strong.has(end) ? 30 : /[,.:;!?—–]/.test(chars[end - 1]) ? 15 : 0
    const cost = Math.abs((end - from) - (to - b)) - bonus
    if (best && cost >= best.cost) continue
    if (fits(chars.slice(one.from, one.to).join("")) && fits(chars.slice(two.from, two.to).join(""))) best = { cost, pages: [one, two] }
  }
  return best?.pages ?? greedy
}

type Labels = { pause: string; play: string; back: string; forward: string }

export function HelloTypewriter({ intro, phrases, labels }: { intro: TypeChunk[]; phrases: string[]; labels: Labels }) {
  const [page, setPage] = useState<{ n: number; chars: string[] }>({ n: 0, chars: [] })
  const [shown, setShown] = useState(0)
  const [typing, setTyping] = useState(false)
  const [caret, setCaret] = useState<{ x: number; y: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const held = useRef(false)
  const toggle = () => { held.current = !held.current; setPaused(held.current) }
  /** Phrases to move by, asked by «Назад» / «Вперёд»; the cycle reads it at its next slice. */
  const skip = useRef<number | null>(null)
  const jump = (by: number) => { skip.current = (skip.current ?? 0) + by; held.current = false; setPaused(false) }

  // the caret stands on the next letter's own place, or right after the last one when the page is typed; an empty box keeps it where it was
  useLayoutEffect(() => {
    const place = () => {
      const b = box.current?.getBoundingClientRect()
      const letters = text.current?.children
      if (!b || !letters) return
      const ahead = letters[shown]
      const next = ahead && !isSpace(ahead.textContent ?? "") ? ahead.getClientRects()[0] : undefined
      const last = shown > 0 ? letters[shown - 1]?.getClientRects()[0] : undefined
      const r = next ?? last
      if (r) setCaret({ x: (next ? r.left : r.right) - b.left, y: r.bottom - b.top })
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [page, shown])

  useEffect(() => {
    if (!window.matchMedia(MOTION).matches) return
    let alive = true
    let at = 0
    let count = 0
    const tick = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))
    // every wait goes in slices and stands still while the person holds the text
    const sleep = async (ms: number) => {
      let left = ms
      while (alive && left > 0 && skip.current === null) {
        if (held.current) { await tick(100); continue }
        const slice = Math.min(left, 100)
        await tick(slice)
        left -= slice
      }
    }
    const show = (k: number) => { at = k; if (alive) setShown(k) }
    const lay = (chars: string[]) => { if (alive) setPage({ n: ++count, chars }) }
    const fits = (t: string) => {
      const p = probe.current
      if (!p) return true
      p.textContent = t
      return p.scrollHeight <= p.clientHeight + 1
    }
    // the letters go back into the ghost, quickly, then the pale page leaves
    const takeBack = async () => {
      setTyping(true)
      while (alive && at > 0 && skip.current === null) { show(Math.max(0, at - 2)); await sleep(ERASE_MS) }
      setTyping(false)
      lay([])
    }
    const type = async (chars: string[], pauses: Map<number, number>, first: boolean) => {
      for (const [i, p] of pagesOf(chars, fits, new Set(pauses.keys())).entries()) {
        if (!alive || skip.current !== null) return
        if (i > 0) { await sleep(PAGE_HOLD_MS); await takeBack(); await sleep(300); if (skip.current !== null) return }
        show(0)
        lay(chars.slice(p.from, p.to))
        await sleep(first && i === 0 ? START_MS : GHOST_MS)
        setTyping(true)
        for (let k = 1; k <= p.to - p.from; k++) {
          if (!alive || skip.current !== null) return
          show(k)
          const pause = pauses.get(p.from + k)
          if (pause) { setTyping(false); await sleep(pause); setTyping(true) } else await sleep(TYPE_MS)
        }
        setTyping(false)
      }
    }
    void (async () => {
      const chars = [...intro.map(([piece]) => piece).join("")]
      const pauses = new Map<number, number>()
      let end = 0
      for (const [piece, pause] of intro) { end += [...piece].length; pauses.set(end, pause) }
      // 0 — the intro, k — the phrase k; the cycle goes round them, «Назад» / «Вперёд» move it
      const count = phrases.length + 1
      const wrap = (k: number) => ((k % count) + count) % count
      let item = 0
      let first = true
      while (alive) {
        if (item === 0) await type(chars, pauses, first)
        else await type([...phrases[item - 1]], new Map(), false)
        first = false
        await sleep(HOLD_MS)
        let by = skip.current
        // while the phrase is taken back, «Назад» means the phrase leaving, not the one before it
        if (by === null) { await takeBack(); await sleep(450); by = skip.current; if (by !== null && by < 0) by += 1 }
        skip.current = null
        if (by !== null) { setTyping(false); show(0); lay([]); await tick(120) }
        item = wrap(item + (by ?? 1))
      }
    })()
    return () => { alive = false }
  }, [intro, phrases])

  const where = caret ? ({ "--x": `${caret.x}px`, "--y": `${caret.y}px` } as CSSProperties) : undefined
  return (
    <div className={s.typeStage} data-block="hla21">
      <div aria-hidden className={s.typeBox} data-block="hla15" ref={box} onClick={toggle}>
        <div className={s.typeProbe} data-block="hla16" ref={probe} />
        <div className={s.typeText} data-block="hla17" key={page.n} ref={text}>
          {page.chars.map((c, i) => <span className={i < shown ? s.letterOn : s.letter} data-block="hla20" key={i}>{c}</span>)}
        </div>
        {where ? <span className={s.cursor} data-block="hla18" data-typing={typing && !paused ? "yes" : "no"} style={where} /> : null}
      </div>
      <div className={s.typeControls} data-block="hla22">
        <Button type="button" variant="ghost" size="icon" aria-label={labels.back} onClick={() => jump(-1)}>
          <Rewind aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={paused ? labels.play : labels.pause} aria-pressed={paused} onClick={toggle}>
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
        </Button>
        <Button type="button" variant="ghost" size="icon" aria-label={labels.forward} onClick={() => jump(1)}>
          <FastForward aria-hidden />
        </Button>
      </div>
    </div>
  )
}
