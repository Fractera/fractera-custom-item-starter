// THE LOOP THAT NEVER STANDS (core step 1011-3; Roma, 2026-12-24, Telegram 4151: «стабильную автономную проактивную архитектуру которая пользователь сказал сделать и она действует …
// до решения в паре с пользователем»). Whatever happens in a matter the engine leads is a fact; one whose words must be understood is thought over outside the hand and decided inside it;
// after every one something holds the matter (`hold`) — an event ahead, a question, a thought — or code asks the person what comes next. A model names what and when, code writes.
// The loop runs beside the element's minute (`thread-bound.ts`) and right after the person's own words; two of them never think one fact (its lease).
import { clockSure, sureZone } from '../clock-asked.mjs'
import { hourSaid, placeMark } from '../cron/mark.mjs'
import { clash, dayOn, momentAt, wallAt } from '../cron/moment.cjs'
import { atMoment, catalogOf, entryOf, moveEntry, newEntry, passed, personClock, readSchedule } from '../cron/pen.mjs'
import { cityAbroad, hourBy, placeHour, zoneAt } from '../cron/place-hour.mjs'
import { ymd } from '../cron/occurs.mjs'
import { dayWords } from '../day-words.mjs'
import { usualOf } from '../day/kinds.mjs'
import { isCheck, planStep, switchOff } from '../projects/clock.mjs'
import { offPlaces, stateIs } from '../projects/next.mjs'
import { getThread, newId, nodeOf } from '../projects/threads.mjs'
import { actIn, goneOut, LIVE_ACTION, permitIn, TOOLS, wayLine } from './actions.mjs'
import { byId, choose, dead, forkIn, many, mustTell, wayFact, wayNamed, waysLine } from './forks.mjs'
import { afterReply, answerFact, cameOn, ended, heardOf, letterInput, nobodyFact, waitOver } from './letters.mjs'
import { eventById, inMatter, lead, leadOf, LIVE, MIND, ofEntry } from './events.mjs'
import { actionRow, freeFacts, giveQuestions, happened, readBranches, holdFact, keepFact, keepThought, questionRow, settleFact, takeFact, takeQuestions, tell } from './hand.mjs'
import { addressId, knownAddresses, addressOf, meet } from './people.mjs'
import { callIt, corrected, leadIn, over, plannedIn, renameIn, settleIn } from './moves.mjs'
import { askNear, AGAIN, ask, askInOrder, askPoint, askSame, runs, cardOf, endQuestion, hold, keepHour, news, theirsNow, wordsOf } from './questions.mjs'
import { namedIn, sameName, wordsIn } from './guests.mjs'
import { eraseHeard } from './erase.mjs'
import { lengthsIn, lengthWord } from './lasts.mjs'
import { roadMinutes, shareOf, SPARE } from './order.mjs'
import { answerIn, hereSaid, optionsOf, OWN, placeOf, plainNear, plainPick } from './picks.mjs'
import { occasionOf } from './order.mjs'
import { plannerInput, soundLetter, soundPlan, stamp, untold } from './think.mjs'
import { absentOf, awake, factOf, turnActions } from './tools.mjs'

/** Thoughts over one matter in a day; more — the person is asked first. */
export const CAP = 20
/** A model that fell silent or answered in no form is asked so many times, then the person is. */
const TRIES = 3
const CLOSED = new Set(['done', 'cancelled'])
const STOP = /^[\s.!«"]*(?:стоп|остановись|останови(?:\s+(?:это|дело|вс[её]))?|хватит|отбой|stop|cancel(?:\s+it)?)[\s.!»"]*$/iu
const unix = (d) => Math.floor(d.getTime() / 1000)
const dayStart = (now) => new Date(now.getFullYear(), now.getMonth(), now.getDate())
/** One title in two forms of its words: «презентация Фрактера» — «презентация Фрактеры». Pure. */
const alike = (a, b) => { const x = wordsIn(a), y = wordsIn(b); return x.length > 0 && x.length === y.length && x.every((w, i) => sameName(w, y[i])) }
const same = (a, b) => String(a).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() === String(b).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/**
 * The person's words in a matter: kept at once, thought over by `work`. «Стоп» needs no thought. `id` — the message's own, so that one that came twice is one.
 * @param {import('./hand.mjs').Sql} sql @param {string} dir
 * @param {{ id: string, matter: string, text: string, now?: Date, lang?: string, live?: boolean, talk?: Record<string, unknown> | null, words?: string | null }} said `words` — as they said it, when `text` is a retelling: what stands under the question; `live` — they wait in the chat this very minute; `talk` — the run of the secretary these words go to when there is nothing in them for the engine.
 *   `desk` — they were written in the planner's own chat: `{ model, effort }` they chose there.
 * @returns {Promise<{ id: string, again?: true, stopped?: boolean, erase?: string, text?: string, question?: string }>} `erase` (`erase.mjs`) — the words were about erasing the matter: whoever called says `text`
 */
export async function said(sql, dir, { id, matter, text, now = new Date(), lang = 'ru', live = false, talk = null, words = null, desk = null, again = false, change = false }) {
  const e = again ? null : await eraseHeard(sql, dir, { id, matter, text, now, lang })
  if (e) return { id, ...e }
  if (STOP.test(text)) return { id, stopped: true, ...(await stopMatter(sql, dir, matter, { id: `said:${id}`, text, now, lang })) }
  return keepFact(sql, dir, { id: `said:${id}`, kind: 'said', matter, data: { text: String(text).slice(0, 4000), ...(live ? { live: true } : {}), ...(talk ? { talk } : {}), ...(words ? { words: String(words).slice(0, 300) } : {}), ...(desk ? { desk } : {}), ...(again ? { again: true } : {}), ...(change ? { change: true } : {}) }, now })
}

/**
 * Something new the person said in the general chat (core step 1011-6): kept at once under the id the matter will have. 🔒 It is born by the thought and not before it: words that are nothing to
 * do bear nothing. @param {import('./hand.mjs').Sql} sql @param {string} dir
 * @param {{ id: string, text: string, title?: string, tg?: string | null, msg?: number | null, now?: Date, live?: boolean, line?: string | null, told?: string | null }} words `title` — what the router called it, `tg`, `msg` — whose chat and which message,
 *   `line` — the living line it invites them into the planner with (core step 1011-14); `told` — what an ordinary answer told them already, before they pressed «Запланировать». → { id, matter, again? }
 */
export async function planned(sql, dir, { id, text, title, tg = null, msg = null, now = new Date(), live = true, desk = null, line = null, told = null }) {
  const matter = newId(), r = await keepFact(sql, dir, { id: `new:${id}`, kind: 'new', matter, data: { text: String(text).slice(0, 4000), title: String(title || text).replace(/\s+/g, ' ').trim().slice(0, 200), tg, msg, ...(live ? { live: true } : {}), ...(desk ? { desk } : {}), ...(line ? { line: String(line).slice(0, 300) } : {}), ...(told ? { told: String(told).slice(0, 2000) } : {}) }, now })
  return r.again ? { ...r, matter: (await sql('SELECT matter FROM tg_facts WHERE id = ?', [r.id]))[0].matter } : { ...r, matter }
}

/** «Стоп»: nothing of this matter happens any more — its hours, its questions, the thoughts on their way, what is being done; what has gone out already is named. → { events, title, gone } */
export const stopMatter = (sql, dir, matter, { id, text = '', now = new Date(), lang = 'ru' } = {}) => inMatter(sql, dir, { id, kind: 'stop', matter, data: { text }, now }, async (h, file) => {
  if (!file) throw new Error('no such matter')
  const events = (await h.events(file.id)).filter((e) => LIVE.has(e.state)).length, gone = goneOut(await h.actions(file.id))
  for (const f of await sql("SELECT id FROM tg_facts WHERE matter = ? AND state = 'new' AND deeds IS NULL", [file.id])) h.alsoIs('facts', f.id, { state: 'done', why: 'stopped by the person' })
  if (!CLOSED.has(file.state)) {
    switchOff(h.plan, { thread: file.id, now })
    await stateIs(h, file, 'cancelled', text || wordsOf(lang).stop)
    await offPlaces(h, file, { why: 'cancelled' })
  }
  return { events, title: file.title, gone }
})

