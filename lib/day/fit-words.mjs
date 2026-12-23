// WHAT THE PERSON HEARS OF IT (core step 1009; pure). The engine answers with minutes, the words are made here, by code, in the person's language and
// on their wall: when to set off — one line under the answer; what does not fit — the reason in one sentence and the nearest hour that does. A model
// never retells it: a light one loses the minutes. `en` is the base, `ru` the translation; another language gets English.
import { lastsWords } from '../day-words.mjs'

const SIGN = { car: '🚗', foot: '🚶', bicycle: '🚲' }
const WORDS = {
  en: {
    go: 'Leave at {l}: {d} on the way from {p}.', walk: 'Leave at {l}: {d} on the way from {p}.', home: 'home', about: 'about {d}', of: '«{m}»',
    late: 'You will not make «{t}» at {h}: {d} on the way from {p}, {s} short.', thin: '«{t}» at {h} is just in time: {d} on the way from {p} and nothing to spare.',
    after: 'After «{t}» you will not make «{o}» at {oh}: {d} on the way, {s} short.', places: 'At {h} you are to be elsewhere: «{o}», {oh}–{oe}.',
    wheel: 'At {h} you are at the wheel, and a talk by phone takes the attention the road needs.', way: 'At {h} you are on the way: «{t}» does not go with the road.', channels: '«{t}» and «{o}» do not go together: both ask for the same attention.',
    free: 'You make it at {f}.', freeOr: 'You make it at {f} or {g}.', none: 'There is no hour left for it this day.', to: '🕐 Move to {f}', other: 'Another time', 
    moved: '✅ «{t}» now stands at {f}.', kept: '👌 «{t}» stays at {h}.', gone: '⏳ «{t}»: its hour is another one already.', story: 'Moved: {h} → {f}',
  },
  ru: {
    go: 'Выезжай в {l}: {d} в пути {p}.', walk: 'Выходи в {l}: {d} в пути {p}.', home: 'из дома', about: 'примерно {d}', of: 'от «{m}»',
    late: '«{t}» в {h}: не успеваешь. {d} в пути {p}, не хватает {s}.', thin: '«{t}» в {h}: впритык. {d} в пути {p}, запаса нет.',
    after: 'После «{t}» не успеваешь на «{o}» в {oh}: {d} в пути, не хватает {s}.', places: 'В {h} ты должен быть в другом месте: «{o}», {oh}–{oe}.',
    wheel: 'В {h} ты за рулём, а разговор забирает внимание у дороги.', way: 'В {h} ты в дороге: «{t}» с ней не совместить.', channels: '«{t}» и «{o}» вместе не выйдут: обоим нужно одно и то же внимание.',
    free: 'Успеваешь в {f}.', freeOr: 'Успеваешь в {f} или в {g}.', none: 'Свободного часа на это в тот день не осталось.', to: '🕐 На {f}', other: 'Другое время', 
    moved: '✅ «{t}» теперь в {f}.', kept: '👌 «{t}» остаётся в {h}.', gone: '⏳ «{t}»: время уже другое.', story: 'Перенесено: {h} → {f}',
  },
}
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))
const short = (s) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 59).trimEnd()}…` : t }

/** «12:20» — a moment on the wall of `zone`. @param {number} at unix seconds @param {string} zone */
export const hourIn = (at, zone) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(at * 1000))

/**
 * @param {{ lang?: string, zone: string, title: string, at: number, fit: import('./fit.mjs').Fit }} q
 * @returns {{ line: string | null, alarm: boolean, buttons: { label: string, to: number | null }[] }}
 *   `line` — null: nothing to say; `alarm` — it does not fit: a message of its own with its buttons — `to` a start that fits, null — the window with all
 */
export function fitWords({ lang = 'en', zone, title, at, fit }) {
  const w = WORDS[lang] ?? WORDS.en
  const t = short(title), h = hourIn(at, zone)
  const from = fit.other ? fill(w.of, { m: short(fit.other.title) }) : w.home
  const way = fit.minutes === null ? '' : lastsWords(fit.minutes, lang)
  const d = fit.rough ? fill(w.about, { d: way }) : way
  if (fit.fits) {
    if (fit.leave === null || fit.minutes === null) return { line: null, alarm: false, buttons: [] }
    return { line: `${SIGN[fit.by] ?? SIGN.car} ${fill(fit.by === 'foot' ? w.walk : w.go, { l: hourIn(fit.leave, zone), d, p: from })}`, alarm: false, buttons: [] }
  }
  const o = fit.other ? { o: short(fit.other.title), oh: hourIn(fit.other.from, zone), oe: hourIn(fit.other.to, zone) } : {}
  const why = fit.why === 'channels' && !fit.other ? 'way' : fit.why ?? 'late'
  const [first, second] = fit.free
  const free = first === undefined ? w.none : fill(second === undefined ? w.free : w.freeOr, { f: hourIn(first, zone), g: second === undefined ? '' : hourIn(second, zone) })
  return {
    line: `⚠️ ${fill(w[why], { t, h, d, p: from, s: lastsWords(fit.short, lang), ...o })} ${free}`, alarm: true,
    buttons: first === undefined ? [{ label: w.other, to: null }] : [{ label: fill(w.to, { f: hourIn(first, zone) }), to: first }, { label: w.other, to: null }],
  }
}

/** The words a question about an hour ends with: `moved` — to `to`; `kept` — where it stood; `gone` — it was decided another way.
 *  @param {{ lang?: string, zone: string, title: string, at: number, to?: number | null, how: 'moved' | 'kept' | 'gone' }} q */
export function fitDone({ lang = 'en', zone, title, at, to = null, how }) {
  return fill((WORDS[lang] ?? WORDS.en)[how], { t: short(title), h: hourIn(at, zone), f: hourIn(to ?? at, zone) })
}
/** What the matter's own story keeps of the press. @param {{ lang?: string, zone: string, at: number, to: number }} q */
export const fitStory = ({ lang = 'en', zone, at, to }) => fill((WORDS[lang] ?? WORDS.en).story, { h: hourIn(at, zone), f: hourIn(to, zone) })
