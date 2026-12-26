// THE CHAT OF A DAY AS THE SCREEN READS IT (core step 1011-11; Roma, 2026-12-24, Telegram 4285, 4288, 4293). The kept talk of the day and, among it, the cards of the matters that stand on this very day.
// 🔒 A CARD IS NEVER A KEPT TEXT: its lines come from the calendar and the tables at every reading, so an hour that moved is never told wrong. The line `card` the engine leaves in the talk says only WHERE the
// card stands in it. Core step 1016 (Roma, 2026-12-26, Telegram 4778, 4779): big waits, small is done. A matter with nothing left on this day, one that was closed or cancelled, one that went to another day stand here as
// the small card (`lib/chat/small-card.mjs`), and so does a card once other keys stand under it.
import { entryOf, readSchedule } from '../cron/pen.mjs'
import { loadChat } from '../chat/store.mjs'
import { smallCard } from '../chat/small-card.mjs'
import { dayWords, daysFrom } from '../day-words.mjs'
import { fileHref } from '../projects/clock.mjs'
import { cardRowsOf } from '../projects/feed-card.mjs'
import { facesOf, matterWords, photoHref } from '../projects/matter-card.mjs'
import { keepTogether } from '../snippet/typeset.mjs'
import { actionRow, eventRow, questionRow } from './hand.mjs'
import { chatOfDay, chosenHow, dayAt, deskWords, isDay } from './desk.mjs'
import { cardsOn, dayOfEvent, matterDay } from './day-of.mjs'
import { LIVE, MIND } from './events.mjs'
import { planLines } from './live.mjs'
import { rowOf } from './matter-sheet.mjs'

const WORDS = {
  ru: { draft: 'Предварительный план', nothing: 'Ничего ещё не назначено.', late: 'Время прошло. Что с этим делом?', all: 'Всё сделано.', set: 'Назначено', artifact: 'Артефакт', change: 'Изменить' },
  en: { draft: 'Preliminary plan', nothing: 'Nothing is agreed yet.', late: 'Its hour is behind. What became of it?', all: 'Everything is done.', set: 'Agreed', artifact: 'Artifact', change: 'Change' },
}
/** What an event is, at a glance; the rest wears the calendar. */
const SIGN = { errand: '🛒', company: '🎉', meal: '🍽', call: '📞', sport: '🏃', mail: '✉️' }
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en
const CLOSED = new Set(['done', 'cancelled'])
/** So many messages of one day are read at once; an older page comes by `before`. */
export const PAGE = 60

/** The words of a big card, from what stands in the tables this minute: a preliminary one says the day that was wished and the places already found, an agreed one — its events by their hour. Pure. */
export function cardText({ file, events, actions, people, card, plan }, { lang, zone, now, today, day = null }) {
  const w = of(lang), real = events.filter((e) => !MIND.has(e.what)), who = people.length ? [`👥 ${people.join(', ')}`] : []
  // what is done on this very day stands first, ticked: the day it was done in never forgets it
  const did = day ? real.filter((e) => e.state === 'done' && dayOfEvent(plan, e, today) === day).slice(-3).map((e) => `✅ ${e.title}`) : []
  if (!card.draft) return [`**${file.title}**`, ...did, ...planLines(real, plan, file, { lang, zone, now, actions, sign: (e) => SIGN[e.what] ?? '🗓' }).lines, ...who, ...(card.late ? [w.late] : [])].join('\n')
  const live = real.filter((e) => LIVE.has(e.state)), wished = live.map((e) => e.day).filter(Boolean).sort().at(-1)
  return [`**${w.draft}**`, `${file.title}${wished ? `, ${dayWords(wished, today, lang)}` : ''}`, ...live.filter((e) => e.place?.name).slice(0, 3).map((e) => `📍 ${e.title}: ${e.place.name}`), ...who, w.nothing].join('\n')
}

/** When the hour of this event was named, in ms; nobody knows — null. */
const namedAt = (plan, e) => { const t = Date.parse(String(entryOf(plan, e?.entry)?.saidAt ?? '')); return Number.isFinite(t) ? t : null }
/** What the card says once other keys stand under it (Roma, 4319, 4778) — the words of its small card, the way into the matter stays: a preliminary plan and an hour behind still wait for them, an agreed one says its hour and
 *  when they agreed on it. Pure. → what `smallCard` takes */
