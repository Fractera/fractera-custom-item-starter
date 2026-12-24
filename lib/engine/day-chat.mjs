// THE CHAT OF A DAY AS THE SCREEN READS IT (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4288, 4293). The kept talk of the day and, among it, the cards of the matters that stand on this very day.
// 🔒 A CARD IS NEVER A KEPT TEXT: its lines come from the calendar and the tables at every reading, so an hour that moved is never told wrong. The line `card` the engine leaves in the talk says only WHERE the
// card stands in it. A matter that was talked about here and stands on another day leaves one thin line that leads there; a closed one with no day — nothing.
import { readSchedule } from '../cron/pen.mjs'
import { loadChat } from '../chat/store.mjs'
import { dayWords } from '../day-words.mjs'
import { fileHref } from '../projects/clock.mjs'
import { cardRowsOf } from '../projects/feed-card.mjs'
import { matterWords, photoHref } from '../projects/matter-card.mjs'
import { keepTogether } from '../snippet/typeset.mjs'
import { actionRow, eventRow, questionRow } from './hand.mjs'
import { chatOfDay, chosenHow, dayAt, deskWords, isDay } from './desk.mjs'
import { cardsOn, dayOfEvent, matterDay } from './day-of.mjs'
import { LIVE, MIND } from './events.mjs'
import { planLines } from './live.mjs'
import { rowOf } from './matter-sheet.mjs'

const WORDS = {
  ru: { draft: 'Предварительный план', nothing: 'Ничего ещё не назначено.', late: 'Время прошло. Что с этим делом?', all: 'Всё сделано.', past: { draft: 'Предварительный план', set: 'Назначено', done: 'Всё сделано', late: 'Время прошло' }, moved: (t, d) => `${t} → ${d}`, artifact: 'Артефакт', change: 'Изменить' },
  en: { draft: 'Preliminary plan', nothing: 'Nothing is agreed yet.', late: 'Its hour is behind. What became of it?', all: 'Everything is done.', past: { draft: 'Preliminary plan', set: 'Agreed', done: 'Everything is done', late: 'Its hour is behind' }, moved: (t, d) => `${t} → ${d}`, artifact: 'Artifact', change: 'Change' },
}
/** What an event is, at a glance; the rest wears the calendar. */
const SIGN = { errand: '🛒', company: '🎉', meal: '🍽', call: '📞', sport: '🏃', mail: '✉️' }
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
/** So many messages of one day are read at once; an older page comes by `before`. */
export const PAGE = 60

/** The words of a card, from what stands in the tables this minute: a preliminary one says the day that was wished and the places already found, an agreed one — its events by their hour. Pure. */
export function cardText({ file, events, actions, people, card, plan }, { lang, zone, now, today, day = null }) {
  const w = of(lang), real = events.filter((e) => !MIND.has(e.what)), who = people.length ? [`👥 ${people.join(', ')}`] : []
  if (!card.draft && !events.some((e) => LIVE.has(e.state))) return [`**${file.title}**`, ...real.filter((e) => e.state === 'done').slice(-5).map((e) => `✅ ${e.title}`), ...who, w.all].join('\n')
  // what is done on this very day stands first, ticked: the day it was done in never forgets it
  const did = day ? real.filter((e) => e.state === 'done' && dayOfEvent(plan, e, today) === day).slice(-3).map((e) => `✅ ${e.title}`) : []
  if (!card.draft) return [`**${file.title}**`, ...did, ...planLines(real, plan, file, { lang, zone, now, actions, sign: (e) => SIGN[e.what] ?? '🗓' }).lines, ...who, ...(card.late ? [w.late] : [])].join('\n')
  const live = real.filter((e) => LIVE.has(e.state)), wished = live.map((e) => e.day).filter(Boolean).sort().at(-1)
  return [`**${w.draft}**`, `${file.title}${wished ? `, ${dayWords(wished, today, lang)}` : ''}`, ...live.filter((e) => e.place?.name).slice(0, 3).map((e) => `📍 ${e.title}: ${e.place.name}`), ...who, w.nothing].join('\n')
}

