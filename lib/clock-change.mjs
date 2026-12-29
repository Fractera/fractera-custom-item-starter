// WHAT A CHANGE OF THE CLOCK MEANS FOR WHAT IS PLANNED (core step 1036-5; Roma, 2026-12-29, Telegram 5900, 5909; the screens 7 and 12 agreed in 5939). Everything that repeats goes by the wall of wherever they are; a dated
// hour keeps the place it was said in. One counting for the card in «Настройки», before the press and after it, and for the words in the chat. Pure: the calendar comes as `readSchedule` gives it, by either wall.
import { clash, kept, momentOf, wallAt } from './cron/moment.cjs'
import { dayIn } from './cron/mark.mjs'
import { isOff } from './cron/occurs.mjs'
import { byOf, nameOf } from './zones.mjs'

/** @typedef {{ start: string, time: string }} Hour */
/** `repeats` — how many repeat (what repeats at a place stays by its place and is not counted); `left` — the dated ones still ahead that keep the former clock, by their minute: what was said and what their wall will show then.
 *  Two names of one clock (Madrid, Paris) leave nothing behind.
 *  @param {{ schedules: Record<string, any>[], repeatsPaused?: boolean }} plan @param {{ was: string, tz: string, now?: number }} zones
 *  @returns {{ repeats: number, left: { name: string, said: Hour, shown: Hour }[] }} */
export function changeOf(plan, { was, tz, now = Date.now() }) {
  const on = plan.schedules.filter((s) => !isOff(plan, s)).map((s) => ({ ...kept(s), name: String(s.name ?? '') })), former = nameOf(was)
  const left = !clash(was, tz, now) ? [] : on.filter((s) => s.repeat === 'once' && s.tz && !s.of && !s.timeless && nameOf(s.tz) === former)
    .map((s) => ({ name: s.name, at: momentOf(s, was) })).filter((x) => x.at > now).sort((a, b) => a.at - b.at)
  return { repeats: on.filter((s) => s.repeat !== 'once' && !(s.of && s.tz)).length, left: left.map(({ name, at }) => ({ name, said: wallAt(at, was), shown: wallAt(at, tz) })) }
}

const WORDS = {
  ru: {
    repeats: (by) => ` Всё, что повторяется, пойдёт по ${by}.`,
    left: (n, by) => { const f = new Intl.PluralRules('ru').select(n); return f === 'one' ? ` С датой осталась по ${by} ${n} запись и прозвенит вовремя: ` : ` С датой остались по ${by} ${n} ${f === 'few' ? 'записи' : 'записей'} и прозвенят вовремя: ` },
    one: (x, by, i) => `«${x.name}» ${x.day} в ${x.time} по ${by}, у вас ${i ? '' : 'это '}${x.there}`, more: (n) => ` и ещё ${n}`,
  },
  en: {
    repeats: (by) => ` Whatever repeats goes by ${by} now.`,
    left: (n, by) => ` With a date, ${n} ${n === 1 ? 'entry stays' : 'entries stay'} by ${by} and will ring on time: `,
    one: (x, by) => `«${x.name}» on ${x.day} at ${x.time} by ${by}, ${x.there} where you are`, more: (n) => ` and ${n} more`,
  },
}
const NAMED = 3
const clip = (t) => (t.length > 60 ? `${t.slice(0, 59).trimEnd()}…` : t)
/** The same in the words of a chat, after «Часы идут по Лондону, сейчас 09:13.»: three of them by name at most. @param {ReturnType<typeof changeOf>} change @param {{ lang: string, was: string, tz: string }} q */
export function changeWords({ left }, { lang, was, tz }) {
  const w = WORDS[lang] ?? WORDS.en, by = byOf(was, lang)
  const named = left.slice(0, NAMED).map((x, i) => w.one({ name: clip(x.name), day: dayIn(x.said.start, lang), time: x.said.time, there: x.shown.start === x.said.start ? x.shown.time : `${dayIn(x.shown.start, lang)}, ${x.shown.time}` }, by, i))
  return `${w.repeats(byOf(tz, lang))}${left.length ? `${w.left(left.length, by)}${named.join('; ')}${left.length > NAMED ? w.more(left.length - NAMED) : ''}.` : ''}`
}