const ahead = (when, now) => Boolean(when) && !passed({ repeat: 'once', ...when }, now)
/** By whose clock an hour of the planner's form goes (core step 1036-7), as the calendar takes it. What code counted on their wall — a press, the shops after the first — is a moment; the head's hour goes by
 *  the zone it named beside it, by the clock of the place, else by theirs. An event that stands already: its own hour said again moves nothing, whichever of its two walls it is told by; another one is said by
 *  the clock the event goes by («перенеси на 12» of a London meeting). `own` — its entry. 🔒 Nobody confirmed their clock → NoClock, whatever the place: «завтра» was counted by the machine's day. */
function hourOf(e, had, own, lang) {
  if (!e.day || !e.at) return null
  const zone = personClock(), when = { start: e.day, time: e.at }, repeat = e.repeat ?? own?.repeat ?? 'once', its = own?.of ? { tz: own.said?.tz ?? own.tz, of: own.of } : null
  if (e.wall) return repeat === 'once' ? atMoment(momentAt(e.day, e.at, zone)) : when
  if (own && !e.zone && own.start === e.day && own.time === e.at) {
    if (its) return { start: own.said?.start ?? own.start, time: own.said?.time ?? own.time, ...its }
    if (own.at) return { ...when, at: own.at }
  }
  if (its && !e.zone && !e.place) return { ...when, ...its }
  return placeHour(when, { tz: e.zone, place: e.place ? e.spot ?? { name: e.place } : had?.place, repeat, zone, lang })
}
/** The point of a place the head named. A city of another clock is that city, and what the map finds near their home for a thing that goes by another clock is not the place they meant (1036-7). */
async function spotFor(io, e, zone) {
  if (cityAbroad(e.place, zone)) return null
  const s = await io.spot(e.place).catch(() => null), abroad = e.zone && (!zone || clash(e.zone, zone)), there = abroad && s && !s.id ? zoneAt(s) : null
  return there && clash(there, e.zone) ? null : s
}
/** What an event is, beside its hour. */
const fieldsOf = (e) => ({ day: e.day, not_before: e.not_before, not_after: e.not_after, asks: e.minutes && !(e.action && e.action.tool !== 'person') ? 1 : 0, ...(e.minutes ? { minutes: e.minutes } : {}), ...(e.what ? { what: e.what } : {}), ...(e.place ? { place: e.spot ?? { name: e.place } } : {}) })
/** A place as the calendar keeps it: which street it is on stays with the event. */
const bare = (p) => { if (!p) return p; const { address, ...place } = p; return place }

/** How long an event takes, on its row and on the calendar; null — nobody knows: no made-up end stands anywhere. */
function lastsIn(h, ev, minutes) {
  h.eventIs(ev, { minutes })
  const own = entryOf(h.plan, ev.entry)
  if (own && !isCheck(own)) { if (minutes) own.minutes = minutes; else delete own.minutes }
}

/** One event the planner named: the same one gets what is new of it, a new one is born; its hour, when it has one ahead, goes on the calendar. */
async function writeEvent(h, file, e, had, { branch = null, lang = 'ru' } = {}) {
  const own = entryOf(h.plan, had?.entry), at = hourOf(e, had, own, lang), hour = ahead(at, h.now) ? { at, minutes: e.minutes ?? had?.minutes, what: [e.what ?? had?.what].find((x) => !MIND.has(x)) ?? (e.what || had?.what ? 'desk' : undefined), place: bare(e.place ? e.spot ?? { name: e.place } : had?.place), wait: e.wait ?? (e.minutes ? null : had?.wait), ...(e.repeat ? { repeat: e.repeat } : {}) } : null, spot = had?.place ?? null
  let ev = had
  if (ev && hour && own && !passed(own, h.now)) { // it moves
    Object.assign(moveEntry(own, at, h.now), { ...(hour.minutes ? { minutes: hour.minutes } : {}), ...(hour.place ? { place: hour.place } : {}), ...(hour.repeat ? { repeat: hour.repeat } : {}) })
    delete own.timeless
    h.eventIs(ev, { ...ofEntry(own), state: 'open' })
  } else if (ev && !ev.lead && hour) { // a planned one gets its first hour, or another after the one that is over
    const { entry } = planStep(h.plan, file, { ...hour, text: ev.title }, { events: catalogOf(h.dir), now: h.now })
    entry.step = ev.id
    await h.mark(file, ev.id, { entry: entry.id, status: 'planned' })
    h.eventIs(ev, { ...ofEntry(entry), state: 'open' })
  } else if ((ev ? ev.lead : !leadOf(await h.events(file.id)))) {
    if (hour) await leadIn(h, file, { step: ev?.title ?? e.title, ...hour })
    else if (!ev) await lead(h, file, { step: e.title })
    ev = leadOf(await h.events(file.id))
  }
  // beside the one that leads; or the words of an event done before: it is another one now, `lead` makes none of them
  if (!ev) ev = eventById(await h.events(file.id), (await plannedIn(h, file, { kind: 'decided', text: e.title }, { hour })).id)
  const stands = hour ? entryOf(h.plan, ev.entry) : null // its day is the one on their wall: the evening of the fifth in London is the sixth in Vladivostok
  const more = { ...fieldsOf(e), ...(stands ? { day: stands.start } : {}), ...(branch ? { branch } : {}) }
  h.eventIs(ev, had ? Object.fromEntries(Object.entries(more).filter(([, v]) => v)) : more)
  if (spot?.address && ev.place?.name === spot.name) h.eventIs(ev, { place: spot })
  return ev
}

/** The hours that stand in these words: «в 17:00», «в 18», «at 5:30». Pure. */
export const hoursIn = (text) => [...String(text ?? '').matchAll(/(?<![\d:.])(?:(?:^|(?<=\s))(?:в|к|на|at|a las)\s+([01]?\d|2[0-3])(?![\d:.]|\s*(?:мин|час|дн|min|h|day))|([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d.]))/giu)].map(([, h, hh, mm]) => `${(h ?? hh).padStart(2, '0')}:${mm ?? '00'}`)

