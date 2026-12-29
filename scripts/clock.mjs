// THE CLOCK OF THIS ELEMENT'S PERSON (core step 1036-4). Every hour here goes by it, never by the machine's.
//   npm run clock                                                   whose clock it is and what hour it shows now
//   npm run clock -- ask [--for "<their words>"] [--chat <id>]      «Который у вас час?» in their chat: a key that opens the home with the clock; no address of this element's own — a list of cities under the input
//                                                                   line. --for — the work that needs their hour, in their words: once the clock is known your own alarm wakes you with them, nothing is lost
//   npm run clock -- set "<city or zone>" --by "<their words>" [--chat <id>]    only when THEY named their city («Владивосток · 23:24», «я живу по Лондону»): never your guess, never the machine's zone
import '../lib/clock-here.mjs'
import { zoneHere, zoneNow } from '../lib/clock.mjs'
import { askClock, clockKnown, keepWait, saySet } from '../lib/clock-ask.mjs'
import { changeOf } from '../lib/clock-change.mjs'
import { keepZone, keptZone } from '../lib/clock-confirm.mjs'
import { wallAt } from '../lib/cron/moment.cjs'
import { elementDirOf, readSchedule } from '../lib/cron/pen.mjs'
import { redrawPages } from '../lib/pages-redraw.mjs'
import { elementEnv, sqlFor } from '../lib/projects/store.mjs'
import { botOf, linkLang, personSpeaks } from '../lib/projects/telegram.mjs'
import { cityOf, zoneSaid } from '../lib/zones.mjs'

const ROOT = process.cwd(), env = elementEnv(ROOT), LANG = personSpeaks(env) ?? linkLang(env), now = new Date()
const [cmd, ...rest] = process.argv.slice(2)
const flag = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] ?? '' : null }
const fail = (msg) => { console.log(`===CLOCK_FAIL=== ${msg}`); process.exit(1) }
const wall = (tz, at = now.getTime()) => { const w = wallAt(at, tz); return `${w.start} ${w.time}` }

if (!cmd) {
  const { tz, from } = zoneHere(env), kept = from === 'person' ? keptZone(env.SERVICE_DATA_DIR ?? '') : null
  console.log(from === 'person' ? `===CLOCK=== ${cityOf(tz, LANG)} (${tz}), ${wall(tz)} there now${kept?.at ? `; they confirmed it on ${kept.at.slice(0, 10)}` : ''}`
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

if (cmd === 'set') {
  const place = rest[0]?.startsWith('--') ? '' : rest[0], by = String(flag('--by') ?? '').trim(), tz = zoneSaid(place), dir = env.SERVICE_DATA_DIR?.trim()
  if (!place || !by) fail('set "<city or zone>" --by "<their words>" — their own words name it, never your guess')
  if (!tz) fail(`«${place}» is no place of this list: a big city of the same clock («Владивосток», «London») or a zone's name (Asia/Vladivostok)`)
  if (!dir) fail('this element has no data folder (SERVICE_DATA_DIR)')
  const chat = chatOf(), sql = sqlHere(), was = zoneNow(), first = zoneHere(env).from !== 'person', change = first || was === tz ? null : changeOf(readSchedule(elementDirOf()), { was, tz, now: now.getTime() })
  keepZone(dir, { tz, who: chat, by, source: 'words' }, now)
  if (tz !== was) await redrawPages(env) // pages drawn by the former wall are thrown away, as after a press on a screen; an element that is off draws them when it rises
  const { words, jobs } = await clockKnown({ sql, dir: elementDirOf(), env, lang: LANG, was, first, now }), said = await saySet({ sql, env, lang: LANG, chat, was, change, now })
  console.log(`===CLOCK_SET=== ${cityOf(tz, LANG)} (${tz}), ${wall(tz)} there now · ${said.ok ? `they have read it in their chat: «${said.text}» — do not repeat it` : `their chat was not reached (${said.detail}): tell them «${said.text}»`}${words ? ` · ${words} of their words are thought over within a minute` : ''}${jobs ? ` · ${jobs} waiting for you: your alarm rings at the next minute` : ''}`)
  process.exit(0)
}

fail('clock · ask [--for "<their words>"] [--chat <id>] · set "<city or zone>" --by "<their words>" [--chat <id>]')
