// THE CLOCK OF THIS ELEMENT'S PERSON (core step 1036-4). Every hour here goes by it, never by the machine's.
//   npm run clock                                                   whose clock it is and what hour it shows now
//   npm run clock -- ask [--for "<their words>"] [--chat <id>]      «Который у вас час?» in their chat: a key that opens the home with the clock; no address of this element's own — a list of cities under the input
//                                                                   line. --for — the work that needs their hour, in their words: once the clock is known your own alarm wakes you with them, nothing is lost
//   npm run clock -- moved "<city or zone>" --by "<their words>" [--chat <id>]  THEY say that they themselves are in another place now («прилетели, мы в Лондоне», «я переехал в Мадрид»): they are asked once whose clock it is
//                                                                   from now on, with a list under the input line; nothing is switched before they choose. Not a plan to go, not a trip of the past, not somebody else
//   npm run clock -- set "<city or zone>" --by "<their words>" [--chat <id>]    only when THEY named their city («Владивосток · 23:24», «я живу по Лондону»): never your guess, never the machine's zone
// For the node's hand alone, no agent runs it: `take <zone> --from <element> [--who <id>] [--against <zone>]` — one person, one clock: they said it in another element of theirs (core step 1036-8). It is taken here without a word;
//   only a question about it that stands in this chat gives way to what stands now.
// For the node's hook alone, no agent runs them: `moved … --router` and `press "<text>" --chat <id> --router` — is this message a key of the list that stands («Лондон · 09:12», «Остаюсь по Мадриду»); one line of JSON comes back.
import '../lib/clock-here.mjs'
import { zoneHere, zoneNow } from '../lib/clock.mjs'
import { askClock, keepWait, moveSeen, raiseMove, settleClock } from '../lib/clock-ask.mjs'
import { askedAt, clockChosen } from '../lib/clock-asked.mjs'
import { changeOf } from '../lib/clock-change.mjs'
import { keptZone } from '../lib/clock-confirm.mjs'
import { pressOf, theirClock } from '../lib/clock-moved.mjs'
import { wallAt } from '../lib/cron/moment.cjs'
import { elementDirOf, readSchedule } from '../lib/cron/pen.mjs'
import { redrawPages } from '../lib/pages-redraw.mjs'
import { elementEnv, sqlFor } from '../lib/projects/store.mjs'
import { botOf, linkLang, personSpeaks } from '../lib/projects/telegram.mjs'
import { cityOf, nameOf, zoneSaid } from '../lib/zones.mjs'

const ROOT = process.cwd(), env = elementEnv(ROOT), LANG = personSpeaks(env) ?? linkLang(env), now = new Date()
const [cmd, ...rest] = process.argv.slice(2)
const DATA = env.SERVICE_DATA_DIR?.trim() ?? ''
const flag = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] ?? '' : null }
const fail = (msg) => { console.log(`===CLOCK_FAIL=== ${msg}`); process.exit(1) }
const wall = (tz, at = now.getTime()) => { const w = wallAt(at, tz); return `${w.start} ${w.time}` }

if (!cmd) {
  const { tz, from } = zoneHere(env), kept = from === 'person' ? keptZone(DATA) : null, q = askedAt(DATA, now.getTime())
  console.log(from === 'person' ? `===CLOCK=== ${cityOf(tz, LANG)} (${tz}), ${wall(tz)} there now${kept?.at ? `; they confirmed it on ${kept.at.slice(0, 10)}` : ''}${q?.kind === 'moved' ? ` · seen in ${cityOf(q.tz, LANG)} (${q.tz}) since then and asked which of the two is theirs now: an hour they name waits for the answer (npm run clock -- ask --for "<their words>")` : ''}`
    : `===CLOCK_UNKNOWN=== nobody has confirmed whose clock it is: this process counts by the node's machine, ${tz}, ${wall(tz)}, and an hour of theirs cannot be kept — npm run clock -- ask`)
  process.exit(0)
}
/** Whom to ask: the chat that was named, else the one person of this bot. */
function chatOf() {
  const people = botOf(env)?.allowed ?? [], chat = flag('--chat')
  if (!people.length) fail('this element has no bot with a person in it yet: they confirm the clock on the home of the Mini App')
  if (chat !== null && !people.includes(chat)) fail(`chat ${String(chat).slice(0, 24)} is not one this bot admitted`)
  return chat ?? (people.length === 1 ? people[0] : fail('this bot has several people: --chat <id> says whom to ask'))
}
let store
const sqlHere = () => { try { return (store ??= sqlFor(ROOT, env)).sql } catch (e) { return fail(e.message) } }