/** What follows from the person's words and the planner's form. Inside the hand. */
async function afterSaid(h, file, f, plan, { lang, about }) {
  // another model reads the same first words (`desk-door.mjs`): what the one before made of them and nobody answered yet gives way
  if (f.data.again) { if (plan?.events.length) for (const e of (await h.events(file.id)).filter((x) => LIVE.has(x.state) && !runs(h, x))) await over(h, file, e, 'cancelled') } else await h.record(file, { kind: 'said', text: f.data.text, source: { fact: f.id } })
  // «не трактора, а Фрактера»: what is planned already gets the right name before the head's events are laid beside it, or the same thing would stand twice (✗ 24 December, Roma's own meeting)
  const fix = f.data.again ? null : corrected(f.data.text), turned = fix ? await renameIn(h, file, fix) : null
  const open = (await h.questions(file.id))[0] ?? null, asked = open?.about?.event ?? null
  if (turned && !(plan?.events.length || plan?.finish || plan?.later || plan?.chooses)) return { road: 'plan', events: 0, renamed: true, held: open && about.present === 'live' ? await ask(h, file, { kind: open.kind, text: open.text, buttons: open.buttons, about: { ...open.about, lost: 'thanks' }, present: 'live' }).then(() => 'question') : await hold(h, file, { lang, present: about.present, except: f.id }) }
  if (!plan) { const w = wordsOf(lang); await ask(h, file, { kind: 'lost', present: about.present, text: w.lost(f.data.text.slice(0, 120))[0], buttons: w.lost('')[1] }); return { road: 'lost' } }
  // 4374: «часа два», «до трёх» under «how long» are read by code, whatever a head made of them
  if (open?.kind === 'long' && asked) {
    const ev = eventById(await h.events(file.id), asked), [m] = lengthsIn(f.data.text, { at: entryOf(h.plan, ev?.entry)?.time ?? null })
    if (ev && LIVE.has(ev.state) && m && f.data.text.length <= 60) {
      h.questionIs(open, { about: { ...open.about, byWords: true } })
      endQuestion(h, file, open, 'answered', f.data.words ?? f.data.text)
      lastsIn(h, ev, m)
      await h.record(file, { kind: 'decided', text: wordsOf(lang).longs(ev.title, lengthWord(m, lang)) })
      return { road: 'plan', events: 1, held: await hold(h, file, { lang, present: about.present, except: f.id }) }
    }
  }
  // their words take one of the ways that stand open
  const way = plan.chooses ? await wayNamed(h, file, plan.chooses) : null
  if (way) {
    if (open) endQuestion(h, file, open, 'answered', f.data.words ?? f.data.text)
    return { road: 'chose', held: await chosenIn(h, file, way.fork, way.value, { lang, words: f.data.text, present: about.present }) }
  }
  // 1011-11: their words name what stands on the keys of the planner's question, or the people to call
  const own = open && about.present === 'live' && (OWN.has(open.kind) || open.about?.anchors) ? open : null
  if (own) {
    // a shop was asked and they say near what to look: the same question again, its shops found there
    const by = plainNear(own, f.data.text, occasionOf(await h.events(file.id))?.title)
    if (by) { await askNear(h, file, own, by, { lang }); return { road: 'plan', events: 0, held: 'question' } }
    if (own.kind === 'here' && about.here?.as) { await askPoint(h, file, own, about.here.as, { lang }); return { road: 'plan', events: 0, held: 'question' } }
    const picked = plainPick(own, f.data.text) ?? (plan.picks ?? []).map((n) => optionsOf(own)[n - 1]?.id).filter((x) => x !== undefined), names = (plan.people ?? []).filter((n) => namedIn(n, f.data.text))
    const later = Boolean(plan.later) && !plan.events.length && !picked.length && !names.length
    if (await answerIn(h, file, own, { picked, names, later, place: about.here?.place ?? null, lang, said: f.data.text })) {
      // «у тебя есть эти координаты?» is asked and is answered
      if (own.kind === 'spot' && picked.includes('home') && f.data.text.includes('?')) await news(h, file, wordsOf(lang).homeKnown, { present: 'live' })
      return follow(h, file, f, { ...plan, later: false, ask: null, finish: false }, { lang, about, asked: own.about?.event ?? null, was: own })
    }
  }
  // a head asked «really then?» of an event that has its hour already (such a question names no event), and they let it stand: «оставить пятницу в 18»
  // 🔒 an hour that was said and stands nowhere is never let go in silence (✗ 24 December, Roma: «завтра в 17:00 … готовиться» was heard and written nowhere)
  const running = (await h.events(file.id)).filter((e) => runs(h, e)).flatMap((e) => { const s = entryOf(h.plan, e.entry); return [s?.time, s?.said?.time] }), missed = hoursIn(f.data.text).some((x) => !running.includes(x))
  // 1036-7: the same of «10:00 по Лондону или по твоему времени?»: «по моему» leaves the hour as it stands
  const stands = (open?.kind === 'when' || (open?.kind === 'which' && !open.about?.fork)) && !asked && !missed && about.present === 'live' && !plan.events.length && !plan.ask && !plan.later && (await h.events(file.id)).some((e) => runs(h, e))
  if (stands) { h.questionIs(open, { about: { ...open.about, byWords: true } }); endQuestion(h, file, open, 'answered', f.data.words ?? f.data.text); return { road: 'plan', events: 1, held: await hold(h, file, { lang, present: about.present, except: f.id }) } }
  // words that are nothing to do leave the matter as it was; in the planner's chat its question says it did not get them, for silence there reads as a break
  const nothing = !plan.events.length && !plan.ask && !plan.finish && !plan.later && !plan.home && !(plan.decided && open?.kind === 'decide')
  if (nothing && missed && about.present === 'live' && !open) { const [text, buttons] = wordsOf(lang).lost(f.data.text.slice(0, 120)); await ask(h, file, { kind: 'lost', present: 'live', text, buttons }); return { road: 'plan', events: 0, held: 'question' } }
  if (nothing) return open && f.data.desk && about.present === 'live' ? { road: 'plan', events: 0, held: await askSame(h, file, open, f.data.text).then(() => 'question') } : { road: 'plan', events: 0, held: await hold(h, file, { lang, present: about.present, except: f.id }) }
  // words after which the same thing is asked again are no answer: «что за странные адреса» chose no shop
  const heard = open && (own || plan.ask?.about === open.kind) && !plan.events.some((e) => (['where', 'spot'].includes(open.kind) ? e.place : open.kind === 'when' ? e.at : false))
  if (open) { if (!heard) h.questionIs(open, { about: { ...open.about, byWords: true } }); endQuestion(h, file, open, heard ? 'gone' : 'answered', heard ? AGAIN : f.data.words ?? f.data.text) }
  if (open?.kind === 'decide' && plan.decided) { const ev = eventById(await h.events(file.id), asked); if (ev && LIVE.has(ev.state)) await over(h, file, ev, 'done') }
  return follow(h, file, f, plan, { lang, about, asked: ['decide', 'guests', 'near', 'here'].includes(open?.kind) ? null : asked, was: open, turned })
}

/** The person said something new: a reminder is a line of the calendar, anything else a matter — born here, with their words in its talk. Nothing to do in them — nothing is born. */
async function afterNew(h, _none, f, plan, { lang, about }) {
  if (plan && !plan.events.length && !plan.ask && !plan.later) return { road: 'none' }
  const one = plan?.events.length === 1 && !plan.ask ? plan.events[0] : null
  if (one?.reminder && one.at && (!one.action || one.action.tool === 'person')) {
    // «напомни в 10 по Лондону»: today or tomorrow of London's wall (1036-7)
    const repeat = one.repeat ?? 'once', zone = personClock(), by = hourBy({ tz: one.zone, place: one.place ? one.spot ?? { name: one.place } : null, repeat, zone, lang }), today = wallAt(h.now.getTime(), by?.tz ?? zone).start
    const on = (day) => ({ start: day, time: one.at, ...by }), day = one.day ?? (ahead(on(today), h.now) ? today : dayOn(today, 1))
    if (ahead(on(day), h.now)) {
      const entry = newEntry(h.plan, { event: 'node-notice', name: one.title, message: one.title, ...on(day), repeat, ...(one.what ? { what: one.what } : {}) }, { events: catalogOf(h.dir), now: h.now })
      h.plan.schedules.push(entry)
      return { road: 'reminder', title: one.title, at: `${entry.start} ${entry.time}`, repeat: entry.repeat, ...(entry.of ? { hours: hourSaid(entry, { lang }) } : {}) }
    }
  }
  // 4381: like matters of before show the place, a head only when there are none; several places — the nearest of them, and the person is asked
  const file = await h.bear({ id: f.matter, project: about.place?.project ?? about.place?.ask?.[0]?.project ?? plan?.project ?? about.home, title: plan?.title ?? f.data.title })
  if (about.place?.ask) file.routes = about.place.ask
  h.message(file, { text: f.data.text, person: { tg: f.data.tg, msg: f.data.msg } })
  if (f.data.told) { h.message(file, { text: f.data.told }); await h.record(file, { kind: 'found', text: f.data.told, source: { fact: f.id } }) } // what they were told stays with the matter it became
  return { ...(await afterSaid(h, file, f, plan, { lang, about })), born: file.id, ...(about.place?.ask ? { routes: about.place.ask } : {}) }
}

/** A choice is made. → what holds the matter now */
async function chosenIn(h, file, fork, value, { lang, words = null, present }) {
  const w = wordsOf(lang), wins = await choose(h, file, fork, value, { words, why: w.chosenWhy })
  if (wins.length) await h.record(file, { kind: 'decided', text: w.chose(wins.map((b) => b.title).join(', ')), source: { fork: fork.id } })
  return hold(h, file, { lang, present })
}

