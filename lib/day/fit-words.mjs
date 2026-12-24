// WHAT THE PERSON HEARS OF IT (core step 1009; pure). The engine answers with minutes, the words are made here, by code, in the person's language and
// on their wall: when to set off — one line under the answer; what does not fit — the reason in one sentence and the nearest hour that does. A model
// never retells it: a light one loses the minutes. `en` is the base, `ru` the translation; another language gets English.
import { lastsWords } from '../day-words.mjs'
import { settledOf } from './kinds.mjs'

const SIGN = { car: '🚗', foot: '🚶', bicycle: '🚲' }
const WORDS = {
  en: {
    go: 'Leave at {l}: {d} on the way from {p}.', walk: 'Leave at {l}: {d} on the way from {p}.', home: 'home', about: 'about {d}', of: '«{m}»',
    late: 'You will not make «{t}» at {h}: {d} on the way from {p}, and you have {g}.', thin: '«{t}» at {h} is just in time: {d} on the way from {p}, and you have {g}.',
    after: 'After «{t}» you will not make «{o}» at {oh}: {d} on the way, and you have {g}.', noGap: 'no time for the road', places: 'At {h} you are to be elsewhere: «{o}», {oh}–{oe}.',
    wayWheel: 'At {h} you are at the wheel, and a talk takes the attention the road needs.', way: 'At {h} you are on the way: «{t}» does not go with the road.',
    roadWheel: '«{o}» at {oh} falls on the road: you are at the wheel then, and a talk takes its attention.', road: '«{o}» at {oh} falls on the road and does not go with it.', channels: '«{t}» and «{o}» do not go together: both ask for the same attention.',
    free: 'You make it at {f}.', freeOr: 'You make it at {f} or {g}.', none: 'There is no hour left for it this day.',
    make: 'To make it, leave at {l}.', makeFoot: 'To make it, leave at {l}.', shift: 'If its hour can be moved, {f} works.', shiftOr: 'If its hour can be moved, {f} or {g} works.', took: '📍 «{w}» is taken on the map as {n}. Not that one? Write which.', to: '🕐 Move to {f}', other: 'Another time', off: '{s} I will leave at {l}', offFoot: '{s} I will leave at {l}', goAt: 'Leave at {l}.', walkAt: 'Leave at {l}.',
    moved: '✅ «{t}» now stands at {f}.', kept: '👌 «{t}» stays at {h}.', gone: '⏳ «{t}»: its hour is another one already.', story: 'Moved: {h} → {f}', when: '🕐 What time is «{t}»? Say the hour, and I will lay the rest of the day around it.',
  },
  ru: {
    go: 'Выезжай в {l}: {d} в пути {p}.', walk: 'Выходи в {l}: {d} в пути {p}.', home: 'из дома', about: 'примерно {d}', of: 'от «{m}»',
    late: '«{t}» в {h}: не успеваешь. {d} в пути {p}, а у тебя {g}.', thin: '«{t}» в {h}: впритык. {d} в пути {p}, а у тебя {g}.',
    after: 'После «{t}» не успеваешь на «{o}» в {oh}: {d} в пути, а у тебя {g}.', noGap: 'времени на дорогу нет', places: 'В {h} ты должен быть в другом месте: «{o}», {oh}–{oe}.',
    wayWheel: 'В {h} ты за рулём, а разговор забирает внимание у дороги.', way: 'В {h} ты в дороге: «{t}» с ней не совместить.',
    roadWheel: '«{o}» в {oh} попадает на дорогу: ты будешь за рулём, а разговор забирает внимание.', road: '«{o}» в {oh} попадает на дорогу и с ней не совместится.', channels: '«{t}» и «{o}» вместе не выйдут: обоим нужно одно и то же внимание.',
    free: 'Успеваешь в {f}.', freeOr: 'Успеваешь в {f} или в {g}.', none: 'Свободного часа на это в тот день не осталось.',
    make: 'Чтобы успеть, выезжай в {l}.', makeFoot: 'Чтобы успеть, выходи в {l}.', shift: 'Если время можно сдвинуть, подойдёт {f}.', shiftOr: 'Если время можно сдвинуть, подойдёт {f} или {g}.', took: '📍 «{w}» взял на карте: {n}. Не то место? Напиши, какое.', to: '🕐 На {f}', other: 'Другое время', off: '{s} Выеду в {l}', offFoot: '{s} Выйду в {l}', goAt: 'Выезжай в {l}.', walkAt: 'Выходи в {l}.',
    moved: '✅ «{t}» теперь в {f}.', kept: '👌 «{t}» остаётся в {h}.', gone: '⏳ «{t}»: время уже другое.', story: 'Перенесено: {h} → {f}', when: '🕐 Во сколько «{t}»? Назови час, и я уложу вокруг него остальное.',
  },
}
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''))
const short = (s) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > 60 ? `${t.slice(0, 59).trimEnd()}…` : t }