if (cmd === 'ask') {
  const words = flag('--for'), chat = chatOf()
  const r = await askClock({ sql: sqlHere(), env, chat, lang: LANG, named: Boolean(words), now })
  if (r.known) { const { tz } = zoneHere(env); console.log(`===CLOCK_KNOWN=== ${cityOf(tz, LANG)} (${tz}), ${wall(tz)} there now: nothing to ask, set the hour`); process.exit(0) }
  if (!r.ok) fail(r.detail)
  const waits = words ? keepWait(env, words, now) : 0
  console.log(`===CLOCK_ASKED=== ${r.stands ? 'the question stands in their chat already' : 'they are asked in their chat'}: «${r.text}»${waits ? ` · their words wait (${waits}): once the clock is known your own alarm wakes you with them` : ''} — say nothing more about it`)
  process.exit(0)
}

/** They have said whose clock it is: it is kept, the pages are drawn anew by it, what waited is taken up, and the chat reads what stands now. */
async function choose({ tz, chat, by, who = chat, against, source = 'words' }) {
  const sql = sqlHere(), was = zoneNow(), first = zoneHere(env).from !== 'person', { zone, asked, stays } = clockChosen(DATA, { tz, who, by, source, ...(against ? { against } : {}) }, now), dir = elementDirOf()
  if (zone.tz !== was) await redrawPages(env) // pages drawn by the former wall are thrown away, as after a press on a screen; an element that is off draws them when it rises
  const change = first || zone.tz === was ? null : changeOf(readSchedule(dir), { was, tz: zone.tz, now: now.getTime() })
  return { tz: zone.tz, stays, ...(await settleClock({ sql, dir, env, lang: LANG, was, first, asked, stays, change, chat, now })) }
}
const placed = () => (rest[0]?.startsWith('--') ? '' : rest[0] ?? '')
/** The zone they named: while a question stands — the very name it was asked by. */
const zoneOf = (place) => { const q = askedAt(DATA, now.getTime()); return (q?.kind === 'moved' ? pressOf(place, q, now.getTime()) : null) ?? zoneSaid(place) }

if (cmd === 'set') {
  const place = placed(), by = String(flag('--by') ?? '').trim(), tz = zoneOf(place)
  if (!place || !by) fail('set "<city or zone>" --by "<their words>" — their own words name it, never your guess')
  if (!tz) fail(`«${place}» is no place of this list: a big city of the same clock («Владивосток», «London») or a zone's name (Asia/Vladivostok)`)
  if (!DATA) fail('this element has no data folder (SERVICE_DATA_DIR)')
  const { tz: kept, words, jobs, said } = await choose({ tz, chat: chatOf(), by })
  console.log(`===CLOCK_SET=== ${cityOf(kept, LANG)} (${kept}), ${wall(kept)} there now · ${said?.ok ? `they have read it in their chat: «${said.text}» — do not repeat it` : `their chat was not reached (${said?.detail}): tell them «${said?.text}»`}${words ? ` · ${words} of their words are thought over within a minute` : ''}${jobs ? ` · ${jobs} waiting for you: your alarm rings at the next minute` : ''}`)
  process.exit(0)
}