/** The planner's form becomes events, their actions and a question. `asked` — the event the answered question was about; `branchOf` — the branch an event belongs to, when the fact is about one. */
async function follow(h, file, f, plan, { lang, about, asked = null, was = null, branchOf = null, turned = null }) {
  const live = (await h.events(file.id)).filter((e) => LIVE.has(e.state)), out = [], missing = new Set()
  let nobody = null
  if (plan.finish) {
    for (const e of live) await over(h, file, e, 'done')
  }
  for (const e of plan.events) {
    const branch = branchOf ? branchOf(e) : null, pool = branchOf ? live.filter((x) => (x.branch ?? null) === branch) : live
    const near = pool.find((x) => same(x.title, e.title)) ? null : (turned ? pool.find((x) => !out.includes(x) && alike(x.title, e.title)) : null) ?? null
    if (near) await callIt(h, file, near, e.title)
    const had = near ?? pool.find((x) => same(x.title, e.title)) ?? (plan.events.length === 1 ? eventById(pool, asked) ?? (pool.length === 1 && about.moves(e, pool[0]) ? pool[0] : null) : null)
    // 🔒 several shops were chosen for it: a head that names one of them again moves nothing (✗ 24 December, on the bench: both became Mercadona)
    const chosen = had?.place && e.place ? (await h.answers(file.id)).findLast((a) => a.kind === 'where' && a.about?.event === had.id && a.about.picked?.length > 1) : null
    if (chosen && placeAmong(chosen.about.picked.map((i) => chosen.about.places[i]), e.place)) { e.place = null; e.spot = null }
    const wasOn = had?.day ?? null
    const ev = await writeEvent(h, file, e, had, { branch, lang }), stands = entryOf(h.plan, ev.entry)
    out.push(ev)
    // 🔒 another day than the one said before is said aloud: a slip of the tongue is caught at once (✗ Roma, 24 December 2026, 4354: Saturday became Sunday in silence)
    if (wasOn && e.day && ev.day && ev.day !== wasOn && about.present) await news(h, file, wordsOf(lang).shifted(ev.title, dayWords(wasOn, ymd(h.now), lang), `${dayWords(ev.day, ymd(h.now), lang)}${e.at ? `, ${stands?.time ?? e.at}${placeMark(stands, lang)}` : ''}`), { present: about.present })
    if (e.action?.letter && !e.action.letter.to.length) nobody ??= ev
    else if (e.action) for (const a of await actIn(h, file, ev, e.action, { absent: about.absent })) { missing.add(a.input.by); await theirsNow(h, file, a, { lang, present: about.present }) }
  }
  if (about.present === 'live') for (const e of out) if (e.what === 'errand' && entryOf(h.plan, e.entry)) await restOfShops(h, file, e)
  if (plan.later) { await keepHour(h, file); return { road: 'plan', later: true, events: out.length, written: out, missing: [...missing], held: 'check' } }
  // in the talk with the planner code asks, in its own order: the head's words give only the kind of place («супермаркет») and the names it was told
  const ordered = about.present === 'live' && (!plan.ask || ['where', 'when', 'whom'].includes(plan.ask.about)) && !nobody && !missing.size ? await askInOrder(h, file, { lang, find: plan.ask?.find ?? was?.about?.find ?? null, names: plan.ask?.about === 'where' && plan.ask.options.length ? plan.ask.options : was?.about?.names ?? [], own: plan.ask?.about === 'where' && !plan.ask.find ? plan.ask.text : null, lost: !out.length && OWN.has(was?.kind) && !plan.home && !plan.finish ? was.kind : null }) : null
  if (ordered) { /* asked */ } else if (plan.ask) {
    const waits = (plan.ask.about === 'where' && out.find((e) => !e.place)) || out.find((e) => !entryOf(h.plan, e.entry)) || (out.length ? null : eventById(await h.events(file.id), asked))
    // the same thing asked again is about the same kind of place, whether the head repeats it or not
    const find = plan.ask.find ?? (plan.ask.about === 'where' && was?.kind === 'where' && waits?.id === asked ? was.about?.find : null)
    await ask(h, file, { kind: plan.ask.about, present: about.present, text: plan.ask.text, buttons: [...plan.ask.options.map((o) => ['say', o]), ['words', wordsOf(lang).words]], about: waits ? { event: waits.id, ...(find ? { find } : {}), ...(plan.ask.about === 'where' && plan.ask.options.length ? { names: plan.ask.options } : {}) } : null })
  } else if (nobody) { const [text, buttons] = wordsOf(lang).whom(); await ask(h, file, { kind: 'whom', present: about.present, text, buttons, about: { event: nobody.id } }) }
  return { road: 'plan', events: out.length, written: out, missing: [...missing], held: await hold(h, file, { lang, present: about.present, except: f.id }) }
}

/** Several shops were chosen for one errand: the first has its hour, the others follow it one by one, a road between them. */
async function restOfShops(h, file, first) {
  const q = (await h.answers(file.id)).findLast((a) => a.kind === 'where' && a.about?.event === first.id && a.about.picked?.length > 1), s = q && entryOf(h.plan, first.entry)
  if (!s) return
  const places = q.about.picked.map((i) => q.about.places[i]), minutes = q.about.shared ?? shareOf(first.minutes, places.length), names = (p) => `${first.title}: ${p.name}`
  if (!q.about.shared) h.alsoIs('questions', q.id, { about: { ...q.about, shared: minutes } })
  s.minutes = minutes
  h.eventIs(first, { minutes })
  let from = first.place ?? places[0]
  const [y, mo, d] = s.start.split('-').map(Number), [hh, mi] = s.time.split(':').map(Number), at = new Date(y, mo - 1, d, hh, mi)
  for (const p of places.slice(1)) {
    at.setMinutes(at.getMinutes() + minutes + roadMinutes(from, p) + SPARE)
    const had = (await h.events(file.id)).find((e) => LIVE.has(e.state) && same(e.title, names(p))) ?? null
    await writeEvent(h, file, { title: names(p), what: 'errand', day: ymd(at), at: `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`, not_before: null, not_after: null, minutes, place: p.name, spot: { name: p.name, lat: p.lat, lon: p.lon, ...(p.address ? { address: p.address } : {}) }, wall: true }, had)
    from = p
  }
}

/** What a tool brought, or nobody answered in the days given. The action and its event are over, the person hears it, and what comes next is thought over — or, when it brought several ways, is theirs to choose. */
async function afterAct(h, file, f, plan, { lang, about }) {
  const a = (await h.actions(file.id)).find((x) => x.id === f.data.action), w = wordsOf(lang), late = f.kind === 'late'
  if (!a || !LIVE_ACTION.has(a.state) || a.state === 'stopping') return { road: 'none' }
  // «nobody answered» is said with the hour the box was last read (Roma, 2026-12-24, Telegram 4167)
  const seen = f.data.looked ? new Date(f.data.looked * 1000) : null, hourOfLook = seen && `${String(seen.getHours()).padStart(2, '0')}:${String(seen.getMinutes()).padStart(2, '0')}`
  const r = f.data.result ?? {}, all = await h.actions(file.id), ev = eventById(await h.events(file.id), a.event), list = a.gives === 'branches' ? r.list ?? [] : []
  if (many(all, a)) { // several were asked: what they answered one by one is there already, or somebody is still waited for
    const others = all.some((x) => x !== a && x.event === a.event && ['draft', 'ready', 'starting', 'running'].includes(x.state)), heard = heardOf(all, a).length
    if (heard || others) { ended(h, a, r); if (!others) await waitOver(h, file, a); return { road: 'ways', held: await hold(h, file, { lang, present: about.present, except: f.id }) } }
  }
  ended(h, a, r)
  h.actionIs(a, { why: late ? 'nobody answered' : null })
  await h.record(file, { kind: 'found', text: late ? w.silent(a.goal, hourOfLook) : [`${a.goal}: ${r.text ?? ''}`.replace(/: $/, ''), ...list.map((x) => `• ${wayLine(x)}`)].join('\n').slice(0, 4000), source: { action: a.id, ...(r.artifact ? { artifact: r.artifact } : {}) } })
  if (ev && LIVE.has(ev.state)) await over(h, file, ev, 'done')
  if (list.length) {
    const ways = []
    for (const x of list) { const to = addressOf(x.party); if (to) await meet(h, to, { source: 'page', name: x.title }); ways.push({ title: x.title, address: to ? addressId(to) : null, party: to?.address ?? null, offer: { price: x.price, when: x.when, url: x.url } }) }
    await forkIn(h, file, a, w.ways(a.goal, Math.min(ways.length, 8)), ways)
    return { road: 'ways', held: await hold(h, file, { lang, present: about.present, except: f.id }) }
  }
  // a letter that asked for nothing was sent by their own press: «sent» is no news
  if (late || a.gives !== 'none' || !TOOLS[a.tool]?.yes) await news(h, file, late ? w.silent(a.goal, hourOfLook) : w.ready(a.goal, r.text), { present: about.present })
  return follow(h, file, f, plan ?? { events: [], ask: null, finish: false }, { lang, about })
}