export function cardPast({ file, events, card, plan }, { lang, zone, today, day }) {
  const w = of(lang), real = events.filter((e) => LIVE.has(e.state) && !MIND.has(e.what))
  if (card.draft) { const on = real.map((e) => e.day).filter(Boolean).sort().at(-1); return { title: file.title, line: `${w.draft}${on ? `, ${dayWords(on, today, lang)}` : ''}`, waits: true } }
  if (card.late) return { title: file.title, line: w.late, waits: true }
  const [first] = real.map((e) => ({ e, row: rowOf(e, plan, { today, zone }) })).filter(({ row }) => row.day === day && row.time).sort((a, b) => a.row.time.localeCompare(b.row.time)), at = namedAt(plan, first?.e)
  return { title: file.title, aside: first?.row.time ?? null, ...(at ? { at } : { line: w.set }) }
}
/** Is nothing of this matter left on this day? It is closed, or what stood here is done and nothing with no day of its own keeps it in the day they are in. → `{ at }`, when they dealt with it (ms; null — nobody knows) · null —
 *  something still waits here. Pure. */
export function overOn({ file, events, plan, closedAt = null }, { today, day }) {
  if (CLOSED.has(file.state)) return { at: closedAt ?? file.updated_at * 1000 }
  const live = events.filter((e) => LIVE.has(e.state)), done = events.filter((e) => e.state === 'done' && !MIND.has(e.what)), here = done.filter((e) => dayOfEvent(plan, e, today) === day)
  if (!done.length || (live.length && (!here.length || live.some((e) => { const at = dayOfEvent(plan, e, today); return at ? at === day : day === today })))) return null
  const ticks = (here.length ? here : done).map((e) => e.ended_at).filter(Boolean)
  return { at: ticks.length ? Math.max(...ticks) * 1000 : null }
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
/** «завтра», else «28 дек»: a day beside a title that must stay readable. Pure. */
const nearDay = (day, today, lang) => { const [y, m, d] = day.split('-').map(Number); return Math.abs(daysFrom(today, day)) <= 1 ? dayWords(day, today, lang) : new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d)).replace('.', '') }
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
  // core step 1016: the small card of a matter in this talk — its face, the way into it, the moment they dealt with it
  const faces = await facesOf(sql, [...files.values()], { root: dir, href }), how = { lang, zone, now: now.getTime() }, small = (file, c) => smallCard({ ...faces[file.id], href: fileHref(file, href), ...c }, how)
  const closed = new Map((await sql(`SELECT thread, MAX(at) AS at FROM tg_thread_events WHERE kind IN ('done', 'cancelled') AND thread IN (${marks}) GROUP BY thread`, ids)).map((r) => [r.thread, Number(r.at) * 1000]))
  const overAt = (file) => overOn({ file, events: events[file.id] ?? [], plan, closedAt: closed.get(file.id) ?? null }, { today, day: of_ })
  const thin = (file, c, id = `card-${file.id}`) => { const s = small(file, { ...c, ...(c.at || c.line ? {} : { line: w.all }) }); return { matter: file.id, message: { id, role: 'assistant', parts: [{ type: 'text', text: [s.title, s.aside].filter(Boolean).join(' ') }], metadata: { at: kept.get(file.id) ?? start, author: 'node', matter: file.id, small: s } } } }
  // 🔒 An agreed matter wears ITS OWN card — the photo, the path, its model, its keys — the very one the bot sends (Roma, 24 December 2026, Telegram 4362: «она должна существовать такая какая есть и в проектах и
  // в планах»). A preliminary one has none yet: it stays the plain words it was (4293, 4364).
  // «План 17:00» today, «План 27дек» on any other day (4132): the nearest event of the matter
  const planKey = (file, id) => {
    const at = matterDay({ file, events: events[id] ?? [], plan, questions: (asked[id] ?? []).filter((q) => q.kind === 'when'), today }).day
    if (!at) return null
    const first = (events[id] ?? []).filter((e) => LIVE.has(e.state)).map((e) => rowOf(e, plan, { today, zone })).filter((e) => e.day === at && e.time).sort((a, b) => a.time.localeCompare(b.time))[0]
    return { day: at, label: at === today ? first?.time ?? null : shortDay(at, lang) }
  }
  const over = new Map(here.filter((c) => files.has(c.id)).map((c) => [c.id, overAt(files.get(c.id))]))
  const own = new Map(await Promise.all(here.filter((c) => !c.draft && files.has(c.id) && !over.get(c.id)).map(async (c) => { const node = files.get(c.id); return [c.id, { ...(await matterWords(sql, { root: dir, lang: href }, node, { run: await chosenHow(sql, c.id), plan: planKey(node, c.id) })), photo: await photoHref(sql, node, href) }] })))
  const cards = here.map((card) => {
    if (over.get(card.id)) return thin(files.get(card.id), over.get(card.id))
    const file = files.get(card.id), people = asked[card.id]?.findLast((q) => q.kind === 'guests')?.about?.called ?? [], to = fileHref(file, href)
    const rows = [[{ label: d.chat, href: to }], [{ label: w.artifact, href: `${to}?side=artifact` }, { label: w.change, href: `/${href}/tg/plan?change=${file.id}` }]]
    const said = cardText({ file, events: events[card.id] ?? [], actions: actions[card.id] ?? [], people, card, plan }, { lang, zone, now, today, day: of_ }), face = own.get(card.id)
    // the title stands on the photo: its line in words is not said twice
    const parts = face ? [{ type: 'file', mediaType: 'image/png', url: face.photo, filename: file.title }, { type: 'text', text: [...face.head, ...said.split('\n').slice(1).map((l) => `> ${keepTogether(l)}`)].join('\n') }, { type: 'data-buttons', data: { rows: cardRowsOf([...face.buttons, { label: w.change, href: `/${href}/tg/plan?change=${file.id}`, row: 1 }]) } }]
      : [{ type: 'text', text: said }, { type: 'data-buttons', data: { rows } }]
    return { matter: card.id, message: { id: `card-${card.id}`, role: 'assistant', parts, metadata: { at: kept.get(card.id) ?? start, author: 'node', matter: card.id, live: true, ...(face ? { below: true } : {}), past: small(file, cardPast({ file, events: events[card.id] ?? [], card, plan }, { lang, zone, today, day: of_ })) } } }
  })
  const moved = ids.filter((id) => !here.some((c) => c.id === id) && files.has(id)).flatMap((id) => {
    const file = files.get(id)
    // cancelled, or closed with no day of its own: where its card stood they see that it was dealt with
    if (CLOSED.has(file.state) && kept.has(id)) return [thin(file, overAt(file))]
    const to = matterDay({ file, events: events[id] ?? [], plan, questions: (asked[id] ?? []).filter((q) => q.kind === 'when'), today })
    // nothing agreed yet — it has gone nowhere; else the line leads from the day it was talked of to the day it stands on
    if (!to.day || to.draft || to.day === of_ || !(events[id] ?? []).length) return []
    // what happens first there, by its hour: an hour that was moved by words is seen here at once. Of several events the first is named: «Барбекю → пятница, 18:00» would be a lie about the barbecue
    const ahead = (events[id] ?? []).filter((e) => LIVE.has(e.state) && !MIND.has(e.what)), first = ahead.map((e) => rowOf(e, plan, { today, zone })).filter((e) => e.day === to.day && e.time).sort((a, b) => a.time.localeCompare(b.time))[0]
    const what = first && ahead.length > 1 ? `${file.title}: ${first.title[0].toLowerCase()}${first.title.slice(1)}` : file.title, when = `${nearDay(to.day, today, lang)}${first ? `, ${first.time}` : ''}`, named = namedAt(plan, ahead.find((e) => e.id === first?.id))
    return [thin(file, { title: what, aside: `→ ${when}`, href: `/${href}/tg/plan?day=${to.day}`, ...(named ? { at: named } : { line: w.set }) }, `moved-${id}`)]
  })
  return { day: of_, today, messages: dayTalk({ messages, cards, moved }), before: Boolean(page.before) }
}
