"use client"
// @local — what one stop (or one road) of the day opens to: the matter's own two acts, and under them the matters that run at the same minutes,
// on a track that leaves the thread and comes back to it — each with why it goes together in plain words and its own way into its chat (the
// owner of the node, 2026-12-23, Telegram 3916: «в это время выполняется три дела, первая показано, второе и третье будет видно если раскрыть
// аккордеон вниз … возле каждого дела поставить кнопку в чат»). Bound to «Карта дня».

import { Check, MessageCircle } from "lucide-react"
import Link from "next/link"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A matter of the same minutes: why it goes together with the one it stands beside, and the address of its own chat. */
export type DayBeside = { id: string; title: string; why: string; chat: string }
/** `label` — the words over them; `note` — what was NOT put here and why. */
export type DayOpen = { label: string; beside: DayBeside[]; note?: string | null }
export type DayWords = { done: string; chat: string }

const QUIET = "text-foreground/65"
const TRACK = "text-(--tg-tile-blue)/55"

/** Leaves the thread (28 px to the left of the words) and becomes the track beside it; upside down — comes back. */
const Turn = ({ back }: { back?: boolean }) => (
  <svg aria-hidden className={cn("absolute left-[-1.625rem] h-6 w-8", TRACK, back ? "bottom-0 -scale-y-100" : "top-0")} fill="none" viewBox="0 0 32 24">
    <path d="M0 0C0 15 31 7 31 24" stroke="currentColor" strokeWidth="2" />
  </svg>
)

export function ToChat({ href, word, main }: { href: string; word: string; main?: boolean }) {
  return (
    <Link className={cn(buttonVariants({ variant: main ? "default" : "secondary" }), "rounded-full text-[length:var(--fs-small)]", main ? "h-10 flex-1 px-4" : "h-9 px-2.5")} href={href}>
      {main ? <MessageCircle aria-hidden /> : null}{word}
    </Link>
  )
}

/** The matter's own two acts. */
export function OwnActs({ chat, words }: { chat: string; words: DayWords }) {
  return (
    <div className="flex gap-2 pt-1.5 pb-4" data-block="tg-day-acts">
      <Button className="h-10 flex-1 rounded-full px-4 text-[length:var(--fs-small)]" type="button" variant="secondary"><Check aria-hidden />{words.done}</Button>
      <ToChat href={chat} main word={words.chat} />
    </div>
  )
}

export function BesideTrack({ open, words }: { open: DayOpen; words: DayWords }) {
  return (
    <div className="relative pb-6" data-block="tg-day-beside">
      <Turn />
      <p data-block="zv271" className={cn("pl-5 text-[length:var(--fs-small)] leading-6", QUIET)}>{open.label}</p>
      <ul className="relative flex flex-col before:absolute before:inset-y-0 before:left-1 before:w-0.5 before:bg-(--tg-tile-blue)/55" data-block="tg-day-track">
        {open.beside.map((m) => (
          <li className="relative flex items-center gap-2 py-2 pl-5" data-block="tg-day-beside-row" key={m.id}>
            <span aria-hidden className="absolute top-3.5 left-[-1px] size-3 rounded-full bg-(--tg-tile-blue) ring-4 ring-(color:--tg-card)" data-block="tg-day-beside-dot" />
            <span className="flex min-w-0 flex-1 flex-col" data-block="tg-day-beside-words">
              <span className="text-[length:var(--fs-small)] font-medium leading-snug">{m.title}</span>
              <span className={cn("text-[length:var(--fs-small)] leading-snug text-pretty", QUIET)}>{m.why}</span>
            </span>
            <ToChat href={m.chat} word={words.chat} />
          </li>
        ))}
      </ul>
      {open.note ? (
        <p className={cn("relative py-1 pl-5 text-[length:var(--fs-small)] leading-snug text-pretty before:absolute before:inset-y-0 before:left-1 before:w-0.5 before:bg-(--tg-tile-blue)/55", QUIET)} data-block="tg-day-beside-note">{open.note}</p>
      ) : null}
      <Turn back />
    </div>
  )
}