/** The person chose, somebody answered, nobody took it, a way was closed on somebody: what the planner made of it goes into the right branch, and everybody who counts on us is written to. */
async function afterWay(h, file, f, plan, { lang, about }) {
  const w = wordsOf(lang), all = await h.branches(file.id), b = byId(all, f.data.branch), opts = { lang, present: about.present, except: f.id }
  if (f.kind === 'chosen' && (!b || dead(all, b.id))) { // another choice was made meanwhile: those who lost still wait for a word
    const left = (f.data.tell ?? []).filter((id) => dead(all, id))
    if (left.length) h.later(file, { kind: 'taken-back', data: { branches: left } })
    return { road: 'none', held: await hold(h, file, opts) }
  }
  const fork = b && byId(await h.forks(file.id), b.fork), up = fork?.branch ?? b?.parent ?? null
  const must = mustTell(f, all).filter((m) => m.yes || dead(all, m.id)), no = new Set(must.filter((m) => !m.yes).map((m) => m.address)), yes = new Set(must.filter((m) => m.yes).map((m) => m.address))
  // it could not be thought over: what they said themselves is the event
  const made = plan ?? { ask: null, events: f.kind === 'chosen' ? [{ title: `${b.title}: ${fork.goal}`.slice(0, 200), what: 'wait', day: b.offer?.day ?? null, at: b.offer?.at ?? null, not_before: null, not_after: null, minutes: 60, place: null }] : [] }
  const events = []
  for (const e of made.events) {
    const to = (e.action?.letter?.to ?? []).map(addressOf).filter(Boolean).map(addressId), mixed = to.some((x) => no.has(x)) && to.some((x) => yes.has(x)), letter = e.action?.letter && !mixed
    // a letter goes now, the visit it speaks of has its own hour: they are two events; the day of the letter itself is no visit
    const visit = Boolean(e.day && e.at) && e.what !== 'mail'
    if (letter) events.push({ title: visit ? e.action.goal : e.title, what: 'mail', day: null, at: null, not_before: null, not_after: null, minutes: null, place: null, action: e.action, lost: to.every((x) => no.has(x)) })
    if ((!e.action?.letter || visit) && f.kind !== 'taken-back') { const { action, ...rest } = e; events.push({ ...rest, ...(action && !action.letter ? { action } : {}) }) }
  }
  const at = f.kind === 'taken-back' ? null : f.data.branch ?? (await h.actions(file.id)).find((x) => x.id === f.data.action)?.branch ?? null
  const branchOf = (e) => (f.kind === 'taken-back' ? byId(all, f.data.branches[0])?.parent ?? null : e.lost ? up : at)
  const left = untold({ events }, must)
  if (left.length) await news(h, file, w.tellSelf(left.map((m) => m.title).join(', ')), { present: about.present })
  if (f.kind === 'chosen') h.sideIs(b, { told: 'yes' })
  const r = await follow(h, file, f, { events, ask: made.ask, finish: false }, { lang, about, branchOf })
  const visit = f.kind === 'chosen' ? r.written.find((e, i) => !events[i].action?.letter) : null
  if (visit) h.sideIs(b, { visit: visit.id })
  return { ...r, written: undefined }
}

/** A hand past the engine — the person's on the screen of the talk, the agent's command — closed or opened a branch: what stands in it follows, and the matter is held. A matter whose
 *  talk the engine never forked is left as it is. → what holds it, or null */
export const branchMoved = (sql, dir, matter, { lang = 'ru', now = new Date() } = {}) => sql('SELECT id FROM tg_forks WHERE matter = ? LIMIT 1', [matter]).then((rows) => (rows.length
  ? inMatter(sql, dir, { kind: 'branch', matter, now }, async (h, file) => ({ held: file ? await hold(h, file, { lang, present: true }) : null })) : { held: null }))