/** The card once other keys stand under it (Roma, 4319): one line of what was done, the way into the matter stays. Pure. */
export function cardLine({ file, events, card, plan }, { lang, zone, today, day }) {
  const p = of(lang).past, live = events.filter((e) => LIVE.has(e.state)), real = live.filter((e) => !MIND.has(e.what))
  if (card.draft) { const on = real.map((e) => e.day).filter(Boolean).sort().at(-1); return `${p.draft}: ${file.title}${on ? `, ${dayWords(on, today, lang)}` : ''}` }
  if (!live.length) return `${p.done}: ${file.title}`
  if (card.late) return `${p.late}: ${file.title}`
  const first = real.map((e) => rowOf(e, plan, { today, zone })).filter((e) => e.day === day && e.time).sort((a, b) => a.time.localeCompare(b.time))[0]
  return `${p.set}: ${file.title}${first ? `, ${first.time}` : ''}`
}

/**
 * The talk with its cards in their places. Pure. A card stands where the engine left its line, else before the first word about its matter, else above the talk.
 * @param {{ messages: any[], cards: { matter: string, message: any }[], moved: { matter: string, message: any }[] }} q
 */
export function dayTalk({ messages, cards, moved }) {
  const kept = messages.filter((m) => !m.metadata?.card), at = (matter) => {
    const line = messages.findLastIndex((m) => m.metadata?.card && m.metadata.matter === matter)
    if (line >= 0) return { after: messages.slice(0, line).findLast((m) => !m.metadata?.card)?.id ?? null }
    const first = kept.findIndex((m) => m.metadata?.matter === matter && m.metadata?.ask)
    return { after: first > 0 ? kept[first - 1].id : null }
  }
  const put = new Map()
  for (const x of [...cards, ...moved]) { const { after } = at(x.matter); put.set(after, [...(put.get(after) ?? []), x.message]) }
  return [...(put.get(null) ?? []), ...kept.flatMap((m) => [m, ...(put.get(m.id) ?? [])])]
}

/** «27дек»: at most five letters (Roma, 4132). Pure. */
export const shortDay = (day, lang) => { const [y, m, d] = day.split('-').map(Number); return `${d}${new Intl.DateTimeFormat(lang, { month: 'short' }).format(new Date(y, m - 1, d)).replace('.', '').slice(0, 3)}` }
const grouped = (rows) => rows.reduce((m, r) => { (m[r.matter] ??= []).push(r); return m }, {})
/**
 * One day's chat for the door. @param {import('./hand.mjs').Sql} sql @param {{ dir: string, day?: string | null, before?: string | null, lang: string, href?: string, zone: string, now?: Date }} q `href` — the language of the links
 * @returns {Promise<{ day: string, today: string, messages: any[], before: boolean }>}
 */