/** «12:20» — a moment on the wall of `zone`. @param {number} at unix seconds @param {string} zone */
export const hourIn = (at, zone) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(at * 1000))

/**
 * @param {{ lang?: string, zone: string, title: string, at: number, what?: string | null, fit: import('./fit.mjs').Fit }} q
 * @returns {{ line: string | null, alarm: boolean, buttons: { label: string, to: number | null, keep?: true }[], leave: number | null }}
 *   `line` — null: nothing to say; `alarm` — it does not fit: a message of its own with its buttons — `to` a start that fits, `keep` — it stays and they
 *   leave earlier, neither — the window with all; `leave` — that earlier minute
 */
export function fitWords({ lang = 'en', zone, title, at, what = null, fit }) {
  const w = WORDS[lang] ?? WORDS.en
  const t = short(title), h = hourIn(at, zone), onFoot = fit.by === 'foot', sign = SIGN[fit.by] ?? SIGN.car
  const from = fit.other ? fill(w.of, { m: short(fit.other.title) }) : w.home
  const way = fit.minutes === null ? '' : lastsWords(fit.minutes, lang)
  const d = fit.rough ? fill(w.about, { d: way }) : way
  if (fit.fits) {
    if (fit.leave === null || fit.minutes === null) return { line: null, alarm: false, buttons: [], leave: null }
    return { line: `${sign} ${fill(onFoot ? w.walk : w.go, { l: hourIn(fit.leave, zone), d, p: from })}`, alarm: false, buttons: [], leave: fit.leave }
  }
  const o = fit.other ? { o: short(fit.other.title), oh: hourIn(fit.other.from, zone), oe: hourIn(fit.other.to, zone) } : {}
  const why = fit.wheel ? `${fit.why}Wheel` : fit.why ?? 'late'
  const [first, second] = fit.free
  // an hour agreed with others — a plane, a doctor — is made by leaving earlier; another one is only a possibility
  const settled = settledOf(what)
  const hours = first === undefined ? (settled ? '' : w.none) : fill(w[`${settled ? 'shift' : 'free'}${second === undefined ? '' : 'Or'}`], { f: hourIn(first, zone), g: second === undefined ? '' : hourIn(second, zone) })
  const leave = settled && (fit.why === 'late' || fit.why === 'thin') && fit.leave !== null && !fit.behind ? fit.leave : null
  const make = leave === null ? '' : fill(onFoot ? w.makeFoot : w.make, { l: hourIn(leave, zone) })
  const free = [make, hours].filter(Boolean).join(' ')
  return {
    line: `⚠️ ${fill(w[why], { t, h, d, p: from, g: fit.gap ? lastsWords(fit.gap, lang) : w.noGap, ...o })} ${free}`.trimEnd(), alarm: true,
    buttons: [
      ...(leave !== null ? [{ label: fill(onFoot ? w.offFoot : w.off, { s: sign, l: hourIn(leave, zone) }), to: null, keep: /** @type {true} */ (true) }]
        : first !== undefined && !settled ? [{ label: fill(w.to, { f: hourIn(first, zone) }), to: first }] : []),
      { label: w.other, to: null },
    ],
    leave,
  }
}

/** Which place the words were taken for, when the map had it and the person's own places did not. @param {{ lang?: string, word: string, name: string, address?: string | null }} q */
export const tookWords = ({ lang = 'en', word, name, address = null }) => fill((WORDS[lang] ?? WORDS.en).took, { w: short(word), n: [name, address].filter(Boolean).join(', ') })

/** Its day is known, its hour is somebody else's: the person is asked for it. @param {{ lang?: string, title: string }} q */
export const whenWords = ({ lang = 'en', title }) => fill((WORDS[lang] ?? WORDS.en).when, { t: short(title) })

/** The words a question about an hour ends with: `moved` — to `to`; `kept` — where it stood, `leave` — and they set off earlier; `gone` — it was decided another way.
 *  @param {{ lang?: string, zone: string, title: string, at: number, to?: number | null, how: 'moved' | 'kept' | 'gone', leave?: number | null, by?: string }} q */
export function fitDone({ lang = 'en', zone, title, at, to = null, how, leave = null, by = 'car' }) {
  const w = WORDS[lang] ?? WORDS.en
  const line = fill(w[how], { t: short(title), h: hourIn(at, zone), f: hourIn(to ?? at, zone) })
  return how === 'kept' && leave ? `${line}\n${SIGN[by] ?? SIGN.car} ${fill(by === 'foot' ? w.walkAt : w.goAt, { l: hourIn(leave, zone) })}` : line
}
/** What the matter's own story keeps of the press. @param {{ lang?: string, zone: string, at: number, to: number }} q */
export const fitStory = ({ lang = 'en', zone, at, to }) => fill((WORDS[lang] ?? WORDS.en).story, { h: hourIn(at, zone), f: hourIn(to, zone) })
