// THE LISTENERS' NOTE (core step 993-10; Roma, 2026-12-21, Telegram 3486: «инструкция в Хайко … минимально … а действия реализовывать в
// основном за счёт функции скриптов?»; 3494: «когда пользователь явно называют модель тупой … модель должна извиниться и предложить поднять
// степень размышлений»; 3499: «Хорошо это мы утвердили»). The node's router reads, beside the words of a matter, where the act of THIS
// message happened, whether its time was said, and the person's displeasure with the previous answer; it hands them as ONE word
// `--attrs=<json>`. The note waits in this element's data for the matter's one answer, and CODE acts on it there — the place question
// with its three windows, «когда?» when no time was said, a short apology and «⬆️ Подумать глубже» first. The executor (often Haiku)
// judges none of it. A note older than its run is dropped, never shown under a later answer.
// Item 11 (Roma 3497: «внутри чата с секретарём должны работать те же слушатели»; 3499: «Хорошо это мы утвердили»): words written in the
// matter's own chat never pass the router — the node's ears beside the run hand the same one word to `projects note`, and the time ahead
// waits in the note too: at the answer code sets it, unless somebody named a time after those words.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { placeMark } from '../cron/mark.mjs'
import { kindOf, usualOf, waitOf } from '../day/kinds.mjs'

export const NOTE_MAX_AGE_MS = 30 * 60 * 1000
const ID = /^[a-z0-9]{8,40}$/
const PLACE_MAX = 60

/** `--attrs=<json>` among the arguments → `{ place?, timed?, displeased? }` or null. Anything malformed is null — never a failure. */
export function attrsOfArgs(rest) {
  const word = (rest ?? []).find((a) => typeof a === 'string' && a.startsWith('--attrs='))
  if (!word) return null
  let raw
  try { raw = JSON.parse(word.slice('--attrs='.length)) } catch { return null }
  return cleanAttrs(raw)
}

const MOMENT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/
/** Core step 993-10 item 7: the time AHEAD the router read in the words for this matter — `{ at, wall }`, both on the person's clock (a minute, or a day the
 *  first-check hour fills); or null — no such word, a broken shape. 🔒 1036-3: an older core sends its own machine's hour in `at` and the person's in `wall`:
 *  the calendar runs by the person's wall now, so `wall` is the one that is kept. The core sends it only for a time still ahead (lib/agent-kit/route-hook.cjs `timeOf`). */
export function timeOfArgs(rest) {
  const word = (rest ?? []).find((a) => typeof a === 'string' && a.startsWith('--attrs='))
  if (!word) return null
  let raw
  try { raw = JSON.parse(word.slice('--attrs='.length)) } catch { return null }
  return cleanTime(raw)
}

/** `{ at, wall }` — a minute or a day each; a broken wall falls back to `at`; anything else is no time. Core step 1009: beside them what the day needs of
 *  a time ahead — `spot` where it will be, in their words, `minutes` how long it takes, `what` its kind of activity, `wait` how many of the minutes are a
 *  queue before it; one not read is left out. */
function cleanTime(raw) {
  const at = typeof raw?.at === 'string' ? raw.at.trim() : ''
  if (!MOMENT.test(at) && !DAY.test(at)) return null
  const wall = typeof raw.wall === 'string' && (MOMENT.test(raw.wall.trim()) || DAY.test(raw.wall.trim())) ? raw.wall.trim() : at
  const spot = typeof raw.spot === 'string' ? raw.spot.replace(/\s+/g, ' ').trim().slice(0, PLACE_MAX) : ''
  const minutes = Number.isInteger(raw.minutes) && raw.minutes >= 1 && raw.minutes <= 1440 ? raw.minutes : null
  const what = kindOf(raw.what), wait = waitOf(raw.wait, minutes ?? usualOf(what))
  return { at: wall, wall, ...(spot ? { spot } : {}), ...(minutes ? { minutes } : {}), ...(what ? { what } : {}), ...(wait ? { wait } : {}) }
}

/** Item 11: all the ears heard in the matter's own chat — `attrsOfArgs` and `timeOfArgs` as one note, the time NESTED (the note's own `at`
 *  is the moment of keeping) — or null: nothing heard. */
export function noteOfArgs(rest) {
  const attrs = attrsOfArgs(rest)
  const time = timeOfArgs(rest)
  return attrs || time ? { ...attrs, ...(time ? { time } : {}) } : null
}

/** Only what code acts on: a place in a few words (with whether its time was said) and displeasure. */
export function cleanAttrs(raw) {
  if (!raw || typeof raw !== 'object') return null
  const place = typeof raw.place === 'string' ? raw.place.replace(/\s+/g, ' ').trim().slice(0, PLACE_MAX) : ''
  const displeased = raw.displeased === true
  if (!place && !displeased) return null
  return { ...(place ? { place, timed: raw.timed === true } : {}), ...(displeased ? { displeased: true } : {}) }
}

const noteFile = (dataDir, chat) => join(dataDir, 'matters', 'attrs', `${chat}.json`)

// the ears start with the run and answer within a minute: with no moment of the words known, a time named earlier than this is not the run's
const RUN_MS = 2 * 60 * 1000