export async function dayChat(sql, { dir, day = null, before = null, lang, href = lang, zone, now = new Date() }) {
  const today = dayAt(now, zone), of_ = isDay(day) ? day : today, plan = readSchedule(dir), w = of(lang), d = deskWords(lang)
  const page = await loadChat(sql, chatOfDay(of_), { limit: PAGE, ...(before ? { before } : {}) }), messages = page.messages ?? []
  if (before) return { day: of_, today, messages: messages.filter((m) => !m.metadata?.card), before: Boolean(page.before) }
  const here = await cardsOn(sql, plan, { day: of_, today })
  const ids = [...new Set([...here.map((c) => c.id), ...messages.map((m) => m.metadata?.matter).filter(Boolean)])]
  if (!ids.length) return { day: of_, today, messages, before: Boolean(page.before) }
  const marks = ids.map(() => '?').join(','), files = new Map((await sql(`SELECT * FROM tg_nodes WHERE kind = 'file' AND id IN (${marks})`, ids)).map((f) => [f.id, f]))
  const events = grouped((await sql(`SELECT * FROM tg_events WHERE matter IN (${marks}) ORDER BY created_at, rowid`, ids)).map(eventRow)), actions = grouped((await sql(`SELECT * FROM tg_actions WHERE matter IN (${marks}) ORDER BY created_at, rowid`, ids)).map(actionRow))
  const asked = grouped((await sql(`SELECT * FROM tg_questions WHERE matter IN (${marks}) AND kind IN ('when', 'guests') AND state = 'answered' ORDER BY rowid`, ids)).map(questionRow))
  const kept = new Map(messages.filter((m) => m.metadata?.card).map((m) => [m.metadata.matter, m.metadata.at])), start = messages[0]?.metadata?.at ?? now.getTime()
  // 🔒 An agreed matter wears ITS OWN card — the photo, the path, its model, its keys — the very one the bot sends (Roma, 24 December 2026, Telegram 4362: «она должна существовать такая какая есть и в проектах и
  // в планах»). A preliminary one has none yet: it stays the plain words it was (4293, 4364).
  // «План 17:00» today, «План 27дек» on any other day (4132): the nearest event of the matter
  const planKey = (file, id) => {
    const at = matterDay({ file, events: events[id] ?? [], plan, questions: (asked[id] ?? []).filter((q) => q.kind === 'when'), today }).day
    if (!at) return null
    const first = (events[id] ?? []).filter((e) => LIVE.has(e.state)).map((e) => rowOf(e, plan, { today, zone })).filter((e) => e.day === at && e.time).sort((a, b) => a.time.localeCompare(b.time))[0]
    return { day: at, label: at === today ? first?.time ?? null : shortDay(at, lang) }
  }
  const own = new Map(await Promise.all(here.filter((c) => !c.draft && files.has(c.id)).map(async (c) => { const node = files.get(c.id); return [c.id, { ...(await matterWords(sql, { root: dir, lang: href }, node, { run: await chosenHow(sql, c.id), plan: planKey(node, c.id) })), photo: await photoHref(sql, node, href) }] })))
  const cards = here.map((card) => {
    const file = files.get(card.id), people = asked[card.id]?.findLast((q) => q.kind === 'guests')?.about?.called ?? [], to = fileHref(file, href)
    const rows = [[{ label: d.chat, href: to }], [{ label: w.artifact, href: `${to}?side=artifact` }, { label: w.change, href: `/${href}/tg/plan?change=${file.id}` }]]
    const said = cardText({ file, events: events[card.id] ?? [], actions: actions[card.id] ?? [], people, card, plan }, { lang, zone, now, today, day: of_ }), face = own.get(card.id)
    // the title stands on the photo: its line in words is not said twice
    const parts = face ? [{ type: 'file', mediaType: 'image/png', url: face.photo, filename: file.title }, { type: 'text', text: [...face.head, ...said.split('\n').slice(1).map((l) => `> ${keepTogether(l)}`)].join('\n') }, { type: 'data-buttons', data: { rows: cardRowsOf([...face.buttons, { label: w.change, href: `/${href}/tg/plan?change=${file.id}`, row: 1 }]) } }]
      : [{ type: 'text', text: said }, { type: 'data-buttons', data: { rows } }]
    return { matter: card.id, message: { id: `card-${card.id}`, role: 'assistant', parts, metadata: { at: kept.get(card.id) ?? start, author: 'node', matter: card.id, live: true, ...(face ? { below: true } : {}), past: { text: cardLine({ file, events: events[card.id] ?? [], card, plan }, { lang, zone, today, day: of_ }), href: to } } } }
  })
  const moved = ids.filter((id) => !here.some((c) => c.id === id) && files.has(id)).flatMap((id) => {
    const file = files.get(id), to = matterDay({ file, events: events[id] ?? [], plan, questions: (asked[id] ?? []).filter((q) => q.kind === 'when'), today })
    // nothing agreed yet — it has gone nowhere; else the line leads from the day it was talked of to the day it stands on
    if (!to.day || to.draft || to.day === of_ || !(events[id] ?? []).length) return []
    // what happens first there, by its hour: an hour that was moved by words is seen here at once. Of several events the first is named: «Барбекю → пятница, 18:00» would be a lie about the barbecue
    const ahead = (events[id] ?? []).filter((e) => LIVE.has(e.state) && !MIND.has(e.what)), first = ahead.map((e) => rowOf(e, plan, { today, zone })).filter((e) => e.day === to.day && e.time).sort((a, b) => a.time.localeCompare(b.time))[0]
    const what = first && ahead.length > 1 ? `${file.title}: ${first.title[0].toLowerCase()}${first.title.slice(1)}` : file.title, when = `${dayWords(to.day, today, lang)}${first ? `, ${first.time}` : ''}`
    return [{ matter: id, message: { id: `moved-${id}`, role: 'assistant', parts: [{ type: 'text', text: w.moved(what, when) }], metadata: { at: kept.get(id) ?? start, author: 'node', matter: id, note: true, href: `/${href}/tg/plan?day=${to.day}` } } }]
  })
  return { day: of_, today, messages: dayTalk({ messages, cards, moved }), before: Boolean(page.before) }
}