/** The person pressed under a question. The second press finds it answered. `value` — a button's own; `words` and `say` come as `said`. → { ok, held? } */
export const pressed = (sql, dir, { question, value, now = new Date(), lang = 'ru' }) => sql('SELECT matter FROM tg_questions WHERE id = ?', [question]).then(([row]) => {
  if (!row) return { ok: false, why: 'gone' }
  return inMatter(sql, dir, { id: `press:${question}`, kind: 'press', matter: row.matter, data: { question, value }, now }, (h, file) => pressIn(h, file, { question, value, lang }))
})
/** The same inside a fact. */
export async function pressIn(h, file, { question, value, lang }) {
  const q = file && (await h.questions(file.id)).find((x) => x.id === question), w = wordsOf(lang)
  if (!q) return { ok: false, why: 'answered' }
  const ev = eventById(await h.events(file.id), q.about?.event), present = q.live ? 'live' : true
  const [, day, at] = /^at:(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(value) ?? [], spot = q.kind === 'where' ? q.about?.places?.[/^place:(\d)$/.exec(value)?.[1]] ?? null : null
  // a throw keeps nothing: the window shows the hours that are left
  if (day && !ahead({ start: day, time: at }, h.now)) throw new Error('past')
  endQuestion(h, file, q, 'answered', value)
  if (q.kind === 'which' && q.about?.fork) {
    const fork = byId(await h.forks(file.id), q.about.fork)
    return { ok: true, held: await chosenIn(h, file, fork, value, { lang, present: true }) }
  }
  if (q.kind === 'done' && ev) {
    await h.record(file, { kind: 'decided', text: (value === 'yes' ? w.did : w.not)(ev.title) })
    if (value === 'yes') await over(h, file, ev, 'done')
    else h.eventIs(ev, { state: 'open', entry: null })
  }
  if (q.kind === 'when' && ev && day) {
    await h.record(file, { kind: 'decided', text: w.hour(ev.title, `${day} ${at}`) })
    await writeEvent(h, file, { title: ev.title, what: ev.what, day, at, not_before: null, not_after: null, minutes: ev.minutes ?? usualOf(ev.what) ?? null, place: null, wall: true }, ev, { lang })
    if (q.live) await restOfShops(h, file, ev)
  }
  if (q.kind === 'route' && q.buttons.some(([v]) => v === value)) {
    h.matterIs(file, { project: value })
    for (const s of h.plan.schedules) if (s.thread === file.id && s.project) s.project = value
  }
  if (q.kind === 'long' && ev) {
    const m = Number(/^min:(\d{1,4})$/.exec(value)?.[1] ?? 0) || null
    lastsIn(h, ev, m)
    if (m) await h.record(file, { kind: 'decided', text: w.longs(ev.title, lengthWord(m, lang)) })
  }
  if (spot && ev) {
    await h.record(file, { kind: 'decided', text: w.spot(ev.title, spot.name) })
    h.eventIs(ev, { place: spot })
    const own = entryOf(h.plan, ev.entry)
    if (own) own.place = bare(spot)
    await settleIn(h, file, ev, spot, { lang, present })
  }
  if (q.kind === 'permit') {
    for (const { id } of q.about?.actions ?? []) { const a = (await h.actions(file.id)).find((x) => x.id === id && x.state === 'draft'); if (a) await h.record(file, { kind: 'decided', text: value === 'yes' ? w.send(a.goal) : w.unsent(a.goal) }) }
    for (const id of await permitIn(h, file, q.about, value === 'yes')) { const e = eventById(await h.events(file.id), id); if (e && LIVE.has(e.state)) await over(h, file, e, 'cancelled') }
  }
  if (q.kind === 'failed') {
    const a = (await h.actions(file.id)).find((x) => x.id === q.about?.action)
    if (a?.state === 'failed' && ev && LIVE.has(ev.state)) h.actionIs(a, { ...(value === 'again' ? { round: a.round + 1 } : { tool: 'person', input: { ...a.input, by: a.tool } }), state: 'ready', fails: 0, look_at: null, until: null, ended_at: null })
  }
  if (q.kind === 'close' && value === 'yes') { switchOff(h.plan, { thread: file.id, now: h.now }); await stateIs(h, file, 'done', w.closed); await offPlaces(h, file, { why: 'done' }) }
  if (q.kind === 'cap' && value === 'yes') for (const f of await h.sql("SELECT id FROM tg_facts WHERE matter = ? AND state = 'new' AND deeds IS NULL", [file.id])) h.alsoIs('facts', f.id, { held: null })
  // «Позже», «Подбери сам», «Ещё нет»: the matter's own check holds it, nobody is asked twice in a row
  if ((['later', 'any'].includes(value) && q.kind !== 'long') || (q.kind === 'close' && value === 'no') || q.kind === 'cap') { if (q.live && value !== 'yes') await cardOf(h, file, 'check'); return { ok: true, held: 'check' } }
  const held = await hold(h, file, { lang, present })
  if (q.live && ['where', 'when', 'decide', 'long', 'route'].includes(q.kind)) await cardOf(h, file, held)
  return { ok: true, held }
}

/** The mailbox is there: every letter that only waited for it goes on by itself — its text has the person's yes already, one word changed would ask them again. → how many */
export async function boxCame(sql, dir, { now = new Date(), lang = 'ru' } = {}) {
  let n = 0
  for (const q of await sql("SELECT id, about FROM tg_questions WHERE state = 'open' AND kind = 'failed' AND about LIKE '%\"needs\":\"box\"%'", [])) if ((await pressed(sql, dir, { question: q.id, value: 'again', now, lang })).ok) n += 1
  return n
}

/** How many thoughts this matter may still have today. */
async function left(sql, matter, now) {
  const from = unix(dayStart(now)), n = async (q) => Number((await sql(q, [matter, from]))[0]?.n ?? 0)
  const spent = await n('SELECT COUNT(*) AS n FROM tg_facts WHERE matter = ? AND at >= ? AND thought IS NOT NULL')
  return { spent, left: CAP * (1 + await n("SELECT COUNT(*) AS n FROM tg_questions WHERE matter = ? AND done_at >= ? AND kind = 'cap' AND answer = 'yes'")) - spent }
}

/** Nobody is asked two things at once: another matter's question waits so long for the answer to this one. */
const ONE_AT_A_TIME = 15 * 60
/** Said first, marked after: a stop between shows one twice, never none. */
const shownNow = (sql, dir, now, list) => tell(sql, dir, { kind: 'shown', now }, (h) => { for (const { q, about } of list) h.alsoIs('questions', q.id, { shown: unix(now), ...(about ? { about } : {}), ...(q.state === 'news' ? { state: 'said', done_at: unix(now) } : {}) }) })

/** What belongs to a talk that goes on (core step 1011-6): one message for a matter — the news, then its question with the choices the code found — or, when nothing is asked, its one card. → shown, and those
 *  that could not go this way */
async function showLive(sql, dir, io, now, rows) {
  const by = new Map(), left = []
  let n = 0
  for (const x of rows) by.set(x.file.id, [...(by.get(x.file.id) ?? []), x])
  let busy = (await sql("SELECT matter FROM tg_questions WHERE state = 'open' AND live = 1 AND shown > ? LIMIT 1", [unix(now) - ONE_AT_A_TIME]))[0]?.matter ?? null
  // the plan they have just answered goes on before another one is opened
  const talk = (await sql("SELECT matter FROM tg_questions WHERE live = 1 AND state = 'answered' AND done_at > ? ORDER BY done_at DESC, rowid DESC LIMIT 1", [unix(now) - ONE_AT_A_TIME]))[0]?.matter
  for (const [matter, list] of [...by].sort(([a], [b]) => Number(b === talk) - Number(a === talk))) {
    const file = list[0].file, asked = list.find((x) => x.q.state === 'open'), told = list.filter((x) => x.q.kind === 'news').map((x) => x.q.text), card = list.filter((x) => x.q.kind === 'card')
    if (asked && busy && busy !== matter) { await giveQuestions(sql, dir, list.map((x) => x.q.id), unix(now)); continue }
    if (asked) {
      const c = await io.choices?.(asked.q, file)
      if (c) { await tell(sql, dir, { kind: 'choices', now }, (h) => h.alsoIs('questions', asked.q.id, c)); Object.assign(asked.q, c) }
      asked.about = { ...asked.q.about, said: [...told, asked.q.text].join('\n') }
    }
    const r = asked || !card.length ? await io.tell({ file, q: asked?.q ?? null, text: [...told, ...(asked ? [asked.q.text] : [])].join('\n') }) : await io.card(file, { told })
    if (!r?.ok) { left.push(...list.filter((x) => x.q.kind !== 'card')); await giveQuestions(sql, dir, card.map((x) => x.q.id), unix(now) + 60); continue }
    if (asked) busy = matter
    await shownNow(sql, dir, now, list)
    n += list.length
  }
  return { n, left }
}

/** The questions whose minute came and nobody saw yet, together. `live` — only those of a talk that goes on. → how many */
async function show(sql, dir, io, now, live) {
  const list = []
  for (const q of await takeQuestions(sql, dir, now, { live })) list.push({ q, file: await getThread(sql, q.matter) })
  const there = list.filter((x) => x.file), own = io.tell ? there.filter((x) => x.q.live) : []
  const { n, left } = own.length ? await showLive(sql, dir, io, now, own) : { n: 0, left: [] }
  const rest = [...there.filter((x) => !own.includes(x)), ...left].filter((x) => x.q.kind !== 'card')
  if (!rest.length) return n
  // the news of a matter and its question are one line
  const lines = [...new Map(rest.map((x) => [x.file.id, rest.filter((y) => y.file.id === x.file.id)])).values()].map((of) => { const top = of.find((x) => x.q.state === 'open') ?? of[0]; return { file: top.file, q: { ...top.q, text: [...of.filter((x) => x !== top), top].map((x) => x.q.text).join('\n') } } })
  if (!io.say || !(await io.say(lines))?.ok) { await giveQuestions(sql, dir, rest.map((x) => x.q.id), unix(now)); return n }
  await shownNow(sql, dir, now, rest)
  return n + rest.length
}

/** A question of the talk that is answered: its message says what came of it and holds no button any more. */
async function tidy(sql, dir, io, now) {
  if (!io.close) return
  const rows = (await sql("SELECT * FROM tg_questions WHERE live = 1 AND shown > 0 AND tidy = 0 AND state IN ('answered', 'gone') ORDER BY done_at, rowid LIMIT 8", [])).map(questionRow)
  const done = []
  for (const q of rows) { try { await io.close(q); done.push(q) } catch (e) { console.error(`[engine] the answer of ${q.id} is said at the next turn: ${String(e?.message ?? e).slice(0, 160)}`) } }
  if (done.length) await tell(sql, dir, { kind: 'tidy', now }, (h) => { for (const q of done) h.alsoIs('questions', q.id, { tidy: 1 }) })
}

/**
 * The loop's one turn: everything that may be thought over now, then every question whose minute came.
 * @param {{ think: (pack: string, input: string) => Promise<any>, run: (matter: any, text: string) => Promise<{ ok: boolean }>, say: (list: any[]) => Promise<{ ok: boolean }>, lang?: string, clock?: () => Date, about?: string,
 *   tools?: ReturnType<typeof import('./tools.mjs').instruments>, need?: (tool: string, goal: string) => Promise<unknown> }} io
 *   run — today's road, a run of the matter's executor, where the core has no such door, or for words that were only talk
 *   1011-6, the talk that goes on (`live.mjs`): tell — a question with its own buttons, choices — what stands on them, card — the end, close — an answered one, spot — a place's point, tree — where a matter may live
 * @param {{ live?: boolean }} [q] live — only what the person who has just spoken waits for: the thoughts and the questions of their talk; the instruments and the rest are the minute's
 * @returns {Promise<{ thought: number, waits: number, acts: number, shown: number }>}
 */
export async function work(sql, dir, io, { live = false } = {}) {
  const out = { thought: 0, waits: 0, acts: 0, shown: 0 }
  for (let i = 0; i < 10; i++) { // what a tool brought is thought over in the same turn, what was thought up begins in it
    await think(sql, dir, io, out)
    if (live) break
    const moved = await turnActions(sql, dir, io)
    out.acts += moved
    if (!moved) break
  }
  const now = (io.clock ?? (() => new Date()))()
  await tidy(sql, dir, io, now)
  out.shown = await show(sql, dir, io, now, live)
  return out
}

/** What is thought over after which fact: the planner — what comes next; a letter is read first. */
const CLOCK = 'clock'
/** 1036-4: the person has confirmed their clock — the words that named an hour are thought over now, not in a minute. → how many waited */
export const clockCame = (sql, dir) => freeFacts(sql, dir, CLOCK)
const AFTER = { new: afterNew, said: afterSaid, job: afterAct, late: afterAct, chosen: afterWay, 'taken-back': afterWay, answer: afterWay, nobody: afterWay }
async function think(sql, dir, io, out) {
  const clock = io.clock ?? (() => new Date()), lang = io.lang ?? 'ru'
  for (let i = 0; i < 80; i++) {
    const now = clock(), f = await takeFact(sql, dir, now)
    if (!f) break
    // 🔒 1036-3: an hour was named and nobody has confirmed whose clock it is by, or they are asked whether they have moved (1036-6). The words wait whole, their question is `io.askClock`'s; once the clock is known they are thought over
    // anew: «завтра» was counted by the machine's day
    if (f.why === CLOCK && !clockSure()) { out.waits += 1; await holdFact(sql, dir, f.id, { until: unix(now) + 60, tries: f.tries, why: CLOCK }); continue }
    if (f.why === CLOCK) f.thought = null
    const letter = f.kind === 'reply', born = f.kind === 'new', file = nodeOf((await sql('SELECT * FROM tg_nodes WHERE id = ?', [f.matter]))[0]) ?? (born ? { id: f.matter, title: f.data.title, state: 'new' } : null), tree = born ? await io.tree?.() ?? [] : []
    if (!(letter || AFTER[f.kind]) || !file || (CLOSED.has(file.state) && !letter)) { await settleFact(sql, dir, f, () => ({ road: 'none' }), now); continue }
    const own = f.kind === 'said' || born, here = own && (f.why === CLOCK || now - f.at * 1000 < 15 * 60_000), present = own ? here && (f.data.live ? 'live' : true) : awake(now), wait = (s, why, tries = f.tries) => { out.waits += 1; return holdFact(sql, dir, f.id, { until: unix(now) + s, tries, why }) }
    const acts = own ? [] : (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [f.matter])).map(actionRow), act = acts.find((a) => a.id === f.data.action) ?? null
    const settle = (plan, road) => settled(plan, road).catch(async (e) => {
      if (e?.code !== 'clock') throw e
      await wait(60, CLOCK)
      if (f.why !== CLOCK) await io.askClock?.(f)
      return null
    })
    const settled = async (plan, road) => {
      const absent = plan && !letter ? await absentOf(io.tools, plan) : new Set()
      if (io.spot && !letter && plan?.events.some((e) => e.place && !e.spot)) { const near = await namedPlaces(sql, f.matter), zone = sureZone(); for (const e of plan.events) if (e.place && !e.spot) e.spot = placeAmong(near, e.place) ?? await spotFor(io, e, zone) }
      const place = born && plan && !road ? await io.place?.(plan.title ?? f.data.title, tree).catch(() => null) ?? null : null
      const lives = own && plan?.home && io.home ? await io.home(plan.home, file).catch(() => null) : null
      const stood = f.kind === 'said' && f.data.live ? questionRow((await sql("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open' AND live = 1 AND kind = 'here' LIMIT 1", [f.matter]))[0]) : null
      const spoken = stood && plan && !plan.home ? await hereSaid({ sql, dir, lang, now }, stood, { text: f.data.text, picked: plainPick(stood, f.data.text) ?? (plan.picks ?? []).map((n) => optionsOf(stood)[n - 1]?.id).filter(Boolean), bare: !plan.events.length && !plan.ask && !plan.later && !plan.finish }) : null
      const r = await settleFact(sql, dir, f, async (h) => {
        const m = await h.file(f.matter)
        const r = road ?? await (letter ? afterReply(h, m, f, plan, { lang, present }) : AFTER[f.kind](h, m, f, plan, { lang, about: { present, absent, here: spoken, place, home: homeOf(tree), moves: (e, x) => Boolean(e.day && e.at) && Boolean(x.entry || x.day) } }))
        if (lives) { const w = wordsOf(lang), m2 = m ?? (r.born ? await h.file(r.born) : null); if (m2) await news(h, m2, (lives.kept ? w.homeIs : w.homeLost)(lives.name), { present }) }
        if (present === 'live' && (r.events || r.later || r.born)) await cardOf(h, m ?? await h.file(r.born), r.held)
        return r
      }, now)
      // the planner's own chat always hears something: a reminder's line, or that there was nothing to plan
      if (f.data.desk && r && !r.again && ['none', 'reminder', 'face'].includes(r.road) && !r.born) await io.plain?.(f.id, r.road === 'reminder' ? io.reminded(r) : null, f.data.desk.on)
      else if (f.data.desk && r && !r.again && r.road === 'plan' && !r.events && !r.later && !r.born && r.held !== 'question') await io.plain?.(f.id, null, f.data.desk.on)
      // 1036-4: said in the bot, it waited (the clock, a limit) and whoever heard it is gone: its line comes by itself
      else if (!f.data.desk && f.why && r?.road === 'reminder' && !r.again) await io.receipt?.(f, io.reminded(r))
      for (const tool of r?.missing ?? []) await needOnce(sql, dir, io, tool, now)
      return r
    }
    let plan = f.thought, plain = false
    // «Дома и там, где барбекю»: words this plain need no head
    if (!plan && f.kind === 'said' && f.data.live) { const q = questionRow((await sql("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open' AND live = 1 LIMIT 1", [f.matter]))[0]); if (q && ((q.kind === 'long' && f.data.text.length <= 60 && lengthsIn(f.data.text, { at: '12:00' }).length > 0) || (!(q.kind === 'here' && f.data.text.length > 40) && plainPick(q, f.data.text)) || plainNear(q, f.data.text, occasionOf(await sql("SELECT * FROM tg_events WHERE matter = ? AND state = 'open' ORDER BY created_at, rowid", [f.matter]))?.title))) { plan = { events: [], ask: null, finish: false }; plain = true } }
    // several ways are the person's to choose, and a letter that asks nothing needs no thought: only what an answer or a page changes does
    if (['job', 'late'].includes(f.kind) && (!act || (f.kind === 'job' && (act.gives === 'none' || (act.gives === 'branches' && f.data.result?.list?.length))) || (many(acts, act) && heardOf(acts, act).length))) { if (await settle(null)) out.thought += 1; continue }
    if (!plan) {
      const may = await left(sql, f.matter, now)
      if (may.left <= 0) {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8)
        await holdFact(sql, dir, f.id, { until: unix(tomorrow), tries: f.tries, why: 'the day\'s cap of this matter' })
        await inMatter(sql, dir, { id: `cap:${f.matter}:${dayStart(now).toDateString()}:${may.spent}`, kind: 'cap', matter: f.matter, now }, async (h, m) => { const [text, buttons] = wordsOf(lang).cap(may.spent); await ask(h, m, { kind: 'cap', text, buttons, present }) })
        out.waits += 1
        continue
      }
      const ways = letter ? null : await waysOf(sql, f.matter)
      const r = await (letter ? io.think('reader', letterInput(f, now, io.about)) : io.think('planner', await inputOf(sql, dir, file, f, now, { about: io.about, act, acts, ways, tree: born ? tree : null }), f.data.desk))
      if (!r.ok && r.byRun && !own) { await settle(null); continue }
      if (!r.ok && r.byRun && born) { await settle(null, { road: 'face' }); continue } // no such door: nothing is born, the face hears these words as before
      if (!r.ok && r.byRun) { if ((await io.run(file, f.data.text, f.data.talk))?.ok) await settle(null, { road: 'run' }); else await wait(60, r.reason); continue }
      if (!r.ok && r.reason === 'limit') { await wait(Math.max(60, Math.ceil(((r.until ?? 0) - now.getTime()) / 1000)), 'limit'); continue }
      if (!r.ok && ['busy', 'memory'].includes(r.reason)) { await wait(60, r.reason); continue }
      plan = !r.ok ? null : letter ? soundLetter(r.decision, f.data.text, cameOn(f, now)) : soundPlan(r.decision, { known: await knownAddresses(sql, f.matter, own ? f.data.text : ''), tree })
      // 🔒 whoever wrote to us is told: a plan that forgot somebody is asked for again
      const forgot = plan && ways?.all.length && ['chosen', 'taken-back'].includes(f.kind) && untold(plan, mustTell(f, ways.all)).length, last = f.tries + 1 >= TRIES
      if ((!plan || forgot) && !last) { await wait(60 * 2 ** f.tries, forgot ? 'somebody is not told' : r.ok ? 'not in the form' : r.reason, f.tries + 1); continue }
      if (plan) await keepThought(sql, dir, f.id, plan)
    }
    // in the chat of a day they begin something else while a question of this matter stands open: it is a plan of its own, and the question waits where it stood
    if (f.kind === 'said' && plan?.other && f.data.desk && !f.data.change && !f.data.again) { await planned(sql, dir, { id: `of:${f.id}`, text: f.data.text, tg: await whoOf(sql, f.matter), now, desk: f.data.desk }); if (await settle(plan, { road: 'other' })) out.thought += 1; continue }
    // nothing in the words for the engine: they were talk, and the secretary answers them
    // (what code read as the answer to a question is no talk: «1 час» said in the bot went to the secretary, and the question stood unanswered)
    if (f.data.talk && !plain && plan && !plan.events.length && !plan.ask && !plan.finish && !plan.later && !plan.chooses) { if ((await io.run(file, f.data.text, f.data.talk))?.ok) await settle(null, { road: 'talk' }); else await wait(60, 'the secretary did not start'); continue }
    if (await settle(plan)) out.thought += 1
  }
}

