// A file of the tool thread-timeline: the tones of its cards (1.3.0; the card Roma approved, Telegram 4004, 4056 — a dot of the status
// colour, a status chip at the bottom, the next contact tinted and ringed). The tool names ROLES, never colours: a place maps them to its
// own tokens (`--timeline-done|active|planned|late`; the custom template's Mini App — to its tiles), and without that the theme's own
// answer: done — the text colour, in progress and the next contact — the accent, planned — the muted text, late — the alarm colour.
// A card sets `--tone` once; its dot, chip, ring and tint read it.

import type { StepStatus } from "../types/thread-timeline"

export type TimelineTone = StepStatus | "late"

/** The one class a card carries: its `--tone`. Literal strings — the stylesheet is built from what the source names. */
export const TONE: Record<TimelineTone, string> = {
  done: "[--tone:var(--timeline-done,var(--foreground))]",
  active: "[--tone:var(--timeline-active,var(--primary))]",
  planned: "[--tone:var(--timeline-planned,var(--muted-foreground))]",
  late: "[--tone:var(--timeline-late,var(--destructive))]",
}

/** The dot before a label. */
export const DOT = "size-2.5 shrink-0 rounded-full bg-(--tone)"

/** Text in the tone, deepened toward the text colour so it reads on its own tint in both themes. */
export const TONE_TEXT = "text-[color-mix(in_oklab,var(--tone)_72%,var(--foreground))]"

/** The same text on a button's hover, where the outline variant would switch to the plain text colour. */
export const TONE_TEXT_HOVER = "hover:text-[color-mix(in_oklab,var(--tone)_72%,var(--foreground))]"

/** The status chip at a card's bottom: the tone's tint with the deepened tone. */
export const CHIP = `border-transparent bg-(--tone)/15 ${TONE_TEXT}`