/** Keep the note for the matter's next answer (the last one wins: one answer per run). A time in it (item 11) keeps the words it was heard
 *  in (`said`) and their moment (`since`, ms): a time named after it is somebody's own, and code leaves it. */
export function keepNote(dataDir, chat, attrs, { at = Date.now(), msg = null, said = '', since = null } = {}) {
  const heard = cleanAttrs(attrs)
  const time = cleanTime(attrs?.time)
  if (!dataDir || !ID.test(String(chat)) || (!heard && !time)) return false
  const words = String(said ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)
  const clean = { ...heard, ...(time ? { time: { ...time, said: words, since: Number.isFinite(since) ? since : at - RUN_MS } } : {}) }
  const file = noteFile(dataDir, chat)
  mkdirSync(join(dataDir, 'matters', 'attrs'), { recursive: true })
  writeFileSync(`${file}.tmp`, JSON.stringify({ ...clean, at, ...(msg != null ? { msg } : {}) }))
  renameSync(`${file}.tmp`, file)
  return true
}

/** The matter's note for this answer, taken once: read and removed; a stale one is removed and gives null. */
export function takeNote(dataDir, chat, { now = Date.now(), maxAgeMs = NOTE_MAX_AGE_MS } = {}) {
  if (!dataDir || !ID.test(String(chat))) return null
  const file = noteFile(dataDir, chat)
  if (!existsSync(file)) return null
  let note = null
  try { note = JSON.parse(readFileSync(file, 'utf8')) } catch { /* broken — removed below */ }
  rmSync(file, { force: true })
  if (!note || !(now - Number(note.at) <= maxAgeMs)) return null
  const heard = cleanAttrs(note)
  const time = cleanTime(note.time)
  if (!time) return heard
  const since = Number.isFinite(note.time.since) ? note.time.since : Number(note.at) - RUN_MS
  return { ...heard, time: { ...time, said: String(note.time.said ?? ''), since } }
}

const SORRY = /^\s*(прости|извини|извините|простите|sorry|i apologi[sz]e|my apologies)/i

const WORDS = {
  ru: { sorry: 'Прости, похоже, я ответил не то 🙏', when: '🕐 Когда это было?', deeper: '⬆️ Подумать глубже', remind: '⏰ Напомню:', locale: 'ru-RU' },
  en: { sorry: 'Sorry — I seem to have missed the point 🙏', when: '🕐 When was it?', deeper: '⬆️ Think deeper', remind: '⏰ I will remind you:', locale: 'en-GB' },
}

/** Item 11: «⏰ Напомню: сб, 26 декабря, 11:00» — the minute code set, in words, on the person's own clock (`s` — the calendar's entry on today's wall); an hour of a place says that one too:
 *  «вт, 5 января, 11:00 (по Лондону: 10:00)» (1036-7). Pure. @param {string} lang @param {Record<string, any>} s */
export function remindLine(lang, s) {
  const w = WORDS[lang] ?? WORDS.en
  const [y, mo, d] = s.start.split('-').map(Number)
  const day = new Intl.DateTimeFormat(w.locale, { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long' }).format(new Date(Date.UTC(y, mo - 1, d)))
  return `${w.remind} ${day}, ${s.time}${placeMark(s, lang)}`
}

/**
 * The answer as code shapes it from the note. Pure — the test reads it.
 * @param {{ lang?: string, text: string, buttons: { label: string, href: string, row?: number }[], note: ReturnType<typeof cleanAttrs>,
 *   asked?: { line: string, buttons: { label: string, href: string, row?: number }[] } | null, told?: string | null }} a — `asked`: the place
 *   question, when one is asked; `told`: the line of the time code set from their words (item 11)
 * @returns {{ said: string, buttons: { label: string, href: string, row?: number }[], ask: { text: string, buttons: { label: string, href: string, row?: number }[] } | null }}
 *   `ask` — core step 993-15: the place question as its OWN message, sent right after the answer
 */
export function shapeAnswer({ lang = 'en', text, buttons, note, asked = null, told = null }) {
  const w = WORDS[lang] ?? WORDS.en
  let said = String(text)
  let rows = [...buttons]
  if (note?.displeased) {
    // the executor said sorry itself — no second sorry from code
    if (!SORRY.test(said)) said = `${w.sorry}\n\n${said}`
    // the first ⬆️ rung — one model up — goes first, in plain words; the person raises the model, never the node
    const i = rows.findIndex((b) => b.label.startsWith('⬆️'))
    if (i >= 0) { const up = rows[i]; rows = [{ label: `${w.deeper} · ${up.label.replace(/^⬆️\s*/, '')}`, href: up.href, row: -4 }, ...rows.filter((_, k) => k !== i)] }
  }
  // «когда?» stands whenever a place was told without its time — even when that place is kept already and nothing else is asked
  if (note?.place && !note.timed) said = `${said}\n\n${w.when}`
  if (told) said = `${said}\n\n${told}`
  // core step 993-15 (Roma, 2026-12-21, Telegram 3524: «интерактивные кнопки нужно отправлять вторым сообщением и в случае если
  // пользователь завершил интерактивное действие … кнопки удалять»): the place question is its OWN message with its three windows, sent
  // right after the answer; once answered, only that message changes — the answer above keeps its words and its rows
  return { said, buttons: rows, ask: asked ? { text: asked.line, buttons: asked.buttons } : null }
}