/** 🔒 The places this matter has named already — the shops that were offered, the places of its events: a name said again is that very place, never another one of the map
 *  (✗ 24 December, on the bench: «в первом» gave the quarter Fañabe instead of the shop «Fanabe» that stood on the key). */
async function namedPlaces(sql, matter) {
  const read = (v) => { try { return JSON.parse(v ?? 'null') } catch { return null } }
  const offered = (await sql("SELECT about FROM tg_questions WHERE matter = ? AND kind = 'where' ORDER BY rowid DESC LIMIT 6", [matter])).flatMap((q) => (read(q.about)?.places ?? []).map(placeOf)), of = (await sql('SELECT place FROM tg_events WHERE matter = ? AND place IS NOT NULL', [matter])).map((e) => read(e.place))
  return [...offered, ...of].filter((p) => p?.name && Number.isFinite(p.lat))
}
/** The known place these words name; several of them in one line («Fanabe, Mercadona», as the matter's own record says it) — the first: the others have events of their own (`restOfShops`). Pure. */
export function placeAmong(known, words) {
  const one = (w) => known.find((p) => same(p.name, w)), whole = one(words)
  if (whole) return whole
  const parts = String(words).split(/\s*[,;+]\s*|\s+(?:и|and|y)\s+/u).filter(Boolean)
  return parts.length > 1 && parts.every(one) ? one(parts[0]) : null
}
/** Whose matter it is: by the words it was born of. */
async function whoOf(sql, matter) { try { return JSON.parse((await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [matter]))[0]?.data ?? '{}').tg ?? null } catch { return null } }

