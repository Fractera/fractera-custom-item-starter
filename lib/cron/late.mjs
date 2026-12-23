// THE MINUTES A RESTART COVERED (core step 1003; ✗ 2026-12-23: a build of the core stopped every element from 09:58 to 10:05, and four entries of
// 10:00 never ran — one of them the person's own reminder). The owner's law of 2026-10-12 stays whole: «Если компьютер выключен, запуск
// пропускается и потом не выполняется». So the clock leaves a beat every minute (the time of an empty file, nothing written in it), and when it
// starts it looks at two things: the beat, and when the computer itself was switched on. Switched on AFTER the beat — the computer was off, what
// fell into that is skipped, as before. Switched on before it — only this server stood still (a build of the core, a deploy, a fall): its minutes
// are gone through now, an hour back at most, and a reminder says the hour it was meant for.

export const MINUTE = 60_000
/** Minutes a running timer may sleep through under load. */
export const CATCH_UP = 5
/** Minutes a stop of this server may have covered: a build of the core takes ten to twenty, a node's update up to forty. */
export const CATCH_UP_STOP = 60

const floor = (t) => t - (t % MINUTE)

/**
 * The first minute a clock that has just started goes through.
 * @param {{ now: number, beat: number | null, boot: number }} t milliseconds: now, the last beat of the clock before (null — it never beat), the
 *   moment the computer was switched on
 */
export function firstMinute({ now, beat, boot }) {
  if (typeof beat !== 'number' || !Number.isFinite(beat) || beat >= now || boot > beat) return floor(now)
  // the beat's own minute too: the server may have been stopped between its beat and its entries; what did run stands in the run log
  return Math.max(floor(beat), floor(now) - (CATCH_UP_STOP - 1) * MINUTE)
}

/** An entry that runs two minutes or more after its time carries the hour it was meant for (`dueFrom` — another one than its own: the minute to set off,
 *  lib/day/leave.mjs); on time — the entry itself. */
export function markLate(s, minute, now) {
  return now - minute >= 2 * MINUTE ? { ...s, lateFrom: s.dueFrom ?? s.time } : s
}

const WORDS = {
  ru: (t) => `Опоздало из-за перезапуска, было на ${t}.`,
  en: (t) => `Late after a restart, it was for ${t}.`,
}
/** The words of a late reminder, the reason on a line of its own above them; on time — the words as they are. */
export function lateWords(s, words, lang) {
  return s.lateFrom && words ? `${(WORDS[lang] ?? WORDS.en)(s.lateFrom)}\n${words}` : words
}