if (cmd === 'take') {
  const tz = nameOf(placed()), from = String(flag('--from') ?? '').trim(), against = nameOf(flag('--against') ?? '')
  if (!tz || !from) fail('take "<zone>" --from <element> [--who <id>] [--against <zone>] — the clock they confirmed in another element of theirs, given by the node')
  if (!DATA) fail('this element has no data folder (SERVICE_DATA_DIR)')
  const { tz: kept, words, jobs, said } = await choose({ tz, chat: null, by: from, who: flag('--who') ?? '', against, source: 'shared' })
  console.log(`===CLOCK_TAKEN=== ${kept}, ${wall(kept)} there now; said in «${from}»${said ? ` · the question that stood here is closed${said.ok ? '' : ` (their chat was not reached: ${said.detail})`}` : ''}${words + jobs ? ` · what waited for the hour is taken up: ${words + jobs}` : ''}`)
  process.exit(0)
}

/** For the node's hook (`--router`): one line of JSON, no words for an agent. `told` — their chat has it already. */
const router = rest.includes('--router'), tell = (mark, road, said) => { console.log(`===${mark}=== ${JSON.stringify({ road, told: said?.ok === true, ...(said?.text ? { text: said.text } : {}) })}`); process.exit(0) }

if (cmd === 'press') {
  const chat = chatOf(), q = askedAt(DATA, now.getTime()), tz = q && (q.chat ?? chat) === chat ? pressOf(rest[0], q, now.getTime()) : null
  if (!tz) tell('CLOCK_PRESS', 'none')
  const { stays, said } = await choose({ tz, chat, by: rest[0] })
  tell('CLOCK_PRESS', stays ? 'stay' : 'set', said)
}

if (cmd === 'moved') {
  const place = placed(), by = String(flag('--by') ?? '').trim(), to = zoneSaid(place)
  if (!place || !by) fail('moved "<city or zone where they are now>" --by "<their words>" — only when THEY say that they themselves are there now: not a plan to go, not a trip of the past, not somebody else')
  if (!to) fail(`«${place}» is no place of this list: a big city of the same clock («Владивосток», «London») or a zone's name (Europe/London)`)
  if (!DATA) fail('this element has no data folder (SERVICE_DATA_DIR)')
  const chat = chatOf(), at = { env, lang: LANG, now }
  if (!theirClock({ who: chat, people: botOf(env)?.allowed ?? [] }, keptZone(DATA))) { if (router) tell('CLOCK_MOVED', 'none'); console.log('===CLOCK_MOVED=== the clock of this element is another person\'s: nothing is asked, answer them as any message'); process.exit(0) }
  const was = zoneNow(), { road, asked } = moveSeen({ env, to, by: 'words', said: by, now })
  const said = road === 'moved' ? await raiseMove({ ...at, sql: sqlHere(), chat }) : road === 'first' ? await askClock({ ...at, sql: sqlHere(), chat, place: to })
    : road === 'back' ? (await settleClock({ ...at, sql: sqlHere(), dir: elementDirOf(), was, first: false, asked, back: true, chat })).said : null
  if (router) tell('CLOCK_MOVED', road, said)
  const city = cityOf(to, LANG), theirs = zoneHere(env).tz, reached = said?.ok ? `«${said.text}» — say nothing more about it` : `their chat was not reached (${said?.detail}): tell them «${said?.text ?? city}» yourself`
  console.log(`===CLOCK_MOVED=== ${{
    moved: `they are asked whether they live by the clock of ${city} now: ${reached}. Until they choose, ${theirs} goes on and an hour they name waits`,
    first: `nobody has confirmed their clock yet, they are asked: ${reached}`,
    back: `they are back by the clock they live by, ${theirs}: ${reached}`,
    stands: `they are asked about ${city} already. Do these words answer it? Then: npm run clock -- set "<the place they choose>" --by "<their words>"`,
    same: `${city} and ${theirs} show one hour the year round: nothing to change, nothing to ask`,
    stays: `they chose to live on by ${theirs} while they are there: do not ask again. They changed their mind — npm run clock -- set "${city}" --by "<their words>"`,
  }[road]}`)
  process.exit(0)
}

fail('clock · ask [--for "<their words>"] [--chat <id>] · moved "<city or zone>" --by "<their words>" [--chat <id>] · set "<city or zone>" --by "<their words>" [--chat <id>]')