/** Where a matter lives when nobody could name its place: among the things of now. */
const homeOf = (tree) => (tree.includes('focus/current') ? 'focus/current' : tree[0] ?? 'focus/current')

/** The forks and the branches of a matter, read beside the hand. */
async function waysOf(sql, matter) {
  const forks = await sql('SELECT * FROM tg_forks WHERE matter = ? ORDER BY created_at, rowid', [matter])
  return { forks, all: forks.length ? await readBranches(sql, matter) : [] }
}

/** An instrument a matter asked for and this node does not have: the node keeps one need of it, once. */
async function needOnce(sql, dir, io, tool, now) {
  if (!io.need || (await happened(sql, `need:${tool}`))) return
  const kept = await io.need(tool).catch(() => null)
  if (kept?.ok) await tell(sql, dir, { id: `need:${tool}`, kind: 'need', data: { tool }, now }, () => ({}))
}

const EARLIER_MS = 600_000
async function inputOf(sql, dir, file, f, now, { about, act, acts, ways, tree }) {
  const actions = ['said', 'new'].includes(f.kind) ? (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(actionRow) : acts
  const events = (await sql("SELECT * FROM tg_events WHERE matter = ? AND state IN ('open', 'now', 'done') ORDER BY created_at DESC, rowid DESC LIMIT 12", [file.id])).reverse().map((e) => { let place = null; try { place = JSON.parse(e.place ?? 'null') } catch { /* none */ } return { ...e, place } })
  const open = questionRow((await sql("SELECT * FROM tg_questions WHERE matter = ? AND state = 'open' LIMIT 1", [file.id]))[0]), question = open ? { text: open.text, options: optionsOf(open).map((o) => o.label) } : null
  // another model reads the first words anew: what the one before made of them is not shown, or it finds everything planned already and names nothing (✗ 24 December, on the bench: «Haiku» emptied the plan)
  // 1036-4: words that waited for the clock or for the account's limit: their «tomorrow» is counted from the moment they were said, never from this one
  const earlier = ['said', 'new'].includes(f.kind) && now - f.at * 1000 > EARLIER_MS ? `said ${stamp(new Date(f.at * 1000))}, so «today», «tomorrow» and «in an hour» are counted from that moment; ` : ''
  const firstOf = async () => { try { return JSON.parse((await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [file.id]))[0]?.data ?? '{}').told ?? null } catch { return null } }, words = (told) => (told ? `the person asked «${f.data.text}», was answered «${told}» and now wants it planned: name the first things to do` : `the person said: «${f.data.text}»`)
  if (f.data.again) return plannerInput({ file: { ...file, state: 'new' }, events: [], entries: new Map(), question: null, now, about, tree: tree ?? [file.project], fact: words(await firstOf()) })
  const records = (await sql("SELECT kind, text FROM tg_thread_events WHERE thread = ? AND kind != 'reminder' AND status = 'done' ORDER BY at DESC, rowid DESC LIMIT 8", [file.id])).reverse()
  return plannerInput({ file, events, entries: new Map(readSchedule(dir).schedules.map((s) => [s.id, s])), question, records, actions, now, about, tree,
    ways: waysLine(ways.forks, ways.all), inside: (e) => byId(ways.all, e.branch)?.title ?? null,
    fact: ['said', 'new'].includes(f.kind) ? `${earlier}${f.data.desk?.on ? `in the plan of ${f.data.desk.on} ` : ''}${words(f.data.told)}` : f.kind === 'answer' ? answerFact(f) : f.kind === 'nobody' ? nobodyFact(act) : ['chosen', 'taken-back'].includes(f.kind) ? wayFact(f, ways.all) : factOf(act, f) })
}
