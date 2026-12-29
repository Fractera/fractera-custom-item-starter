// THE TREE OF THE MINI APP'S PROJECTS — the agent's one command (node step 912-2; Roma, Telegram 3577: «как сделать так чтобы агент
// мог быстро посмотреть и найти ответ на вопрос где мы вообще обсуждаем токенизацию активов»; 3614: a tree of any depth below an item).
//   npm run projects -- find "<the person's words>" [--in <group>/<item>]   which matter they mean, by meaning and words (no model)
//   npm run projects -- show <group>/<item> [--in <folder id>]                 one level: its three numbers, folders and matters
//   npm run projects -- overview [--json]                                       993-13 (Roma 3519): the whole tree in one call, no model —
//                          every item that holds matters, counted by state (open · waiting · done · cancelled), its live matters newest
//                          first with their ids; «что у меня в работе», «сколько дел» — this, never `show` level by level
//   npm run projects -- brief <id>                                              a matter's card and its last events — enough to go on
//   npm run projects -- pull <id>                                               every event of a matter in full, oldest first
//   npm run projects -- folder <group>/<item> "<name>" [--in <folder id>]      a new folder (an account, «Reels») at any depth
//   npm run projects -- add <group>/<item> "<title>" --text "<what was said>" [--in <folder id>] [--with "<name>"]… [--summary "<…>"]
//                          [--media <a photo or video file>]…   916: the person's photo or video goes into your storage and plays in its record
//                          [--place "<where it happened, in their words>"]   917: the place of that record (a point comes from the Mini App's track)
//                          [--at "YYYY-MM-DD HH:MM" [--event "<its words on the clock>"] --place "<where it will be>" --minutes <n> --what <kind> --wait <n of them in a queue>]
//                          1009: told with its day or hour — born and planned in one command, as `next` below
//   npm run projects -- item <group> "<title>" [--line "<what lives here>"]    a new item of a group, as the person's «＋ Добавить»
//   THE WORDS (1011-1, development-docs/glossary.md): a project holds MATTERS, a matter holds EVENTS; an event takes time and stands in the
//                          plan, with its hour or waiting for one; a RECORD is one line of the matter's history. `event` with a kind and
//                          `step` are the names of before: they work for one release and answer ===PROJECTS_RENAMED=== with the new one
//   npm run projects -- erase "<their words, as they said them>" --chat <chat id> [--msg <their Telegram message id>]
//                          1011-12: «сотри дело …», «удали», «уничтожь» and their «да» or «нет» to its question: code reads them, asks once and erases the whole matter; say its `reply` word for word
//   npm run projects -- plan "<their words>" --title "<what it is>" --chat <chat id> [--msg <their Telegram message id>]
//                          1011-6: something new to do or to be reminded of — the node's planner takes it: it asks where and when by itself, in this chat, with
//                          its own buttons, and ends with one card; the matter is born by it. Nothing of yours after it: no proposal, no `add`, no reminder
//   npm run projects -- record <id> <said|found|decided|sent|reply|reminder|done|cancelled> "<words>" [--status active|done]
//                          [--task "<…>"] [--got "<…>"] [--result "<…>"] [--entry <calendar id>] [--parent <event id>] [--with …]
//                          [--media <a photo or video file>]… [--place "<where it happened>"]
//   npm run projects -- places                                                   917: «где я был» — the mode, the track's size, the last point
//   npm run projects -- places mode press|open                                   press — a point at «Рядом» / «Отметить место»; open — at every
//                                                                                opening of the Mini App too (the person's word only)
//   npm run projects -- near <id> "<what they read there>" --place "<the place, in their words>" [--radius 150|1000|5000|10000]
//                          [--event <event id> | --point <lat,lon>] [--kind note|plan]
//                          918: a reminder that waits for a PLACE, never expires by time — `note` a word of the place («never order
//                          dinner here»), `plan` the matter's next contact there («the Louvre we missed»: its time entry leaves the
//                          calendar); the point — given, the event's own place, or the matter's last placed one; it fires once per visit
//                          when the person opens the Mini App inside the circle (no timer, no model)
//   npm run projects -- near-list [<id>] [--all]                                918: the armed place reminders (--all: the ones off too)
//   npm run projects -- near-off <reminder id> ["<their words>"]                918: one place reminder off
//   npm run projects -- mark <event id> <planned|active|done> [--got "<…>"] [--result "<…>"]      an event moves (Roma 3624)
//   npm run projects -- act <action id> done|failed "<what came of it>" [--artifact <id>] [--way "<title · price · when>"]…
//                          1011-4: the result of an action the engine gave you (its task names it, ⟦action …⟧) — nothing else ends it
//   npm run projects -- state <id> <open|waiting|done|cancelled> ["<why>"]   914: opened again — its check comes back (tomorrow 10:00)
//   npm run projects -- rename <id> "<the new name>"  |  rename <id> --from "<a word heard wrong>" --to "<the right one>"   the matter, its events ahead and their bells; the history stays as it was said
//   npm run projects -- quiet <id> ["<their words>"]
//                          914: «не напоминай про …» — the matter waits with no next entry, every entry of it off; nothing re-arms it until
//                          a time is set again (`next … --at`) or it is opened (`state <id> open`)
//   npm run projects -- next <id> "<the nearest event>" --at "YYYY-MM-DD HH:MM" [--place "<where>"] [--minutes <how long>] [--what <kind>] [--wait <how many of them in a queue>] [--work] [--say "<words>"]
//                          [--repeat <r>] [--until <date>]
//                          912-5: the matter's nearest event on the clock — `nudge` (default: the words and the matter's link reach the person,
//                          no model) or `--work` (you wake for it with the matter's brief); the unfired previous one is replaced
//                          core step 1006-1: their day shows it — `--place` as they called it (one of their places is found by its words, an
//                          unknown one is asked in your next `reply` by code), `--minutes` when they said how long (else 30, shown as
//                          assumed); a day with no minute — `--at "YYYY-MM-DD"`: the reminder at 10:00, the day shows it without a time
//                          core step 1036-7: an hour by the clock of another city or country — `--tz <its zone, as Europe/London>` beside it
//                          (`next`, `event`, `add`); a place of theirs and a bare city («Лондон») need none, code reads their clock itself.
//                          `--at` is always the hour as it was said. ===HOUR=== gives the words for the person, both hours in them
//                          core step 1009: `--what` — its kind (lib/day/kinds.mjs), by it the day knows what goes together; a name of
//                          a place («Леруа») is found on their map at once. ===PROJECTS_FIT=== says whether they make it: the words reach the
//                          person by code with your `reply`, under it or as a question with the hours that fit — never repeat them
//   npm run projects -- next <id> "<the nearest event>" [--entry <calendar entry id>]      an entry written earlier joins the matter
//   npm run projects -- next <id> --clear                                               no nearest event: its unfired entry gives way to
//                          the matter's check (tomorrow 10:00) — a matter that is not closed always holds a time (914); a quiet one stays quiet
//   npm run projects -- event <id> "<words>" [--at "YYYY-MM-DD HH:MM"] [--place "<where>"] [--minutes <n>] [--what <kind>] [--wait <n>] [--work] [--say "<words>"] [--status planned|active] [--parent <id>]
//                          912-5: one more event of the matter — with `--at` on its own clock (at its minute the reminder, the event «в
//                          процессе»), without it the event waits for its hour
//   npm run projects -- check <id> --at "YYYY-MM-DD HH:MM"
//                          989-14: the morning review moves a moving matter's CHECK on — the code's own check at that minute, nothing
//                          to the person now; refused while the matter holds a time of its own ahead (the person's time is never replaced)
//   npm run projects -- ask "<one short question>" --file <id> [--file <id>]…
//                          989-14: the morning review's ONE question — one card through the core: a row per matter «✅ Выполнено ·
//                          💬 <title>», a tap closes that matter (no model); an older core — the own bot with a button per matter
//   npm run projects -- due overdue|yesterday|today|tomorrow|YYYY-MM-DD [--in <group>/<item>]
//                          912-5 (Roma 3630): the person's tasks by the calendar, no model — answer them with `reply --open`
//   npm run projects -- summary <id> "<two sentences>"
//   npm run projects -- mirror                                                  write what the graph and the cards' vectors owe now
//   npm run projects -- reply "<your answer>" --chat <chat id> --open <matter id | folder id | group/item | artifact id> [--open …] [--gist "<…>"]
//                          [--place-ask "<the kind of place, in their words>"]   993-9: something happened at a NEW kind of place — the
//                          question «Запомнить … среди ваших мест?» and its three windows under the answer (one matter only)
//                          971-2: an answer about ONE matter goes as its card (one photo message: its place, «Создан · шагов», the model,
//                          --gist — ONE paragraph of the answer's gist, ≤ 90 characters, your person's language — its snippet, «В Проекты»,
//                          «В артефакты»); the full answer is kept in the matter's talk
//                          972: --open <proposal id> (of `propose`) — «<emoji> <title> — уточнить» into the start window
//   npm run projects -- propose <group>/<item> "<title>" --text "<the trouble in one sentence>" --choice "<what I do without you · what I
//                          need from you>" --recommend work|later|talk      972 (Roma 1478–1480): a matter PROPOSED, not born — a draft;
//                          give it with `reply --open <its id>`; the person's press in the start window bears the matter (В работу /
//                          Позже / Обсудить) or drops it (Удалить); the newest proposals and what became of them are printed
//   npm run projects -- hand <matter id> "<their words for this matter>" --kind talk|hint|text|plan|research|build --chat <chat id>
//                          [--whole "<their whole phrase>"] [--msg <their Telegram message id>]
//                          970-3 (Roma 1303, 1632): the router's hand-over — the part of a main-feed phrase that belongs to an EXISTING
//                          matter goes into its talk and its own executor starts on the model of `lib/matters/routing.json` for the
//                          kind (the person's own choice in it wins; a build — Opus always, on high); the executor answers with its card
//                          983-5: --kind build goes to the BUILDER (its own copy of the code); more words of a build that runs — the same
//                          993-10 item 7: `--attrs=<json>` with a time ahead the router read ({ at, wall }) — the matter's next time is set
//                          by code before its executor runs, and its task says so
//   node scripts/projects.mjs note <matter id> "<their words>" --attrs=<json>
//                          993-10 item 11: for the node's code, never yours — what its ears heard in the words of the matter's OWN chat (a
//                          place, a time ahead, displeasure); it waits for the matter's one answer, where `reply` acts on it
//   npm run projects -- build <group>/<item> "<title>" "<their words>" --chat <chat id> [--whole "<their whole phrase>"] [--msg <id>]
//                          [--pass main|design|texts|study] [--force]      983-5 (Roma 2004: «сделай кнопку» → «передал строителю»):
//                          a clear order of a change in the code — its matter is born at once and the builder starts; you tell the person
//                          in one line and the talk goes on; it answers them itself when it is merged (`npm run builder -- status|stop|go`)
//   npm run projects -- drafts                                                 the newest proposals: taken (and their matters) or dropped
//                          912-4: your answer through your own bot with a button into the Mini App for each --open (at most three)
//                          950-6: --open design | design:site | design:<matter id> — a design answer opens its canvas, the studio
//                          996: --open maps | maps:<a town or an island> — a road or a map is asked and its area is not on this computer:
//                          the button «🗺 Загрузить карту» opens «Карты» with the place filled in; you never load an area yourself
//   npm run projects -- maps                                                     996: which street maps the person has loaded, and whether the
//                          engine that keeps them answers now
//                          971-4: a matter with no cover gets its cover run once (the core starts it; its card is edited when it ends)
//   npm run projects -- cover <matter id> --svg <file>                           971-4: the matter's drawn cover — only its cover run calls it:
//                          the drawing checked and kept, the matter's last card shows it, the card's picture printed to look at
//   npm run projects -- artifact <matter id> "<title>" --description "<…>" (--body-file <path> | --body "<…>") [--lang <code>] [--tool <artifact kind>] [--id <artifact id>]
//                          968-G1a-1: it has a page of its own on your site, /<lang>/artifacts/<id> — PRIVATE until the person presses
//                          «Сделать публичным» on its screen (never a command of yours: you may offer it); the title and the description
//                          (≤ 160 characters) are written for a stranger — they are what a messenger's card and a search engine show;
//                          the page draws the title itself, the body starts with the text; --lang — the language of its WORDS when it
//                          is not your person's (left out — read from the letters): its address and the search engines go by it
//                          912-7: the matter's RESULT at its own address, drawn by an artifact tool of this element (default the kit's
//                          artifact-markdown); a picture written ![words](<a file path>) is put into your storage and becomes
//                          media:<id>; --id writes a new body of that artifact. Data: no build. A kind you do not have is a TOOL — a build
//   npm run projects -- artifacts <matter id>                                    the matter's artifacts and their pages
//   npm run projects -- artifact-show <artifact id>                            its body as it is kept (to write it again with --id)
//   npm run projects -- artifact-drop <artifact id>                            removed with its pictures
// Folders and files live in this element's database (`lib/projects/threads.mjs`, the only writer); every write is mirrored into this
// element's own graph space by functions (`lib/projects/mirror.mjs`) in the same run — the graph asleep, the write stays and the mirror
// is owed until the next run. 914 (Roma 3744, 3748): a matter that is not closed always holds a time — `add` sets its first check (tomorrow
// 10:00, a nudge, no model), the time the person agreed replaces it, the element's minute re-arms it (1 → 3 → 7 → 30 days); only the
// person's «не напоминай про …» (`quiet`) or closing silences it. 912-4: the same run puts every changed matter's card into this element's vector collection `threads` — the
// core's hook searches it before each message of the person and names the matter a vague phrase means (`⟦threads · …⟧`). The three numbers count by the calendar's own rule (`lib/cron/occurs.mjs` over data/cron.json).
// Lines start with ===PROJECTS_…=== for the agent; no key and no value is ever printed.
import '../lib/clock-here.mjs'
import { dayOf, wallOf } from '../lib/clock.mjs'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entryChecks } from '../lib/cron/occurs.mjs'
import { atMoment, catalogOf, dayLineOf, distanceOf, elementDirOf, entryOf, parseAt, passed, readSchedule, whoseHour } from '../lib/cron/pen.mjs'
import { hourSaid as bothWalls } from '../lib/cron/mark.mjs'
import { cityAbroad, clockInWords, placeHour, zoneOfPlace } from '../lib/cron/place-hour.mjs'
import { sureZone } from '../lib/clock-asked.mjs'
import { CHECK_TIME, MINUTE_FILES_MAX, agenda, coreDelivered, isCheck, isQuiet, timeLost, timeNamedSince } from '../lib/projects/clock.mjs'
import { KINDS as RECORD_KINDS, STATES, addEvent, addEventMedia, addFolder, children, ensureTables, fileNumbers, filesUnder, getNode, isId, listEvents, mediaOfEvents, newId, numbersOf, pathOf, projectOf, setSummary } from '../lib/projects/threads.mjs'
import { addPlanned, leadAt, leadEnds, leadWaits, markEvent, matterState, placeEnds, renamed } from '../lib/engine/moves.mjs'
import { isClosed, overviewOf } from '../lib/projects/overview.mjs'
import { find, flush, skeletonGraph } from '../lib/projects/mirror.mjs'
import { NextRefused, quietFile, stateWords } from '../lib/projects/next.mjs'
import { elementEnv, graphFor, sqlFor, storageFor, vectorsFor } from '../lib/projects/store.mjs'
import { BUTTONS_MAX, botOf, editCard, keepReply, linkLang, partsOf, rowsOf, sendCard, sendWithButtons } from '../lib/projects/telegram.mjs'
import { keepCover, matterCover } from '../lib/projects/covers.mjs'
import { leaveOneCard } from '../lib/projects/one-card.mjs'
import { armCheck, bornFile } from '../lib/projects/birth.mjs'
import { askCore, askPlan, askQuestion, selfId } from '../lib/projects/ask.mjs'
import { keepQuestion } from '../lib/projects/review.mjs'
import { VALUE_FLAGS, plainOf } from '../lib/projects/args.mjs'
import { RENAMED, verbOf } from '../lib/projects/verbs.mjs'
import { choiceButtonOf, draftOf, proposeMatter, recentDrafts } from '../lib/projects/choices.mjs'
import { coverStep } from '../lib/covers/step.mjs'
import { getMessage, lastCard, markCardBuild, markSmall, replaceParts } from '../lib/chat/store.mjs'
import { BUILD_COLORS, buildCardOf, labelOf } from '../lib/projects/build-card.mjs'
import { cardRowsOf, feedButtons, feedCardOf, placeAskOf } from '../lib/projects/feed-card.mjs'
import { attrsOfArgs, keepNote, noteOfArgs, remindLine, shapeAnswer, takeNote, timeOfArgs } from '../lib/matters/attrs.mjs'
import { askPlace, listMyPlaces } from '../lib/projects/my-places.mjs'
import { placeNamed, placeOfEntry, waitingPlace } from '../lib/projects/where.mjs'
import { loadButton, sizeWords } from '../lib/maps/words.mjs'
import { placeByName } from '../lib/maps/place.mjs'
import { KINDS } from '../lib/day/kinds.mjs'
import { endAsksOf } from '../lib/day/answer.mjs'
import { tookWords } from '../lib/day/fit-words.mjs'
import { entrySaid, takeSaid } from '../lib/day/say.mjs'
import { sendDayAsk } from '../lib/day/send.mjs'
import { offerFor } from '../lib/day/plan.mjs'
import { firstAt } from '../lib/day/day.mjs'
import { coverPicture as coverOf, matterCardOf } from '../lib/projects/matter-card.mjs'
import { asksNow, forEngine } from '../lib/engine/answer.mjs'
import { eraseHeard } from '../lib/engine/erase.mjs'
import { planned, work } from '../lib/engine/loop.mjs'
import { liveIo } from '../lib/engine/live.mjs'
import { closeDoor, deskWords, offerPlan, openDoor, talkedHere } from '../lib/engine/desk.mjs'
import { renderSnippet } from '../lib/snippet/render.mjs'
import { runModelOf } from '../lib/chat/run-model.mjs'
import { studioOpenOf } from '../lib/design/pages.mjs'
import { roleOf, startWords } from '../lib/matters/builder.mjs'
import { addItem, readItems, treeDir, writeItems } from '../app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs'
import { artifactKinds } from './artifact-kinds.mjs'
import { keywordsOf, questionsOf, wordsLang } from '../lib/artifacts/text.mjs'
import { DESCRIPTION_MAX, dropArtifact, getArtifact, listArtifacts, mediaIdOf, mediaOf, PICTURE_MAX, PICTURE_TYPES, pictureKind, picturesOf, rewritePictures, stepMediaType, VIDEO_MAX, writeArtifact } from '../lib/projects/artifacts.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = elementEnv(ROOT)
const [typed, ...given] = process.argv.slice(2)
const rest = given.map((a) => ({ '--event': '--step', '--matter': '--file' })[a] ?? a) // 1011-1: the flags by the dictionary
const many = (name) => rest.flatMap((a, i) => (a === `--${name}` && rest[i + 1] !== undefined ? [rest[i + 1]] : []))
const one = (name) => many(name)[0] ?? null

/** 917: the step's place said in words — kept on the step; its point comes from the track by time. */
async function sayPlace(event) {
  const name = one('place')
  if (!name) return
  const { markEventPlace } = await import('../lib/projects/places.mjs')
  await markEventPlace(sql, { event, name, source: 'said' })
  console.log(`===PROJECTS_PLACE=== «${clip(name, 80)}» on ${event} — its point comes from the Mini App's track when the person was there`)
}

/** 916: the `--media` files, checked before anything is written — a photo or a video, readable, within its size. */
function mediaFiles() {
  return many('media').map((path) => {
    const type = stepMediaType(path)
    if (!type) fail(`--media «${path}»: a photo (png, jpg, webp, gif) or a video (mp4, mov, webm)`, 2)
    let size = 0
    try { size = statSync(path).size } catch { fail(`--media «${path}»: no such file`, 2) }
    const max = type.startsWith('video/') ? VIDEO_MAX : PICTURE_MAX
    if (size > max) fail(`--media «${path}»: ${Math.round(size / 1048576)} MB, at most ${max / 1048576} MB`, 2)
    return { path, type }
  })
}

/** 916: the files into this element's storage, each named on the record; no storage here — the record stays, said aloud. */
async function attachMedia(event, files) {
  if (!files.length) return
  const storage = storageFor(env)
  if (!storage) { console.log(`===PROJECTS_MEDIA_OWED=== no storage on this node (REMOTE_DATA_URL and ELEMENT_KEY) — the record is kept without its ${files.length} file(s)`); return }
  for (const f of files) {
    const id = await storage.put(readFileSync(f.path), `step-${basename(f.path)}`, f.type)
    await addEventMedia(sql, { event, media: id, type: f.type })
    console.log(`===PROJECTS_MEDIA=== ${f.type.startsWith('video/') ? 'video' : 'photo'} media:${id} on ${event} — it plays there in the Mini App`)
  }
}
const FLAGS = VALUE_FLAGS
const has = (name) => rest.includes(`--${name}`)
// 1011-1: `event` makes an event, `record` writes the history, `mark` moves an event; the names of before live one release with a hint
const verb = verbOf(typed, plainOf(rest), rest)
const { cmd, plain } = verb
if (verb.hint) console.log(`${RENAMED} ${verb.hint}`)
const fail = (msg, code = 1) => { console.log(`===PROJECTS_FAIL=== ${msg}`); process.exit(code) }
const LANG = linkLang(env, one('lang'))

// ── the catalog: places in words, the tree for the mirror, the calendar for the numbers ──
const catalog = JSON.parse(readFileSync(join(ROOT, 'app', '[lang]', '(protectedLayer)', 'tg', '_data', 'projects.json'), 'utf8'))
const SECTIONS = catalog.sections ?? []
const TREE = treeDir(ROOT)
const itemsOf = (section, group) => readItems(TREE, section, group)
const all = (w) => [...new Set(Object.values(w ?? {}).filter(Boolean))].join(' / ')
const sectionOf = (group) => SECTIONS.find((s) => (s.groups ?? []).some((g) => g.slug === group))?.slug ?? null
function placeOf(project) {
  const [g, i] = project.split('/')
  for (const s of SECTIONS) {
    const group = (s.groups ?? []).find((x) => x.slug === g)
    if (!group) continue
    const item = itemsOf(s.slug, g).find((x) => x.slug === i)
    return `${all(group.title)} › ${item ? all(item.title) : i}`
  }
  return project.replace('/', ' › ')
}
// 912-5: the calendar through its one pen (`lib/cron/pen.mjs`) — the same file the server's clock reads every minute
const CAL = elementDirOf(ROOT)
const checks = () => entryChecks(readSchedule(CAL))
const modeOf = () => (has('work') ? 'work' : 'nudge')
const whenOf = (s) => `${s.start} ${s.time}${whoseHour(s)}${s.repeat !== 'once' ? ` · ${s.repeat}${s.until ? ` until ${s.until}` : ''}` : ''}${dayLineOf(s)}`
/** Core step 1006-1: where the step is — one of the person's own places by the words said; 1009: else the place on their map that carries the name
 *  («Леруа», «аэропорт»), the nearest to their home — said to them, so a wrong one is corrected; else the words alone. → the entry's part, its
 *  point of today and what the agent is told. */
async function whereOf(said) {
  const places = said ? await listMyPlaces(sql) : []
  const p = placeNamed(places, said)
  if (!p) return { place: null, at: null, told: '' }
  // 1036-7: «Лондон», said in Madrid, is the city: neither a pub of this name near their home nor «паб Лондон» among their places
  const name = String(said).replace(/\s+/g, ' ').trim()
  if (!places.some((x) => x.name.toLowerCase() === name.toLowerCase()) && cityAbroad(name, sureZone())) return { place: { name }, at: null, told: '' }
  const at = placeOfEntry({ place: p.place }, places)
  if (p.why === 'kept') return { place: p.place, at: at?.lat === undefined ? null : at, told: '' }
  if (p.why === 'several') return { place: p.place, at: null, told: ` · «${p.place.name}» may be ${p.like.map((x) => `«${x}»`).join(', ')}: ask which one, then the same command with its whole name` }
  const found = await placeByName({ words: p.place.name, near: places.find((x) => x.mine && x.kind === 'home') ?? null, lang: LANG }).catch(() => null)
  if (found) {
    const place = { name: p.place.name, lat: found.lat, lon: found.lon }
    return { place, at: place, took: tookWords({ lang: LANG, word: p.place.name, name: found.name, address: found.address }), told: ` · «${p.place.name}» is taken as ${[found.name, found.address].filter(Boolean).join(', ')}: the node says it under your answer; another one — the same command with its fuller name` }
  }
  return { place: p.place, at: null, told: ` · «${p.place.name}» is not among their places: your next reply asks them to keep it by itself, never guess where it is` }
}
/** 1009: the hour is set as they said it, then the node's map says what comes of it — the words for the person wait for this matter's answer. */
async function saidOf(entry, took = null) {
  const said = await hourSaid(entry, took)
  // line 4: an hour that fits may still make a day of three trips where one would do — the engine looks at the whole day, the person decides by a press
  if (said.includes('IT DOES NOT FIT') || entry.event === 'agent-task' || entry.repeat !== 'once') return said
  const { offer } = await offerFor(sql, CAL, { at: firstAt(entry), file: entry.thread, state: 'new', env, lang: LANG }).catch(() => ({ offer: null }))
  return offer?.fresh ? `${said}\n===PROJECTS_OFFER=== that day can be lighter: «${offer.chat}» — the node asks them itself, a message of its own under your \`projects reply\` about this matter: never repeat it, never move these matters yourself` : said
}
async function hourSaid(entry, took = null) {
  await endAsksOf(sql, entry.thread, { env, lang: LANG }).catch(() => 0)
  const r = await entrySaid(sql, CAL, entry.id, { env, lang: LANG, took }).catch((e) => ({ line: null, alarm: false, away: clip(e?.message ?? e, 80) }))
  if (!r) return entry.what || entry.timeless || entry.event === 'agent-task' ? '' : `\n===PROJECTS_FIT=== not judged: it names no kind (${KINDS.slice(0, 5).join(', ')} … — --what)`
  if (r.away) return '\n===PROJECTS_FIT=== not checked: the node\'s map did not answer — set as said; never promise they make it'
  if (!r.line) return ''
  if (r.hour) return `\n===PROJECTS_FIT=== its hour is not known, and it is not theirs to choose: «${r.line}» — the node asks it with your \`projects reply\` about this matter, a line under your words: never repeat it`
  return `\n===PROJECTS_FIT=== ${r.alarm ? 'IT DOES NOT FIT' : 'it fits'}: «${r.line}» — the node says it to them with your \`projects reply\` about this matter${r.alarm ? ', a message of its own with the hours that fit' : ', a line under your words'}: never repeat it; an answer by another way — say it yourself`
}
/** What the person said about how long it takes — whole minutes, or nothing. */
const minutesSaid = () => (one('minutes') === null ? null : Number(one('minutes')))
/** …and how many of them are a queue before it begins (Roma, 2026-12-23, Telegram 4088). */
const waitSaid = () => (one('wait') === null ? null : Number(one('wait')))
const MODE_WORDS = { nudge: 'the person gets the words and the matter\'s link (node-notice, no model)', work: 'you wake for it with the matter\'s brief (agent-task)' }
const atOf = () => {
  const raw = one('at')
  if (raw === null) return null
  const far = raw.trim().startsWith('+') ? distanceOf(raw.trim().slice(1)) : null // 1036-3: «через два часа» — the moment itself
  if (far) return atMoment(Date.now() + far)
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw.trim()) ? parseAt(`${raw.trim()} ${CHECK_TIME}`) : null // 1006-1: a day named with no minute
  return (day ? { ...day, timeless: true } : parseAt(raw)) ?? fail('--at "YYYY-MM-DD HH:MM" — the minute on the person\’s clock, a day alone (count «tomorrow», «in two days» from the person\’s clock the node tells you), or a distance: --at "+2h"', 2)
}
/** The matter's nearest event while only its day was named, and now its hour comes for that same day (Roma, 2026-12-23, Telegram 4088: «завтра у меня приём у врача» — the
 *  hour is told later): what was said of it the first time stays — how long, where, what kind, the queue — unless it is said anew. */
const dayOnly = (plan, node, when) => {
  const own = entryOf(plan, node?.next_entry)
  return own && own.thread === node.id && own.timeless === true && own.enabled !== false && !when.timeless && own.start === when.start ? own : null
}
/** 1036-7: the very event that leads the matter, said again with another hour («перенеси на 12»): what was said of it stays, its place and the clock of its place too. Other words are another event. */
const sameEvent = (plan, node, step) => {
  const own = entryOf(plan, node?.next_entry)
  return own && own.thread === node.id && !isCheck(own) && own.enabled !== false && own.name.toLowerCase() === clip(step, 200).toLowerCase() ? own : null
}
/** 1036-7: by whose clock the hour goes — the zone named beside it (`--tz`, or what code read in their words), the place's, else theirs — and what the agent is told of it. `had` — the entry it moves: the
 *  hour of a London meeting is said by London's clock. */
function whoseClock(when, { place, at, repeat = 'once', tz = one('tz'), of = one('of'), had = null }) {
  const moved = when && had?.of && !tz && !when.at && !when.timeless ? { ...when, tz: had.said?.tz ?? had.tz, of: had.of } : null
  const hour = moved ?? placeHour(when, { tz, of, place: at ?? place, repeat, zone: sureZone(), lang: LANG })
  const blind = place && !tz && !hour.of && !hour.at && !hour.timeless && !zoneOfPlace(at ?? place)
  return { hour, told: blind ? ` · nobody knows where «${place.name}» is, so its hour is by their own clock: when it is in another country — the same command with --tz <its zone>, as Europe/London` : '' }
}
const wallsOf = (entry) => { const words = bothWalls(entry, { lang: LANG }); return words ? `\n===HOUR=== say it so: «${words}»` : '' }
/** 912-5, core step 993-10 item 7: the matter's nearest event on the clock, and its next contact by place gives way (918) — one fact (1011-2). One writer for `next --at` and for a time the router read in the words. */
async function nextAt(id, step, when, { mode = 'nudge', say = null, repeat = 'once', until = null, minutes = null, where = null, what = null, wait = null, tz } = {}) {
  const plan = readSchedule(CAL), node = await getNode(sql, id)
  const had = dayOnly(plan, node, when) ?? sameEvent(plan, node, step)
  const kept = had?.place && !where ? placeOfEntry(had, await listMyPlaces(sql)) : null
  const { place, at, told, took } = kept ? { place: had.place, at: kept.lat === undefined ? null : kept, told: '', took: undefined } : await whereOf(where)
  const whose = whoseClock(when, { place, at, repeat, tz, had: where ? null : had })
  const r = await leadAt(sql, CAL, id, { step, at: whose.hour, mode, say, repeat, until, minutes: minutes ?? had?.minutes ?? null, place, what: what ?? had?.what ?? null, wait: wait ?? (minutes === null ? had?.wait ?? null : null) }, { keepAt: at })
  const ended = r.ended.map((x) => ` · the place plan ${x} gave way`).join('')
  return { ...r, ended, told: `${told}${whose.told}${await saidOf(r.entry, took)}${wallsOf(r.entry)}` }
}
/** 912-5: a planned event on its own clock. One writer for
 *  `event --at` and for a time the ears heard beside an agreed one (993-10 item 11). */
async function stepAt(id, fields, when, { mode = 'nudge', say = null, repeat = 'once', until = null, minutes = null, where = null, what = null, wait = null, tz } = {}) {
  const { place, at, told, took } = await whereOf(where), whose = whoseClock(when, { place, at, repeat, tz })
  const r = await addPlanned(sql, CAL, id, fields, { hour: { at: whose.hour, mode, say, repeat, until, minutes, place, what, wait }, spot: place ? { name: place.name, ...(at ? { lat: at.lat, lon: at.lon } : {}) } : null })
  return { ...r, told: `${told}${whose.told}${await saidOf(r.entry, took)}${wallsOf(r.entry)}` }
}
/** 1036-7: the clock code hears in their words beside the hour → the zone for `whoseClock`, or null. A clock that was named and stands in no table is never let pass: an executor names its zone. */
const heardClock = (words) => {
  const c = clockInWords(words)
  if (c?.unknown) throw new Error(`they named a clock code does not know («${clip(c.unknown, 60)}») — the same hour with --tz <its zone>, as Europe/London`)
  return c?.own ? sureZone() : c?.tz ?? null
}
/** Core step 993-10 item 11: the time the person named in the matter's own chat, set by code at the matter's one answer — never when somebody
 *  named a time after those words (the executor in this run may know better: «напомни за час до»), the matter is closed, or it was made quiet
 *  after them. 🔒 An agreed time ahead is never replaced (no matter is lost): the new one stands beside it as a planned event.
 *  → { line, said }: the line under the answer, or null, and the words for the run's own output. */
async function heardTime(node, { at: raw, since, said, spot = null, minutes = null, what = null, wait = null }, where = null) {
  const left = (why) => ({ line: null, said: ` · the time in their words is left alone: ${why}` })
  const minute = parseAt(raw.length === 10 ? `${raw} ${CHECK_TIME}` : raw)
  const when = minute && raw.length === 10 ? { ...minute, timeless: true } : minute
  if (!when) return left('it is no minute')
  if (isClosed(node.state)) return left(`the matter is ${node.state}`)
  const plan = readSchedule(CAL)
  if (timeNamedSince(plan, node.id, since)) return left('a time was set after them')
  if (isQuiet(node) && (await listEvents(sql, node.id)).some((e) => e.kind === 'decided' && e.at >= Math.floor(since / 1000))) return left('the matter was made quiet after them')
  const words = clip(said || node.title, 200)
  const own = entryOf(plan, node.next_entry)
  const day = dayOnly(plan, node, when) // its day stands already and this is the hour of it: no step beside
  const agreed = !day && Boolean(own && own.thread === node.id && !isCheck(own) && own.enabled !== false && !passed(own))
  try {
    const { entry } = agreed ? await stepAt(node.id, { kind: 'said', text: words, source: { channel: 'agent', session: env.CLAUDE_SESSION_ID ?? null } }, when, { where: spot ?? where, minutes, what, wait, tz: heardClock(said) }) : await nextAt(node.id, day ? day.name : words, when, { where: spot ?? where, minutes, what, wait, tz: heardClock(said) })
    return { line: remindLine(LANG, entry), said: ` · their time set by code: ${whenOf(entry)}${agreed ? ', an event beside the agreed nearest one' : ''} · calendar entry ${entry.id}` }
  } catch (e) { return left(clip(e?.message ?? e, 160)) }
}
/** 914: the matter's check on the clock now — tomorrow at 10:00, the matter's unfired next entry gives way; the calendar first, the matter
 *  second, the calendar rolled back when the matter refuses. Returns the entry. */
const armNow = (file, step = file.next_step) => armCheck(sql, CAL, file, new Date(), step)
const CHECK_SAY = `say it in this same answer, the day and the hour in words — «напомню завтра в ${CHECK_TIME} — или назови своё время» — and the time they name replaces it`
const href = (project, id) => `/${LANG}/tg/projects/${project}${id ? `/${id}` : ''}`
const dateOf = (unix) => (unix ? wallOf(new Date(unix * 1000)) : '—')
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const numbers = (n) => `${n.records} record(s) · ${n.withTasks} with tasks · ${n.today} today`
const at = async (id) => `${placeOf((await getNode(sql, id)).project)} › ${(await pathOf(sql, id)).map((p) => p.title).join(' › ')}`
/** A catalog's title in the person's language (a plain string, or one per language). */
const titleIn = (t) => (typeof t === 'string' ? t : t?.[LANG] ?? t?.en ?? Object.values(t ?? {}).find(Boolean) ?? '')
/** 971-2: the matter's card — its place in words (section › group › item › folders), its numbers, the answer's gist and the run's model;
 *  the photo is the matter's snippet: its title and (971-4) its drawn cover — `picture` given, or read from the storage. */
const matterCard = (id, c) => matterCardOf(sql, { env, root: ROOT, lang: LANG }, id, c)
/**
 * 983-7 (Roma 2004–2006: «сделай кнопку» → «передал строителю», the progress comes as a card): the card of a build — the matter card's path
 * and photo, its own lines (`lib/projects/build-card.mjs`). `build` — its state kept on the card's message: { state, startedAt, order, waits?,
 * failed?, endedAt?, gist? }; the steps are the matter's own. `shot` — the builder's 390-px picture of the changed place, the end card's photo.
 */
async function buildCard(id, build, shot = null) {
  const node = await getNode(sql, id)
  const [g, i] = String(node.project).split('/')
  const section = SECTIONS.find((s) => (s.groups ?? []).some((x) => x.slug === g)) ?? null
  const group = section?.groups.find((x) => x.slug === g) ?? null
  const item = section ? itemsOf(section.slug, g).find((x) => x.slug === i) : null
  const folders = (await pathOf(sql, id)).slice(0, -1).map((p) => p.title)
  const levels = [titleIn(section?.title), titleIn(group?.title), item ? titleIn(item.title) : i, ...folders].filter(Boolean)
  const steps = (await listEvents(sql, id)).filter((e) => e.status)
  const now = steps.find((e) => e.status === 'active') ?? steps.find((e) => e.status === 'planned')
  // 993-11-3: the steps themselves ride too — the Projects chat draws them as the card's checklist (✅ ⏳ ○)
  const { caption, buttons, card } = buildCardOf({ lang: LANG, zone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: Date.now(), section: section?.slug ?? '', levels, ...build,
    steps: { done: steps.filter((e) => e.status === 'done').length, all: steps.length, now: now?.text ?? null }, model: 'opus', effort: 'max', chatHref: href(node.project, node.id),
    items: steps.map((e) => ({ text: e.text, state: e.status })) })
  const photo = shot ?? await renderSnippet({ title: node.title, description: '', picture: await coverPicture(id), root: ROOT, label: labelOf('build', LANG), colors: BUILD_COLORS })
  return { photo, caption, buttons, card }
}
/** The build's card that stands in the person's chat: { id, tg, build } or null. */
async function standingBuild(id) {
  const c = await lastCard(sql, id).catch(() => null)
  return c?.metadata?.build && c.metadata.tg ? { id: c.id, tg: c.metadata.tg, build: c.metadata.build } : null
}
/** The order's card: sent, kept as the matter's one card. → a few words for the command's line */
async function sendBuildCard(id, chat, build) {
  if (!chat) return ' · no Telegram chat named: no card'
  const card = await buildCard(id, build)
  const c = await sendCard(env, { chat, ...card })
  if (!c.ok) return ` · the card was not sent (${clip(c.detail, 100)})`
  const k = await keepReply(sql, { files: [id], chat, messageId: c.messageId, text: build.order, run: { model: 'opus', effort: 'max', build }, card: true, rows: cardRowsOf(card.buttons), chatCard: card.card })
  const one = k.error ? null : await leaveOneCard(sql, env, { file: id, chat, keep: c.messageId, lang: LANG }).catch(() => null)
  // its cover is drawn like a matter's (Roma 1322: «в момент создания дела»); the drawing edits this card when it is ready
  const drawing = await coverAsk(id)
  return ` · its card is in the chat${one && one.deleted + one.folded ? `, ${one.deleted + one.folded} earlier card(s) of it gone` : ''}${drawing} — the card is your answer of the turn: send nothing after it`
}
/** The standing card in a new state, edited in place — no new message, no sound. → whether it changed */
async function editBuildCard(id, change) {
  const s = await standingBuild(id)
  if (!s || s.build.state === 'done') return false
  const build = { ...s.build, ...change }
  for (const k of Object.keys(change)) if (change[k] === undefined) delete build[k]
  const card = await buildCard(id, build)
  const r = await editCard(env, { chat: s.tg.chat, messageId: s.tg.msg, ...card })
  if (r.ok) {
    await markCardBuild(sql, s.id, build)
    // 993-11-3: the Projects chat's copy of the card moves in place too — the same message, its words kept, its card and keys new
    const was = await getMessage(sql, s.id).catch(() => null)
    const text = was?.parts?.find((p) => p.type === 'text')?.text ?? build.order
    await replaceParts(sql, s.id, partsOf({ text, rows: cardRowsOf(card.buttons), into: id, card: card.card })).catch(() => false)
  }
  return r.ok
}

/** 971-4: the matter's drawn cover from the storage, or null — no cover yet, no storage, or it did not answer (the card keeps its words). */
const coverPicture = (id) => coverOf(sql, env, id)
/** 971-4 (Roma 1322: «Пусть это происходит в момент создания дела»), 972-7 (1512: «на любом следующем шаге проверить существуют или нет
 *  картинки»): a matter with no picture and no run at work gets its cover run — the core starts it with no conversation (`why: 'cover'`)
 *  and the model by the weekly remainder; → a few words for the command's line. */
async function coverAsk(id) {
  try {
    const r = await coverStep(sql, { id, title: (await getNode(sql, id)).title }, { env, root: ROOT })
    if (!r.asked) return r.drawing ? ' · its cover is being drawn' : ''
    return r.ok ? ` · its cover is being drawn${r.queued ? ` (after ${r.queued} run(s))` : ''} — the card shows it when it is ready` : ` · no cover run (${clip(r.reason, 100)})`
  } catch (e) {
    return ` · no cover run (${clip(e?.message ?? e, 100)})`
  }
}

let store
try { store = sqlFor(ROOT, env) } catch (e) { fail(e.message) }
const { sql } = store
const graph = graphFor(env)
const vectors = vectorsFor(env)
try { await ensureTables(sql) } catch (e) { fail(`the database does not answer (${store.where}): ${e.message}`) }

async function mirror() {
  try {
    const r = await flush({ sql, learn: graph.learn, vectors, placeOf, skeleton: skeletonGraph(SECTIONS, itemsOf) })
    if (r.threads || r.tree) console.log(`===PROJECTS_MIRRORED=== ${r.threads} node(s), ${r.events} event(s)${r.tree ? ', the tree' : ''} → the graph space «projects»${r.cards ? ` · ${r.cards} card(s) → the vectors «threads»` : ''}`)
    return true
  } catch (e) {
    console.log(`===PROJECTS_MIRROR_OWED=== the graph did not take it (${clip(e.message, 200)}); the database keeps everything, the mirror catches up on the next run or \`npm run projects -- mirror\``)
    return false
  }
}

async function cardLines(t, last) {
  const lines = [`${t.title} · ${t.state} · id ${t.id}`, `   at: ${await at(t.id)}`]
  if (last) lines.push(`   last: ${last.kind}${last.status !== 'done' ? ` (${last.status})` : ''} ${dateOf(last.at)} — ${clip(last.text, 160)}`)
  if (t.next_step || t.next_entry) lines.push(`   next: ${t.next_step ?? '—'}${t.next_entry ? ` (calendar entry ${t.next_entry})` : ''}`)
  if (t.summary) lines.push(`   gist: ${t.summary}`)
  lines.push(`   page: ${href(t.project, t.id)}`)
  return lines
}

if (cmd === 'find') {
  const text = plain.join(' ').trim()
  if (!text) fail('find needs the person\'s words', 2)
  const scope = one('in')
  if (scope && !projectOf(scope)) fail('--in is <group>/<item>', 2)
  await mirror()
  let r
  try { r = await find({ sql, ask: graph.ask, text, project: scope }) } catch (e) { fail(`the database does not answer: ${clip(e.message, 200)}`) }
  console.log(`===PROJECTS_FIND=== «${clip(text, 80)}» → ${r.candidates.length ? `${r.candidates.length} matter(s)` : 'no matter'}${r.graph === 'ok' ? '' : ` · by words only — the graph did not answer (${clip(r.graph, 120)})`}`)
  for (const [n, c] of r.candidates.entries()) {
    const [head, ...more] = await cardLines(c.thread, (await listEvents(sql, c.thread.id))[0])
    console.log([`${n + 1}. ${head}`, ...more].join('\n'))
  }
  if (r.places.length) {
    const words = []
    for (const p of r.places) {
      const [g, i, id] = p.split('/')
      words.push(id ? `${await at(id)} (${p})` : i ? `${placeOf(p)} (${p})` : p)
    }
    console.log(`places that fit: ${words.join(' · ')}`)
  }
  // 993-13: the live matters come first; a closed one only fills what they leave
  if (r.candidates.some((c) => isClosed(c.thread.state))) console.log('a done or cancelled one is closed — say so; it opens again only on their word: npm run projects -- state <id> open')
  if (!r.candidates.length) console.log('nothing close enough: a new matter — add it at the place that fits, and say where it went')
  else if (r.candidates.length > 1) console.log('two or more close: ask the person one question with their titles, never guess')
  process.exit(0)
}

if (cmd === 'show') {
  const project = projectOf(plain[0])
  if (!project) fail('show <group>/<item> [--in <folder id>]', 2)
  const folder = one('in')
  if (folder && (await getNode(sql, folder))?.kind !== 'folder') fail(`no folder «${folder}»`, 2)
  const list = await children(sql, { project, parent: folder })
  const n = await numbersOf(sql, await filesUnder(sql, folder ? { folder } : { project }), checks())
  console.log(`===PROJECTS_SHOW=== ${folder ? await at(folder) : placeOf(project)} · ${numbers(n)} · page ${href(project, folder)}`)
  for (const t of list) console.log(t.kind === 'folder' ? `▸ ${t.title} · folder · id ${t.id}` : `- ${t.title} · ${t.state} · ${dateOf(t.last_event)} · id ${t.id}`)
  if (!list.length) console.log('empty: npm run projects -- folder … or add …')
  process.exit(0)
}

// 993-13 (Roma 3519: «список существующих проектов, сколько там всего было дел, сколько из них совершены сколько в активной фазе»):
// the whole tree in one call — two queries, no model; the live matters with their ids, newest first (`--json`: every one of them)
const OVERVIEW_LIVE = 5
if (cmd === 'maps') {
  const { mapsNow } = await import('../lib/maps/areas.mjs')
  const { askAreas } = await import('../lib/maps/engine.mjs')
  // an agent's shell holds none of the element's keys (✗ 2026-12-23: «this node has no maps engine» beside a loaded map): the engine is
  // asked with the element's own environment
  const ask = (action, input) => askAreas(action, input, { env })
  const { areas, away } = await mapsNow(sql, { ask, lang: LANG })
  const line = (a) => `«${a.name}» ${a.state}${a.state === 'loading' ? ` ${a.percent} %` : a.state === 'failed' ? ` (${a.why ?? '?'})` : ''}${a.bytes ? `, ${sizeWords(a.bytes, 'en')}` : ''}`
  console.log(`===PROJECTS_MAPS=== ${areas.length ? areas.map(line).join(' · ') : 'no street map is loaded'}${away === 'none' ? ' · this node has no maps engine (provides: areas) — npm run need' : away ? ' · the engine does not answer now, the list is the last known' : ''}`)
  if (!areas.length && away !== 'none') console.log('a road or a map is asked — say in one line that it needs a map and give the button: npm run projects -- reply "<…>" --chat <chat id> --open "maps:<the smallest area that is enough>"')
  process.exit(0)
}

if (cmd === 'overview') {
  const items = SECTIONS.flatMap((s) => (s.groups ?? []).flatMap((g) => itemsOf(s.slug, g.slug).map((i) => ({ project: `${g.slug}/${i.slug}`, place: `${titleIn(s.title)} › ${titleIn(g.title)} › ${titleIn(i.title)}` }))))
  let o
  try { o = await overviewOf(sql, items) } catch (e) { fail(`the database does not answer: ${clip(e.message, 200)}`) }
  if (has('json')) { console.log(JSON.stringify(o)); process.exit(0) }
  const by = (c) => STATES.filter((st) => c[st]).map((st) => `${st} ${c[st]}`).join(' · ') || 'none'
  console.log(`===PROJECTS_OVERVIEW=== ${o.totals.all} matter(s): ${by(o.totals)} · in ${o.items.length} item(s)${o.empty ? `; ${o.empty} of ${o.listed} item(s) hold none` : ''}`)
  for (const it of o.items) {
    console.log(`${it.place === it.project ? it.project : `${it.place} (${it.project})`} · ${it.counts.all}: ${by(it.counts)}`)
    for (const m of it.live.slice(0, OVERVIEW_LIVE)) console.log(`  - «${clip(m.title, 100)}» · ${m.state} · ${dateOf(m.last)}${m.next ? ` · next: ${clip(m.next, 80)}` : ''} · id ${m.id}`)
    if (it.live.length > OVERVIEW_LIVE) console.log(`  … ${it.live.length - OVERVIEW_LIVE} more live: npm run projects -- show ${it.project}`)
  }
  console.log(o.totals.all ? 'a live matter: npm run projects -- brief <id>; an item: show <group>/<item>; every live id: overview --json' : 'no matter yet: a trouble that lives in time — propose it (npm run projects -- propose …)')
  process.exit(0)
}

// 912-4 (Roma 3630): the answer with buttons — a matter opens its chat page, a folder its level, `group/item` the item where «＋ Добавить»
// starts a new matter. The words are the agent's whole answer of the turn: the node keeps only the last reply of a turn, so nothing after it.
if (cmd === 'reply') {
  const text = plain.join(' ').trim()
  const chat = one('chat')
  const opens = many('open')
  const gist = one('gist')
  if (!text || !chat || !opens.length) fail('reply "<your answer>" --chat <chat id> --open <matter id | folder id | group/item | artifact id | proposal id | design | design:site | design:<matter id>> [--open …] [--gist "<one paragraph>"] [--place-ask "<kind of place>"]', 2)
  if (opens.length > BUTTONS_MAX) fail(`at most ${BUTTONS_MAX} buttons: one clearly nearer → one, close → two or three`, 2)
  const buttons = []
  const files = []
  let other = false   // 971-2: a folder, an item or a design among the buttons — the answer stays a message
  for (const o of opens) {
    // 950-6: a design answer lands on its canvas — the studio's screen, never plain words about a design
    if (/^design(:|$)/.test(o)) {
      const id = o.startsWith('design:') && o !== 'design:site' ? o.slice('design:'.length) : null
      const b = studioOpenOf(o, LANG, id && isId(id) ? await getNode(sql, id) : null)
      if (!b) fail(`no studio screen «${clip(o, 60)}» — design · design:site · design:<matter id> (a matter of the tree)`, 2)
      buttons.push(b)
      other = true
      continue
    }
    // core step 996 (Roma, 2026-12-22, Telegram 3703: «отвечать пользователю требованием установить нужные карты»): the person loads a map, with
    // its weight before their eyes — the answer only opens the screen with the place filled in
    if (/^maps(:|$)/.test(o)) { buttons.push(loadButton(LANG, clip(o.slice('maps:'.length), 80) || null)); other = true; continue }
    const project = projectOf(o)
    if (project) { buttons.push({ label: `＋ ${placeOf(project)}`, href: href(project) }); other = true; continue }
    const node = isId(o) ? await getNode(sql, o) : null
    // 912-7: an artifact opens its own page — the matter's result straight from the chat
    const art = !node && isId(o) ? await getArtifact(sql, o) : null
    const owner = art ? await getNode(sql, art.thread) : null
    // 968-G1a-1: an answer that gives an artifact is talk of its matter — kept there, never in `general`
    if (art && owner) { buttons.push({ label: `📄 ${art.title}`, href: `${href(owner.project, owner.id)}/${art.id}` }); if (!files.includes(owner.id)) files.push(owner.id); continue }
    // 972 (Roma 1478–1480): a PROPOSAL of `propose` — its button «<emoji> <title> — уточнить» opens the start window; no matter yet
    const draft = !node && !art ? await draftOf(sql, o) : null
    if (draft) {
      if (draft.chosen) fail(`the proposal «${clip(draft.title, 60)}» was decided already (${draft.chosen}${draft.file ? `, matter ${draft.file}` : ''}) — never offer it again`, 2)
      buttons.push(choiceButtonOf({ lang: LANG, section: sectionOf(String(draft.project).split('/')[0]), title: draft.title, id: draft.id }))
      other = true
      continue
    }
    if (!node) fail(`no matter, folder, item, artifact or proposal «${clip(o, 60)}»`, 2)
    if (node.kind === 'file' && !files.includes(node.id)) files.push(node.id)
    if (node.kind !== 'file') other = true
    buttons.push({ label: `${node.kind === 'folder' ? '📁' : '💬'} ${node.title}`, href: href(node.project, node.id) })
  }
  const run = runModelOf(process.env)
  // 1009: what the node's map said about the hours set in this turn — a line under the answer, or a question of its own after it, by code
  const daySaid = async () => (files.length ? await takeSaid(sql, { files, lang: LANG }).catch(() => ({ lines: [], asks: [] })) : { lines: [], asks: [] })
  let day = await daySaid()
  const under = (words) => [words, ...day.lines].join('\n\n')
  /** The questions of the day, each its own message. */
  const askDay = async () => {
    const said = []
    for (const ask of day.asks) {
      const q = await sendDayAsk(sql, env, { chat, files, ask })
      said.push(q.ok ? ` · the day's question under it (${q.detail})` : ` · the day's question was not sent (${clip(q.detail, 80)}) — say it yourself: ${ask.text}`)
    }
    return `${day.lines.length ? ' · the day said under it' : ''}${said.join('')}`
  }
  // 971-2 (Roma 1348–1391): an answer about ONE matter is its card — one photo message of the eight parts; the full answer is kept in
  // the matter's talk, where «💬 В Проекты» leads. A card Telegram refused → the same answer as a message below: it is never lost.
  let note = ''
  // 983-7: the builder's answer ends its build — a NEW card, the phone rings once: ✅ with its picture of the changed place, or ❌ and why
  const building = !other && files.length === 1 ? await standingBuild(files[0]) : null
  if (building) {
    let shot = null
    if (one('shot')) {
      const sharp = (await import('node:module')).createRequire(import.meta.url)('sharp')
      try { shot = await sharp(readFileSync(one('shot'))).resize({ width: 960, height: 1280, fit: 'cover', position: 'top' }).png().toBuffer() } catch (e) { fail(`--shot «${clip(one('shot'), 80)}»: ${clip(e?.message ?? e, 120)}`, 2) }
    }
    const end = { ...building.build, state: rest.includes('--failed') ? 'failed' : 'done', endedAt: Date.now(), gist: gist ?? null, ...(rest.includes('--failed') ? { failed: gist ?? text } : {}) }
    const card = await buildCard(files[0], end, shot)
    const c = await sendCard(env, { chat, ...card })
    if (c.ok) {
      const k = await keepReply(sql, { files, chat, messageId: c.messageId, text, run: { ...run, build: end }, gist, card: true, rows: cardRowsOf(card.buttons), chatCard: card.card })
      await leaveOneCard(sql, env, { file: files[0], chat, keep: c.messageId, lang: LANG }).catch(() => null)
      console.log(`===PROJECTS_REPLY=== the build's end card (${end.state}${shot ? ', with its picture' : ''}) · ${c.detail}${k.chat ? ` · chat ${k.chat}` : ''} — this message is your answer of the turn: send nothing after it`)
      process.exit(0)
    }
  }
  // core step 993-5-7 (Roma, 2026-12-21, Telegram 3357: «каждый раз … ты будешь удалять старые сообщения и отправлять мне новые? Вместо
  // того чтобы сюда ответил секретарь?»; 3362 «Делай»): the matter's executor — the secretary — answers the person's words as TALK: a plain
  // message «📋 Секретарь · <matter>», the full answer, one button into the matter; nothing of the feed is deleted. The photo card stays for
  // the face's own answers about a matter and for a build's end.
  // 993-9: the face asks about a place too (Roma 3422: «оба должны уметь работать с геопозицией») — then its answer is this message, not
  // the photo card (a card holds one row of buttons), with no secretary's voice line
  const secretary = roleOf(env) === 'matter'
  if (!other && files.length === 1 && (secretary || one('place-ask') || day.lines.length || day.asks.length)) {
    const node = await getNode(sql, files[0])
    const voice = secretary ? `📋 ${LANG === 'ru' ? 'Секретарь' : 'Secretary'} · ${node?.title ?? files[0]}` : null
    // core step 993-6 (Roma 3399): the card's buttons came back — «💬 В Проекты» · «📄 В артефакты», and the two other models below
    let into = feedButtons({ lang: LANG, chatHref: buttons[0].href, artifacts: await listArtifacts(sql, files[0]), model: run.model ?? null })
    // core step 993-9 (Roma 3426, 3440): `--place-ask "<kind>"` — a new place where it happened: the question under the answer, three
    // windows above the feed's rows; a place already kept or declined asks nothing (my-places.mjs)
    // core step 993-10: the router's note for this answer (taken once) — code, not the executor, asks the place and «когда?», and says
    // sorry with «⬆️ Подумать глубже» first when the person was displeased; an executor's own --place-ask still counts
    const note = secretary ? takeNote(env.SERVICE_DATA_DIR, files[0]) : null
    const timed = note?.time && node ? await heardTime(node, note.time, note.place) : null
    // 1009: the hour set a moment ago was asked of the map too — its words go with this very answer
    if (timed?.line) { const more = await daySaid(); day = { lines: [...day.lines, ...more.lines], asks: more.asks } }
    // core step 1006-1: an event on the clock names a place nobody has on the map — asked once by code, never guessed
    const waits = waitingPlace(readSchedule(CAL), files[0], (s) => !passed(s))
    const kind = one('place-ask') || note?.place || waits
    let ask = null
    let askId = null
    let asked = ''
    if (kind && !day.asks.length) {
      const a = await askPlace(sql, { thread: files[0], kind, person: { who: chat, alone: (botOf(env)?.allowed.length ?? 0) < 2 } })
      if (a && !(a.again && a.kind === waits)) { askId = a.id; ask = placeAskOf({ lang: LANG, ask: a.id, kind: a.kind, ahead: a.kind === waits && a.kind !== note?.place }); asked = ` · the place question «${a.kind}» (${a.id})${one('place-ask') ? '' : a.kind === note?.place ? ', read by the router' : ', the nearest event names it'}` }
      else asked = ` · no place question: that place ${a ? 'is asked about already' : 'is kept or was declined'}`
    }
    const shaped = shapeAnswer({ lang: LANG, text: under(text), buttons: into, note, asked: ask, told: timed?.line ?? null })
    asked += timed?.said ?? ''
    const said = shaped.said
    into = shaped.buttons
    if (note?.place && !note.timed) asked += ' · «когда?» asked: no time was said'
    if (note?.displeased) asked += ' · a short apology and «⬆️» first: the router read displeasure'
    const r = await sendWithButtons(env, { chat, text: said, buttons: into, voice, max: 4 })
    if (!r.ok) fail(`not sent — ${r.detail}; answer in plain words with the reply tool instead${timed?.line ? `, with this line: ${timed.line}` : ''}`)
    // core step 993-11-1: the answer's keyboard kept with it — the matter's chat in Projects draws it under the bubble
    const k = await keepReply(sql, { files, chat, messageId: r.messageId, text: said, run, gist, rows: rowsOf(into, 4) })
    // core step 993-15 (Roma 3524: «интерактивные кнопки нужно отправлять вторым сообщением»): the place question is its OWN message right
    // under the answer, kept with the question's id; once answered, the place door turns only it into the outcome's words (closeAsk)
    if (shaped.ask) {
      const q = await sendWithButtons(env, { chat, text: shaped.ask.text, buttons: shaped.ask.buttons, max: 4 })
      if (q.ok) { await keepReply(sql, { files, chat, messageId: q.messageId, text: shaped.ask.text, rows: rowsOf(shaped.ask.buttons, 4), ask: askId }); asked += ` · its own message (${q.detail})` }
      else asked += ` · the place question was not sent (${clip(q.detail, 80)})`
    }
    asked += await askDay()
    console.log(`===PROJECTS_REPLY=== ${secretary ? "the secretary's" : 'the matter\'s'} message${asked} · ${r.detail}${k.chat ? ` · chat ${k.chat}` : ` · not kept in the chat (${clip(k.error, 80)})`} — this message is your answer of the turn: send nothing after it`)
    process.exit(0)
  }
  if (!other && files.length === 1) {
    const card = await matterCard(files[0], { text, gist, run })
    const c = await sendCard(env, { chat, ...card })
    if (c.ok) {
      const k = await keepReply(sql, { files, chat, messageId: c.messageId, text, run, gist, card: true, rows: cardRowsOf(card.buttons) })
      // 972-7 (Roma 1502): one matter — one card in the chat, this one; its earlier cards leave
      const one = k.error ? null : await leaveOneCard(sql, env, { file: files[0], chat, keep: c.messageId, lang: LANG }).catch(() => null)
      const left = one && one.deleted + one.folded ? ` · ${one.deleted + one.folded} earlier card(s) of it gone` : ''
      const drawing = await coverAsk(files[0])
      console.log(`===PROJECTS_REPLY=== the matter's card · ${c.detail}${k.chat ? ` · chat ${k.chat}` : ` · not kept in the chat (${clip(k.error, 80)})`}${left}${drawing} — this message is your answer of the turn: send nothing after it`)
      process.exit(0)
    }
    note = ` · the card was refused (${clip(c.detail, 120)}), sent as a message`
  }
  const r = await sendWithButtons(env, { chat, text: under(text), buttons })
  if (!r.ok) fail(`not sent — ${r.detail}; answer in plain words with the reply tool instead`)
  // 968-A4: the answer is talk — kept in this element's chat store, in the chat of the one matter it opens (keepReply)
  const k = await keepReply(sql, { files, chat, messageId: r.messageId, text: under(text), run, gist, rows: rowsOf(buttons) })
  note += await askDay()
  const kept = k.chat ? ` · chat ${k.chat}` : ` · not kept in the chat (${clip(k.error, 80)})`
  console.log(`===PROJECTS_REPLY=== sent with ${buttons.length} button(s) · ${r.detail}${kept}${note} — this message is your answer of the turn: send nothing after it`)
  process.exit(0)
}

// 983-8: the core's word about a build while none of it runs — its card says it waits, works again or could not start (`npm run builder -- told`)
if (cmd === 'build-told') {
  let t = {}
  try { t = JSON.parse(plain[0] ?? '') } catch { fail('build-told \'{"chat":"<matter id>","what":"waits|started|failed","why":"…","until":<ms>}\'', 2) }
  const why = { 'no-port': 'нет свободного порта для просмотра страницы', 'no-builder': 'у элемента ещё нет строителя', npm: 'не поставились зависимости', 'npm-ci': 'не поставились зависимости', worktree: 'не сделалась копия кода', 'main-busy': 'в главной папке идёт чужое слияние', memory: 'не хватает памяти' }
  const change = t.what === 'waits' ? { state: 'waits', waits: { why: t.why, until: t.until ?? null } }
    : t.what === 'started' ? { state: 'building', waits: undefined }
      : t.what === 'failed' ? { state: 'failed', failed: `Не вышло начать: ${why[t.why] ?? t.why ?? 'причина неизвестна'}. Скажи «продолжай» — попробую снова.` } : null
  if (!change || !isId(String(t.chat ?? ''))) fail('what is waits, started or failed; chat is the matter of the build', 2)
  const moved = await editBuildCard(t.chat, change).catch((e) => fail(clip(e?.message ?? e, 160)))
  console.log(moved ? `===BUILD_TOLD=== ${t.chat} · ${t.what}` : `===BUILD_TOLD_NOT=== ${t.chat}: no card of it stands`)
  process.exit(0)
}

/** The core lets three thoughts of an element run at once (`decide-run.cjs`). */
const SIDE_BY_SIDE = 3
/** 1011-6: the words are kept — thought over now, by this very command, and what the person is asked goes into their chat; the server's minute does the same for whatever is left. Prints the outcome in one line and ends.
 *  `ids` — the fact, or the several plans of one message: they are thought over side by side (1011-14; Roma, 4466), `several` — the outcome names each. `inviting` — the way in, on its way. */
async function planTurn(ids, inviting = null, several = false) {
  const io = liveIo({ sql, dir: CAL, root: ROOT, env, lang: LANG }), now = () => Math.floor(Date.now() / 1000), from = now(), end = Date.now() + 75_000, list = [ids].flat()
  let facts = []
  for (;;) {
    const turns = await Promise.allSettled(list.slice(0, SIDE_BY_SIDE).map(() => work(sql, CAL, io, { live: true }))), broken = turns.find((t) => t.status === 'rejected')
    if (broken && !several) throw broken.reason
    if (broken) console.error(`[engine] one of the plans waits for the server's minute: ${clip(broken.reason?.message ?? broken.reason, 160)}`)
    facts = await Promise.all(list.map(async (id) => (await sql('SELECT * FROM tg_facts WHERE id = ?', [id]))[0]))
    if (broken || Date.now() > end || !facts.some((f) => f?.state === 'new' && !(f.held > now()))) break
    await new Promise((r) => setTimeout(r, 1000)) // another hand thinks it over this very second
  }
  const invited = await inviting // it went while the head was thinking
  const outs = await Promise.all(facts.map(async (f) => {
    const a = f?.state === 'done' ? JSON.parse(f.answer ?? '{}') : { road: 'waits' }, file = f?.matter ? await getNode(sql, f.matter) : null
    // 1011-11: what is asked stands in the planner's own chat; in the bot the person has only the way in. A question that waits for the answer to another one is asked there too, after it
    const asks = file ? Boolean((await sql("SELECT id FROM tg_questions WHERE matter = ? AND live = 1 AND state = 'open' LIMIT 1", [file.id]))[0]) : false
    // 1036-4: it waits for the clock, and the bot has asked them itself; a reminder that waited for anything has sent its own line
    const clock = a.road === 'waits' && f?.why === 'clock'
    const reply = clock || (a.road === 'reminder' && f.why) ? null : a.road === 'reminder' ? io.reminded(a) : a.road === 'waits' ? (LANG === 'ru' ? '🗓 Записал. Подумаю и вернусь с вопросом чуть позже.' : '🗓 Noted. I will think it over and come back with a question a little later.') : null
    return { road: a.road, file, asks, reply, clock, there: file ? await talkedHere(sql, file.id) : false }
  }))
  // 1036-4: whose clock it is comes before everything else — the invitation goes and comes back once they have answered
  // 1011-14: nothing had to be asked — the invitation goes, the reminder or the card says it all; the core's own message only gives its button back
  const goes = invited && !outs.some((o) => o.asks || (o.road === 'waits' && !o.clock)), door = !invited ? 'free' : !goes ? 'stands' : (await closeDoor(env, { of: list, keep: several })) || !several ? 'free' : 'stands'
  if (outs.every((o) => o.road === 'face')) fail('this node has no planner behind its door yet: propose or add the matter as your instruction says')
  // `way` — `said` is the way into the planner alone: a word of the talk, nothing that was done
  const row = (o, said, way = false) => ({ road: o.road, matter: o.file?.id ?? null, title: o.file?.title ?? null, said, ...(way ? { way: true } : {}), ...(o.reply ? { reply: o.reply } : {}) })
  if (several) console.log(`===PROJECTS_PLANNED=== ${JSON.stringify({ road: 'several', door, said: [], plans: outs.map((o) => row(o, o.clock ? io.heard.slice(0, 1) : o.there ? [] : io.heard.filter((l) => o.file && l.startsWith(`«${o.file.title}»: `)), o.clock)) })}`)
  else {
    const [o] = outs, said = o.asks && invited ? [invited] : o.there ? [deskWords(LANG).hello] : io.heard.length ? io.heard : o.file ? (await sql("SELECT text FROM tg_questions WHERE matter = ? AND live = 1 AND shown >= ? AND kind != 'card' ORDER BY rowid", [o.file.id, from])).map((q) => q.text) : []
    console.log(`===PROJECTS_PLANNED=== ${JSON.stringify(row(o, said, Boolean(o.asks && invited) || o.there || o.clock))}`)
  }
  // the graph and the vectors take the matter behind this command: four seconds nobody waits for (✗ 25 December, Roma, 4448); missed — the next run catches up
  if (outs.some((o) => o.file)) spawn(process.execPath, [fileURLToPath(import.meta.url), 'mirror'], { cwd: ROOT, env: process.env, detached: true, stdio: 'ignore', windowsHide: true }).unref()
  process.exit(0)
}
/** The first line of an input as JSON, or null: it closed, or it is no such thing. */
async function firstLine(input) {
  let buf = ''
  input.setEncoding('utf8')
  for await (const d of input) { buf += d; if (buf.includes('\n')) break }
  try { const v = JSON.parse(buf.split('\n')[0]); return v && typeof v === 'object' ? v : null } catch { return null }
}
/** Words that only ask to be reminded: they are most often answered by one line, and are invited nowhere before it is known. */
const ONLY_REMIND = /^[\s«"]*(?:пожалуйста[,\s]+)?(?:напомни|напоминай|поставь\s+(?:мне\s+)?напоминани|разбуди|remind|wake\s+me|set\s+a\s+reminder|recu[eé]rda|av[ií]same)/iu
const stoppedLine = (title, gone = []) => (LANG === 'ru' ? `⏹ «${title}»: остановил.${gone.length ? ` Уже ушло и не вернуть: ${gone.join('; ')}.` : ''}` : `⏹ «${title}»: stopped.${gone.length ? ` Already gone out: ${gone.join('; ')}.` : ''}`)

/** 1011-12 (Roma, Telegram 4370): words that order to erase a matter, or answer that question — read by code on every road of the bot, before a head or a run hears them; `reply` is what the person hears, word for word. */
async function eraseTurn(text, matter = null) {
  const id = createHash('sha256').update(`${one('chat') ?? ''}:${one('msg') ?? Date.now()}:${text}`).digest('hex').slice(0, 24), e = await eraseHeard(sql, CAL, { id, matter, text, lang: LANG })
  if (!e) return
  console.log(`===PROJECTS_PLANNED=== ${JSON.stringify({ road: 'stopped', erase: e.erase, said: [], reply: e.text.replace(/\*\*/g, '') })}`)
  process.exit(0)
}
if (cmd === 'erase') {
  const text = plain.join(' ').trim()
  if (!text) fail('erase "<their words, as they said them>" [--chat <chat id>] [--msg <their Telegram message id>] — it asks them once and erases only by their own «да»', 2)
  await eraseTurn(text)
  fail('these words neither order to erase a matter («сотри дело <its name>») nor answer that question — nothing was done', 2)
}

// 1011-14: `plan-ready` is started beside the quick router and stands ready — booted, its tables open — for one line of JSON on its input: { text, line } — the letter was «plan»; { plans: [{ text, title }], door: { text, voice, msg? } } —
// a message of several meanings (Roma, 4466): each is a plan of its own, and the core's message `msg` becomes the one way in with its words; { offer: { text, title, answer } } — an ordinary question waits for the key under its
// answer (4476), nothing is planned; the input closed — it was another letter, and nothing happens
if (cmd === 'plan' || cmd === 'plan-ready') {
  const given = cmd === 'plan-ready' ? await firstLine(process.stdin) : null
  if (cmd === 'plan-ready' && !given) process.exit(0)
  if (given?.offer) { const offer = offerPlan(env, given.offer); if (!offer) fail('no words to keep for the key', 2); console.log(`===PROJECTS_PLANNED=== ${JSON.stringify({ road: 'offer', offer, said: [] })}`); process.exit(0) }
  const many = Array.isArray(given?.plans) ? given.plans.map((p) => ({ text: String(p?.text ?? '').trim(), title: String(p?.title ?? '').trim() })).filter((p) => p.text).slice(0, 8) : null
  const text = many ? many.map((p) => p.text).join('\n') : String(given?.text ?? plain.join(' ')).trim(), chat = one('chat'), msg = one('msg') ? Number(one('msg')) : NaN, line = String(given?.line ?? (rest.find((a) => a.startsWith('--line=')) ?? '').slice(7)).trim()
  if (!text || !chat) fail('plan "<their words>" --title "<what it is>" --chat <chat id> [--msg <their Telegram message id>] [--line="<the living line of the invitation>"]', 2)
  if (!botOf(env)?.allowed.includes(String(chat))) fail(`chat ${clip(chat, 24)} is not one this bot admitted`, 2)
  const keep = (p) => planned(sql, CAL, { id: Number.isSafeInteger(msg) ? `${chat}:${msg}:${createHash('sha256').update(p.text).digest('hex').slice(0, 8)}` : newId(), text: p.text, title: p.title || p.text, tg: String(chat), msg: Number.isSafeInteger(msg) ? msg : null, line: p.line || null })
  if (many) {
    const facts = []
    for (const p of many) facts.push(await keep(p)) // one after another: they stand in the order they were said in
    const ids = [...new Set(facts.map((r) => r.id))], door = given.door ?? {}, into = Number.isSafeInteger(door.msg) ? door.msg : null
    const at = facts.every((r) => r.again) ? null : openDoor(env, { chat: String(chat), lang: LANG, line: door.text, voice: door.voice ? clip(door.voice, 60) : null, of: ids, fresh: true, into }).then((d) => (d.ok ? String(door.text ?? '') || deskWords(LANG).hello : null), () => null)
    await planTurn(ids, at, true)
  }
  await eraseTurn(text)
  const r = await keep({ text, title: one('title'), line })
  // 1011-14: the way in stands in the chat before anybody has thought; what is asked there comes in seconds
  const at = line && !r.again && !ONLY_REMIND.test(text) ? openDoor(env, { chat: String(chat), lang: LANG, line, of: r.id, fresh: true }).then((d) => (d.ok ? line : null), () => null) : null
  await planTurn(r.id, at)
}

// 970-3: the router's hand-over of a part of a main-feed phrase to its existing matter (lib/matters/hand.mjs)
if (cmd === 'hand') {
  const [file, ...words] = plain
  const part = words.join(' ').trim()
  const kind = one('kind')
  const tg = one('chat')
  if (!file || !part || !kind) fail('hand <matter id> "<their words for this matter>" --kind talk|hint|text|plan|research|build --chat <chat id> [--whole "<their whole phrase>"] [--msg <their Telegram message id>]', 2)
  const node = isId(file) ? await getNode(sql, file) : null
  if (!node || node.kind !== 'file') fail(`no matter «${clip(file, 60)}» — a NEW matter is proposed (propose), never handed`, 2)
  await eraseTurn(part, node.id) // a closed one too: it is the closed ones they do not want to see
  if (node.state === 'done' || node.state === 'cancelled') fail(`«${clip(node.title, 60)}» is ${node.state} — open it again first (state ${node.id} open) if the person goes back to it`, 2)
  const { handWords } = await import('../lib/matters/hand.mjs')
  const msg = one('msg') ? Number(one('msg')) : NaN // «no --msg» was kept as message 0 (983-5)
  // core step 993-10 (Roma 3486, 3494): what the router read beside the words — a place, whether its time was said, displeasure —
  // waits for this matter's one answer, where code acts on it (lib/matters/attrs.mjs); ONE word `--attrs=<json>`, never glued into the words
  const engine = forEngine({ kind, unit: one('unit') ?? ((rest.find((a) => a.startsWith('--unit=')) ?? '').slice(7) || null), open: await asksNow(sql, node.id) })
  const attrs = engine ? null : attrsOfArgs(rest) // 1011-6: the planner hears the place and the time in the words itself
  if (attrs) keepNote(env.SERVICE_DATA_DIR, node.id, attrs, { msg: Number.isSafeInteger(msg) ? msg : null })
  // core step 993-10 item 7 (Roma 3486: «действия … за счёт функции скриптов»): a time AHEAD the router read in their words → this
  // matter's next time, set by code before its executor runs; the executor is told and says it — Haiku never judges a time. A build
  // goes to the builder with no time of its own.
  const time = kind !== 'build' && !engine ? timeOfArgs(rest) : null
  const when = time ? parseAt(time.at.length === 10 ? `${time.at} ${CHECK_TIME}` : time.at) : null
  let told = null
  if (when) {
    try {
      const step = clip(part, 200)
      const t = await nextAt(node.id, step, when, { where: time.spot, minutes: time.minutes, what: time.what, tz: heardClock(part) })
      const wall = `${t.entry.start} ${t.entry.time}`, walls = bothWalls(t.entry, { lang: LANG })
      told = `Code already set this matter's next time from their words: «${step}» — ${walls ? `say it so: «${walls}»` : `${wall} on their clock`} (a reminder at that minute, calendar entry ${t.entry.id}). Say it in your answer in words; never set another unless they ask.`
      console.log(`===PROJECTS_NEXT=== ${node.id} · next: ${step} · on the clock ${whenOf(t.entry)} (their ${wall}) · calendar entry ${t.entry.id}${t.dropped ? ` (replaced ${t.dropped.id})` : ''}${t.ended} — set by code from the router's reading`)
    } catch (e) { console.log(`===PROJECTS_TIME_NOT_SET=== ${clip(e?.message ?? e, 160)} — its executor sets the time from the words`) }
  }
  const r = await handWords(sql, { file: node.id, title: node.title, part, kind, whole: one('whole'), tg, msg: Number.isSafeInteger(msg) ? msg : null, pass: one('pass'), force: rest.includes('--force'), told, engine: engine ? CAL : null, lang: LANG }, { env })
  if (r.ok && r.run.engine) {
    if (r.run.stopped) { console.log(`===PROJECTS_PLANNED=== ${JSON.stringify({ road: 'stopped', matter: node.id, title: node.title, said: [], reply: stoppedLine(node.title, r.run.gone) })}`); process.exit(0) }
    await planTurn(`said:${r.run.engine.replace(/^said:/, '')}`)
  }
  // no executor of the matter answers these words (refused, or a build for the builder) — the note leaves with them
  if (attrs && (!r.ok || r.run?.builder)) takeNote(env.SERVICE_DATA_DIR, node.id)
  if (!r.ok) fail(r.reason, 2)
  if (r.run.builder) {
    // 983-7: a new order of this matter gets its card; more words of a build that runs are heard by it — its card moves by itself
    const fresh = r.run.ok && !r.run.heard && !(await standingBuild(node.id))
    const card = fresh ? await sendBuildCard(node.id, tg, { state: r.run.waits ? 'waits' : 'building', startedAt: Date.now(), order: part, ...(r.run.waits ? { waits: r.run.waits } : {}) }) : ''
    console.log(`===PROJECTS_BUILD=== «${clip(node.title, 80)}» (${node.id}) · ${r.run.heard ? 'its builder hears the words in the run that works' : startWords(r.run).replace('<matter id>', node.id)}${card} — it answers the person itself when the work is in the main code`)
    process.exit(r.run.ok ? 0 : 1)
  }
  const who = r.route.by === 'person' ? 'the person\'s own choice in it' : r.route.kind === 'build' ? 'a build: Opus, on high' : `the router, kind ${r.route.kind}`
  const ran = r.run.ok ? (r.run.started ? 'its executor started' : `its executor is queued (${r.run.queued})`) : `NOT started — ${r.run.reason}`
  console.log(`===PROJECTS_HANDED=== «${clip(node.title, 80)}» · ${r.route.model} · ${r.route.effort} (${who}) · ${ran} — its executor answers the person with the matter's card; you name this matter in your one answer, never its work`)
  process.exit(r.run.ok ? 0 : 1)
}

// core step 993-10 item 11 (Roma 3497: «внутри чата с секретарём должны работать те же слушатели»; 3499: «Хорошо это мы утвердили»): the words
// of a matter's own chat never pass the router — the node's ears beside the run hand what they heard here. The moment of the words is kept
// with it: a time somebody names after it is left as it is.
if (cmd === 'note') {
  const [file, ...words] = plain
  const heard = noteOfArgs(rest)
  if (!file || !heard) fail('note <matter id> "<their words>" --attrs=<json> — for the node\'s code: what its ears heard in the matter\'s own chat', 2)
  const node = isId(file) ? await getNode(sql, file) : null
  if (!node || node.kind !== 'file' || isClosed(node.state)) fail(`no open matter «${clip(file, 60)}»`, 2)
  const { wordsAt } = await import('../lib/matters/dispatch.mjs')
  if (!keepNote(env.SERVICE_DATA_DIR, node.id, heard, { said: words.join(' '), since: await wordsAt(sql, node.id) })) fail('the note was not kept (SERVICE_DATA_DIR)')
  console.log(`===PROJECTS_NOTE=== ${node.id} · heard: ${Object.keys(heard).join(', ')} — it waits for this matter's answer`)
  process.exit(0)
}

// 972 (Roma 1478: «на этом этапе дело ещё не должно быть заведено»; 1480): a matter PROPOSED — a draft the start window decides. The
// newest proposals are printed with it: one the person dropped is never offered again, one they took lives on as its matter.
if (cmd === 'propose' || cmd === 'drafts') {
  const outcome = (d) => `${d.id} · «${clip(d.title, 60)}» · ${d.project} · ${d.chosen ? `${d.chosen === 'drop' ? 'DROPPED by the person' : `taken: ${d.chosen}`}${d.file ? ` → matter ${d.file}` : ''}` : 'waits for the press'}`
  if (cmd === 'propose') {
    const project = projectOf(plain[0])
    if (!project) fail('propose <group>/<item> "<title>" --text "<the trouble in one sentence>" --choice "<what I do without you · what I need from you>" --recommend work|later|talk', 2)
    await itemMustExist(project)
    const r = await proposeMatter(sql, { project, title: plain[1], text: one('text'), retold: one('choice'), recommend: one('recommend') })
    if (r.error) fail(`the proposal is not kept: ${r.error}`, 2)
    console.log(`===PROJECTS_PROPOSED=== ${r.id} · «${clip(plain[1], 60)}» · ${project} — nothing is in Projects yet; give it with its button: npm run projects -- reply "<your answer>" --gist "<its gist>" --chat <chat id> --open ${r.id} [--open <another proposal>] (at most ${BUTTONS_MAX})`)
  }
  const list = (await recentDrafts(sql, cmd === 'drafts' ? 20 : 6)).filter((d) => cmd === 'drafts' || d.chosen)
  if (list.length) console.log(`${cmd === 'drafts' ? 'the newest proposals' : 'decided before'}:\n${list.map((d) => `  ${outcome(d)}`).join('\n')}`)
  else if (cmd === 'drafts') console.log('no proposals yet')
  process.exit(0)
}

// 971-4 (Roma 1322, 1340, 1344): the matter's drawn cover — the SVG its own cover run drew, checked, rendered and kept (the storage and
// `tg_node_covers`); the matter's last card in Telegram shows it at once (`editMessageMedia`, the caption again); the card's picture is
// printed for the run to look at before it leaves it.
if (cmd === 'cover') {
  const id = plain[0]
  const file = one('svg')
  if (!id || !file) fail('cover <matter id> --svg <the drawing\'s file>', 2)
  const node = isId(id) ? await getNode(sql, id) : null
  if (!node || node.kind !== 'file') fail(`no matter «${clip(id, 40)}» — a cover belongs to a matter of the tree`, 2)
  let svg = ''
  try { svg = readFileSync(resolve(file), 'utf8') } catch (e) { fail(`the drawing cannot be read: ${clip(e.message, 120)}`, 2) }
  const storage = storageFor(env)
  if (!storage) fail('no storage on this node (REMOTE_DATA_URL) — the cover cannot be kept')
  const model = runModelOf(process.env).model ?? null
  let kept
  try { kept = await keepCover(sql, storage, { node: id, svg, model }) } catch (e) { fail(e.message, 2) }
  const look = join(dirname(resolve(file)), `${id}-card.png`)
  writeFileSync(look, await renderSnippet({ title: node.title, description: '', picture: kept.png, root: ROOT }))
  const last = await lastCard(sql, id)
  let shown = 'no card of this matter in Telegram yet — its next card shows it'
  if (last?.metadata?.cardSettled) { // 1016: dealt with already — its thin card is drawn once more, with the cover, at the element's next minute
    await markSmall(sql, last.id, null)
    shown = `its thin card ${last.metadata.tg.msg} shows it within a minute`
  } else if (last?.metadata?.tg) {
    const text = last.parts.filter((p) => p.type === 'text').map((p) => p.text).join('\n')
    // 983-7: a build's card stays a build's card — its state and lines, the new cover in its picture (the end card shows the builder's shot)
    const build = last.metadata.build
    const card = build ? (build.state === 'done' ? null : await buildCard(id, build)) : await matterCard(id, { text, gist: last.metadata.gist ?? null, run: { model: last.metadata.model ?? null, effort: last.metadata.effort ?? null }, picture: kept.png })
    const e = card ? await editCard(env, { chat: String(last.metadata.tg.chat), messageId: last.metadata.tg.msg, ...card }) : { ok: false, detail: 'the end of a build shows its own picture' }
    shown = e.ok ? `its card ${last.metadata.tg.msg} shows it` : `its card was not edited (${clip(e.detail, 120)})`
  }
  // 972-7: a PUBLIC artifact of this matter shows the same picture under its link — its page is drawn anew with the picture's new address
  if ((await listArtifacts(sql, id)).some((a) => a.public_at)) shown += ` · ${refreshSite()}`
  console.log(`===PROJECTS_COVER=== kept (media ${kept.media}${model ? `, drawn by ${model}` : ''}) · ${shown} · look at it: ${look}`)
  process.exit(0)
}

// 912-5 (Roma 3630: «какие задания у меня были просроченные вчера также чат покажут кнопки верно?»): by functions over the tables and the
// calendar; the agent answers with a button per matter (`reply --open`).
if (cmd === 'due') {
  const which = plain[0] ?? 'overdue'
  const scope = one('in')
  if (scope && !projectOf(scope)) fail('--in is <group>/<item>', 2)
  let list
  try { list = await agenda(sql, readSchedule(CAL), { which, project: scope }) } catch (e) { fail(e.message, 2) }
  console.log(`===PROJECTS_DUE=== ${which}${scope ? ` in ${scope}` : ''} · ${list.length} task(s)`)
  for (const [n, x] of list.entries()) {
    const mark = x.overdue ? ' · OVERDUE' : x.done ? ' · done' : ''
    console.log(`${n + 1}. ${x.date} ${x.time} · «${clip(x.words, 140)}» · ${x.step ? `event ${x.step.status}` : 'the matter\'s nearest event'}${mark} · ${x.mode} · matter «${clip(x.file.title, 80)}» (${await at(x.file.id)}) · id ${x.file.id}`)
  }
  if (list.length) console.log(`answer: npm run projects -- reply "<each task with its date, in their words>" --chat <chat_id> --open <matter id> … — a button per matter, at most ${BUTTONS_MAX}, the oldest first; more — name them all in words`)
  else console.log(which === 'overdue' ? 'nothing overdue' : 'nothing on the clock that day')
  process.exit(0)
}

if (cmd === 'brief' || cmd === 'pull') {
  const t = await getNode(sql, plain[0])
  if (!t || t.kind !== 'file') fail(`no matter «${plain[0] ?? ''}»`, 2)
  const events = await listEvents(sql, t.id)
  console.log(`===PROJECTS_${cmd.toUpperCase()}=== ${numbers(fileNumbers(t, events, checks()))}`)
  console.log((await cardLines(t, events[0])).join('\n'))
  const shown = cmd === 'brief' ? events.slice(0, 8) : [...events].reverse()
  // 917: where each step happened — its own place or the track's point nearest in time
  const { placesOfEvents } = await import('../lib/projects/places.mjs')
  const places = await placesOfEvents(sql, shown)
  // 918: a step's photo or video is named in its line (dqtfc's live check, 2026-12-06: «brief shows the place, but no video mark»)
  const media = await mediaOfEvents(sql, shown.map((e) => e.id))
  const shot = (e) => (media.get(e.id) ?? []).map((m) => ` · ${String(m.type).startsWith('video') ? 'video' : 'photo'} media:${m.id}`).join('')
  const where = (e) => { const p = places.get(e.id); return p ? ` · 📍 ${p.name ?? `${p.lat?.toFixed(5)},${p.lon?.toFixed(5)}`}${p.name && p.lat !== null ? ` (${p.lat.toFixed(5)},${p.lon.toFixed(5)})` : ''}` : '' }
  for (const e of shown) {
    const text = cmd === 'brief' ? clip(e.text, 240) : e.text
    const fields = [e.task && `task: ${e.task}`, e.got && `got: ${e.got}`, e.result && `result: ${e.result}`, e.entry && `calendar entry ${e.entry}`].filter(Boolean)
    console.log(`· ${dateOf(e.at)} ${e.kind} · ${e.status}${e.parent ? ` · branch of ${e.parent}` : ''}${e.parties.length ? ` · with ${e.parties.join(', ')}` : ''}${where(e)}${shot(e)} · ${e.id}\n  ${text.replace(/\n/g, '\n  ')}${fields.length ? `\n  ${fields.map((f) => (cmd === 'brief' ? clip(f, 200) : f)).join('\n  ')}` : ''}`)
  }
  if (cmd === 'brief' && events.length > 8) console.log(`… ${events.length - 8} earlier event(s): npm run projects -- pull ${t.id}`)
  process.exit(0)
}

// 912-7 (Roma, Telegram 3614: «Нажатие на артефакт покажет результат»; 3569: «артефакты имеющие каждый свой адрес в сети»): a matter's
// result at its own address. Data — a new artifact of a kind this element has needs no build; a kind it lacks is a TOOL and a build.
const fileOrFail = async (id, usage) => {
  const f = isId(id) ? await getNode(sql, id) : null
  if (!f || f.kind !== 'file') fail(`${usage} — no matter «${clip(id ?? '', 40)}»`, 2)
  return f
}
const pageOf = (file, artId) => `${href(file.project, file.id)}/${artId}`
const siteOfArtifact = (a) => `/${a.lang || LANG}/artifacts/${a.id}`
/** 968-G1a-1: the words of a PUBLIC artifact changed or went (972-7: or its picture came) — its page on the site is drawn anew now, not in
 *  five minutes. A function, not a const: `cover` above calls it. */
function refreshSite() { const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'refresh-pages.mjs')], { cwd: ROOT, encoding: 'utf8', timeout: 20_000 }); return r.status === 0 ? 'its page is drawn anew now' : 'its page follows within five minutes (the site did not answer)' }

if (cmd === 'artifacts') {
  const file = await fileOrFail(plain[0], 'artifacts <matter id>')
  const list = await listArtifacts(sql, file.id)
  const kinds = new Set(artifactKinds(ROOT).map((k) => k.id))
  console.log(`===PROJECTS_ARTIFACTS=== «${clip(file.title, 80)}» · ${list.length} artifact(s)`)
  for (const a of list) console.log(`- ${a.title} · ${a.tool} v${a.version}${kinds.has(a.tool) ? '' : ' · its tool is not in this element (the screen says so)'} · ${dateOf(a.updated_at)} · id ${a.id} · page ${pageOf(file, a.id)} · ${a.public_at ? `PUBLIC at ${siteOfArtifact(a)}` : 'private'}`)
  if (!list.length) console.log(`none yet: npm run projects -- artifact ${file.id} "<title>" --description "<what it is, for a stranger>" --body-file <path>`)
  process.exit(0)
}

if (cmd === 'artifact-show') {
  const a = await getArtifact(sql, plain[0])
  if (!a) fail(`artifact-show <artifact id> — no artifact «${clip(plain[0] ?? '', 40)}»`, 2)
  const file = await getNode(sql, a.thread)
  console.log(`===PROJECTS_ARTIFACT_SHOW=== «${a.title}» · ${a.tool} v${a.version} · ${dateOf(a.updated_at)} · matter ${a.thread} · page ${file ? pageOf(file, a.id) : '—'} · ${a.public_at ? `PUBLIC at ${siteOfArtifact(a)} — everybody reads what you write into it` : 'private'}`)
  console.log(`description: ${a.description || '—'}\n`)
  console.log(a.body)
  process.exit(0)
}

if (cmd === 'artifact-drop') {
  let r
  try { r = await dropArtifact(sql, plain[0]) } catch (e) { fail(e.message, 2) }
  const storage = r.media.length ? storageFor(env) : null
  let gone = 0
  for (const m of r.media) if (await storage?.drop(m).catch(() => false)) gone++
  console.log(`===PROJECTS_ARTIFACT_DROP=== ${r.id} «${clip(r.title, 80)}» removed · ${gone}/${r.media.length} picture(s) removed from the storage${r.wasPublic ? ` · it was public: ${refreshSite()}` : ''}`)
  process.exit(0)
}

if (cmd === 'artifact') {
  const usage = 'artifact <matter id> "<title>" --description "<…>" (--body-file <path> | --body "<…>") (--faq-file <path> | --faq none) [--keywords "<a, b, c>"] [--lang <code>] [--tool <artifact kind>] [--id <artifact id>]'
  const file = await fileOrFail(plain[0], usage)
  const title = plain.slice(1).join(' ').trim()
  const kinds = artifactKinds(ROOT)
  const toolId = one('tool') ?? 'artifact-markdown'
  const kind = kinds.find((k) => k.id === toolId)
  if (!kind) fail(`no artifact kind «${toolId}» in this element (its kinds: ${kinds.map((k) => k.id).join(', ') || 'none'}). A new kind is a TOOL, not data: parts_find first (the core's code-view highlights code, for one) — npm run tool:take -- <id> for a part, npm run tool:new -- <name> "<the task>" --artifact [--part <id>], build its view; it needs a BUILD — say so to the person and ask the build's yes (10–20 minutes) before it`, 2)
  const bodyFile = one('body-file')
  let body = one('body')
  if (bodyFile) { try { body = readFileSync(bodyFile, 'utf8') } catch (e) { fail(`--body-file: ${e.message}`, 2) } }
  if (!String(body ?? '').trim()) fail(`${usage} — the body is empty`, 2)
  if (!title) fail(`${usage} — the title is empty`, 2)
  const id = one('id')
  const prior = id ? await getArtifact(sql, id) : null
  if (id && (!prior || prior.thread !== file.id)) fail(`no artifact «${clip(id, 40)}» of this matter — npm run projects -- artifacts ${file.id}`, 2)
  // 968-G1a-1 (Roma 1295): the words a stranger reads first — asked of every new artifact, kept by a rewrite that gives none
  const description = String(one('description') ?? '').replace(/\s+/g, ' ').trim()
  if (!description && !prior?.description) fail(`${usage} — no description: one or two sentences, at most ${DESCRIPTION_MAX} characters, for a person who knows nothing of the matter — what this is and what it gives them. It stands under the title in a messenger's card and in a search answer; write the title for that stranger too («Как починить фасад ящика комода за вечер», never «Схема» or «План v2»)`, 2)
  if ([...description].length > DESCRIPTION_MAX) fail(`the description is ${[...description].length} characters — at most ${DESCRIPTION_MAX}`, 2)
  // 975 (Roma 1536: «заканчиваться это все должно … вопрос ответ это стандартный скелет для артефакта»): an article closes with questions —
  // asked of every new artifact; «none» is an honest answer (a letter to send has none), silence is not
  const faqFile = one('faq-file')
  const noFaq = one('faq') === 'none'
  if (one('faq') !== null && !noFaq) fail(`${usage} — --faq takes one word, none; the questions themselves come in a file: --faq-file <path>`, 2)
  if (!faqFile && !noFaq && !prior) fail(`${usage} — no answer about questions: an artifact is an article and closes with 2–8 questions its reader will really ask, answered from what you know — a .md file, every question a heading (## …), its answer the text under it → --faq-file <path>. A text to send, a drawing, a short list has none: --faq none`, 2)
  let faq
  if (noFaq) faq = []
  else if (faqFile) {
    let raw = ''
    try { raw = readFileSync(faqFile, 'utf8') } catch (e) { fail(`--faq-file: ${e.message}`, 2) }
    const read = questionsOf(raw)
    if (read.error) fail(`--faq-file: ${read.error}`, 2)
    faq = read.items
  }
  const keywords = one('keywords') === null ? undefined : keywordsOf(one('keywords'))
  const speaks = String(env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? 'en').split(',').map((l) => l.trim()).filter(Boolean)
  const artLang = wordsLang(`${title}\n${body}`, { asked: one('lang'), kept: prior?.lang || null, person: LANG, speaks }) ?? LANG
  const held = prior ? await mediaOf(sql, prior.id) : []
  // the pictures: media:<id> of this artifact stay, a file path goes into the storage, another site's picture is refused
  const base = bodyFile ? dirname(resolve(bodyFile)) : process.cwd()
  const keep = new Set()
  const toPut = new Map()
  for (const p of picturesOf(body)) {
    const k = pictureKind(p.src)
    if (k === 'media') {
      const m = mediaIdOf(p.src)
      if (!held.includes(m)) fail(`media:${m} is not a picture of ${prior ? 'this artifact' : 'a new artifact'} — write its file path instead`, 2)
      keep.add(m)
      continue
    }
    if (k === 'remote') fail(`«${clip(p.src, 80)}» is another site's picture — an artifact's pictures live in your storage: save it as a file first (where that site's rules allow), then write its path`, 2)
    const path = p.src.startsWith('~/') ? join(homedir(), p.src.slice(2)) : isAbsolute(p.src) ? p.src : resolve(base, p.src)
    if (!existsSync(path) || !statSync(path).isFile()) {
      if (p.src.startsWith('/')) continue // this site's own path, drawn as it is
      fail(`no picture file «${clip(p.src, 80)}» (a relative path is read from ${base})`, 2)
    }
    const type = PICTURE_TYPES[extname(path).slice(1).toLowerCase()]
    if (!type) fail(`«${basename(path)}»: a picture is ${Object.keys(PICTURE_TYPES).join(', ')} (never SVG)`, 2)
    if (statSync(path).size > PICTURE_MAX) fail(`«${basename(path)}» is larger than ${PICTURE_MAX / 1024 / 1024} MB`, 2)
    toPut.set(p.src, { path, type })
  }
  const storage = toPut.size || held.length ? storageFor(env) : null
  if (toPut.size && !storage) fail('no storage on this node (REMOTE_DATA_URL and ELEMENT_KEY) — write the artifact without pictures', 2)
  const put = []
  const map = new Map()
  try {
    for (const [src, t] of toPut) {
      const m = await storage.put(readFileSync(t.path), `artifact-${basename(t.path)}`, t.type)
      put.push(m)
      map.set(src, `media:${m}`)
    }
  } catch (e) {
    for (const m of put) await storage.drop(m).catch(() => false)
    fail(`a picture was not stored (${clip(e.message, 200)}) — nothing was written`)
  }
  let r
  try {
    r = await writeArtifact(sql, { id: prior?.id, thread: file.id, tool: kind.id, version: kind.version, title, body: map.size ? rewritePictures(body, map) : body, media: [...keep, ...put], description, lang: artLang, faq, keywords })
  } catch (e) {
    for (const m of put) await storage?.drop(m).catch(() => false)
    fail(e.message, 2)
  }
  let gone = 0
  for (const m of r.dropped) if (await storage?.drop(m).catch(() => false)) gone++
  console.log(`===PROJECTS_ARTIFACT=== ${r.id} · ${prior ? 'rewritten' : 'new'} · «${clip(title, 80)}» · ${kind.id} v${kind.version} · matter «${clip(file.title, 60)}» · ${put.length} picture(s) stored${r.dropped.length ? ` · ${gone}/${r.dropped.length} old picture(s) removed` : ''} · ${(faq ?? prior?.faq ?? []).length} question(s) · page ${pageOf(file, r.id)}`)
  if (r.isPublic) console.log(`this artifact is PUBLIC: everybody reads the new words at ${siteOfArtifact({ id: r.id, lang: artLang })} — ${refreshSite()}`)
  else console.log(`its own page on the site is ${siteOfArtifact({ id: r.id, lang: artLang })}, private: the person opens it to everybody with «Сделать публичным» on its screen — you may offer it, never do it`)
  console.log(`give it to the person with its button: npm run projects -- reply "<one line about it>" --chat <chat id> --open ${r.id}`)
  process.exit(0)
}

const happened = (raw) => {
  if (!raw) return undefined
  const [y, m, d] = String(raw).split('-').map(Number), noon = new Date(y, m - 1, d, 12) // 1034: noon of the person's own day — Greenwich's noon is the next day east of +12
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || dayOf(noon) !== raw) fail('--happened is YYYY-MM-DD', 2)
  return Math.floor(noon / 1000)
}
const source = { channel: 'agent', session: env.CLAUDE_SESSION_ID ?? null }
async function itemMustExist(project) {
  const [g, i] = project.split('/')
  const section = sectionOf(g)
  if (!section) fail(`no group «${g}» in the Mini App's Projects (tg/_data/projects.json)`, 2)
  const items = itemsOf(section, g)
  if (!items.some((x) => x.slug === i)) fail(`no item «${i}» in «${g}»${items.length ? ` — its items: ${items.map((x) => x.slug).join(', ')}` : ' — it has none yet'}; a new one: npm run projects -- item ${g} "<title>"`, 2)
}

try {
  if (cmd === 'folder') {
    const project = projectOf(plain[0])
    if (!project) fail('folder <group>/<item> "<name>" [--in <folder id>]', 2)
    await itemMustExist(project)
    const r = await addFolder(sql, { project, parent: one('in'), title: plain[1] })
    console.log(`===PROJECTS_FOLDER=== ${r.id} · ${await at(r.id)} · page ${href(project, r.id)}`)
  } else if (cmd === 'add') {
    const media = mediaFiles()
    const project = projectOf(plain[0])
    if (!project) fail('add <group>/<item> "<title>" --text "<what was said>" [--in <folder id>] [--at "YYYY-MM-DD HH:MM" --place "<where>" --minutes <n> --what <kind> --wait <n of them in a queue>]', 2)
    await itemMustExist(project)
    // 914 (Roma 3744, 3748): the code sets the first check, never the model — one road with the start window's press (lib/projects/birth.mjs)
    const r = await bornFile(sql, CAL, { project, parent: one('in'), title: plain[1], text: one('text'), parties: many('with'), summary: one('summary'), source })
    console.log(`===PROJECTS_ADDED=== ${r.id} · ${await at(r.id)} · page ${href(project, r.id)}`)
    await attachMedia(r.event, media)
    // 1009: a matter told with its hour («завтра в 12 катер в Лос-Гигантес») is planned in the same command — its place is where it WILL be
    const when = atOf()
    if (when) {
      const n = await nextAt(r.id, one('step') ?? plain[1], when, { mode: modeOf(), say: one('say'), repeat: one('repeat') ?? 'once', until: one('until'), minutes: minutesSaid(), where: one('place'), what: one('what'), wait: waitSaid() }).catch((e) => {
        // the matter is born and nothing of it is lost: its hour alone waits for the person's clock (1036-3)
        if (e?.code !== 'clock') throw e
        console.log(`===PROJECTS_CLOCK=== the matter ${r.id} is born, its hour is NOT set: nobody has confirmed this person's clock. Now: npm run clock -- ask --for "<their words with the hour> — npm run projects -- next ${r.id}"; once they have answered your own alarm wakes you with it — never add it again`)
        process.exit(0)
      })
      console.log(`===PROJECTS_NEXT=== ${r.id} · next: ${clip(one('step') ?? plain[1], 120)} · on the clock ${whenOf(n.entry)}: ${MODE_WORDS[modeOf()]} · calendar entry ${n.entry.id}${n.told} — say the minute to the person in words`)
    } else await sayPlace(r.event)
    if (when) { /* its hour is on the clock already: no check beside it */ } else if (r.check) console.log(`its first check is on the clock: ${whenOf(r.check)} (tomorrow), a nudge with its button — calendar entry ${r.check.id}; ${CHECK_SAY}: npm run projects -- next ${r.id} "<the nearest event>" --at "YYYY-MM-DD HH:MM"`)
    else console.log(`===PROJECTS_CHECK_OWED=== the first check was not set (${clip(r.checkError, 160)}) — the element's minute sets it within the hour; or set a time yourself: npm run projects -- next ${r.id} "<the nearest event>" --at "YYYY-MM-DD HH:MM"`)
  } else if (cmd === 'build') {
    // 983-5 (Roma 2004, 2006): an order is the press — the matter is born at once, no start window, and its builder starts
    const project = projectOf(plain[0])
    const words = plain.slice(2).join(' ').trim()
    if (!project || !plain[1] || !words) fail('build <group>/<item> "<title>" "<their words>" --chat <chat id> [--whole "<their whole phrase>"] [--msg <their Telegram message id>] [--pass main|design|texts|study] [--force] — no nearer place: business/product', 2)
    if (roleOf(env) === 'build') fail('you are the builder of one build: another one is an order of the person, given in the talk', 2)
    await itemMustExist(project)
    const r = await bornFile(sql, CAL, { project, parent: one('in'), title: plain[1], text: words, summary: one('summary'), source })
    const msg = one('msg') ? Number(one('msg')) : NaN
    const { handWords } = await import('../lib/matters/hand.mjs')
    const h = await handWords(sql, { file: r.id, title: plain[1], part: words, kind: 'build', whole: one('whole'), tg: one('chat'), msg: Number.isSafeInteger(msg) ? msg : null, pass: one('pass'), force: rest.includes('--force') }, { env })
    const run = h.ok ? h.run : { ok: false, reason: h.reason }
    // 983-7: the order's card IS the answer «передал строителю» — one message from the order to the end
    const card = run.ok && run.builder ? await sendBuildCard(r.id, one('chat'), { state: run.waits ? 'waits' : 'building', startedAt: Date.now(), order: words, ...(run.waits ? { waits: run.waits } : {}) }) : ''
    console.log(`===PROJECTS_BUILD=== «${clip(plain[1], 80)}» (${r.id}) · ${await at(r.id)} · ${startWords(run).replace('<matter id>', r.id)}${card}${run.ok && run.builder ? ' — it answers the person itself when the work is in the main code' : ''}`)
    if (!run.ok) process.exitCode = 1
  } else if (cmd === 'item') {
    const g = String(plain[0] ?? '')
    const section = sectionOf(g)
    if (!section) fail(`item <group> "<title>": no group «${g}» in the Mini App's Projects`, 2)
    const r = addItem(itemsOf(section, g), { title: plain[1], line: one('line') }, [LANG])
    if (r.error) fail(`the item is not added: ${r.error}`, 2)
    writeItems(TREE, section, g, r.items.map((x) => (x === r.item ? { ...x, added: { by: 'agent', at: x.added.at } } : x)))
    console.log(`===PROJECTS_ITEM=== ${g}/${r.item.slug} · page ${href(`${g}/${r.item.slug}`)} · it rides the next commit of this element`)
  } else if (cmd === 'event' || cmd === 'record') {
    // 1011-1 (Roma 4177): an EVENT stands in the matter's plan, with its hour or waiting for one; a RECORD is one line of its history
    const isEvent = cmd === 'event'
    const usage = isEvent ? 'event <matter id> "<words>" [--at "YYYY-MM-DD HH:MM"] [--place "<where>"] [--minutes <n>] [--status planned|active]' : `record <matter id> <${RECORD_KINDS.join('|')}> "<words>"`
    const [id, ...said] = plain
    const kind = isEvent ? verb.kind ?? 'decided' : said.shift()
    if (!isId(id) || !said.join(' ').trim()) fail(usage, 2)
    const fields = { thread: id, kind, text: said.join(' '), task: one('task'), got: one('got'), result: one('result'), parent: one('parent'),
      parties: many('with'), happenedAt: happened(one('happened')), source }
    const when = atOf()
    const status = one('status') ?? (isEvent ? 'planned' : undefined)
    if (!isEvent && when) fail(`a record has no hour ahead — what is planned is an event: event ${id} "<words>" --at "YYYY-MM-DD HH:MM"`, 2)
    if (when) {
      // 912-5: an event on its own clock — the calendar first (its entry names the event's id, born here), the event second
      if (status !== 'planned') fail('--at belongs to an event ahead (--status planned)', 2)
      if (one('entry')) fail('--at writes the entry itself: --at or --entry, not both', 2)
      const r = await stepAt(id, fields, when, { mode: modeOf(), say: one('say'), repeat: one('repeat') ?? 'once', until: one('until'), minutes: minutesSaid(), where: one('place'), what: one('what'), wait: waitSaid() })
      console.log(`===PROJECTS_EVENT=== ${r.id} · matter ${id} · planned on the clock ${whenOf(r.entry)}: ${MODE_WORDS[modeOf()]} · calendar entry ${r.entry.id}${r.told} — say the minute to the person in words`)
    } else {
      const entryId = one('entry')
      if (entryId && !entryOf(readSchedule(CAL), entryId)) fail(`no calendar entry «${entryId}» — npm run calendar -- list`, 2)
      const media = mediaFiles()
      const r = isEvent || entryId ? await addPlanned(sql, CAL, id, { ...fields, status }, { entry: entryId }) : await addEvent(sql, { ...fields, status })
      console.log(`===PROJECTS_${isEvent ? 'EVENT' : 'RECORD'}=== ${r.id} · matter ${id}${entryId ? ` · calendar entry ${entryId} now names this event` : isEvent && status === 'planned' ? ' · it waits for its hour (--at gives one)' : ''}`)
      await attachMedia(r.id, media)
      await sayPlace(r.id)
    }
  } else if (cmd === 'places') {
    const { placeMode, PLACE_MODES, setSetting } = await import('../lib/projects/places.mjs')
    if (plain[0] === 'mode') {
      if (!PLACE_MODES.includes(plain[1])) fail(`places mode ${PLACE_MODES.join('|')}`, 2)
      await setSetting(sql, 'places-mode', plain[1])
    }
    const n = (await sql('SELECT COUNT(*) AS n, MAX(at) AS last FROM tg_places', []))[0]
    console.log(`===PROJECTS_PLACES=== mode ${await placeMode(sql)} · ${n?.n ?? 0} point(s) of the track · the last ${n?.last ? dateOf(n.last) : '—'}`)
  } else if (cmd === 'near') {
    // 918 (Roma, Telegram 4047, 4088): a reminder that waits for a place, not a minute — checked by the element's server at every point the
    // Mini App sends, all circles at once; a `plan` becomes the matter's next contact by place (lib/projects/next.mjs placeNext)
    const [id, ...words] = plain
    const usage = 'near <matter id> "<what they read there>" --place "<the place, in their words>" [--radius 150|1000|5000|10000] [--event <event id> | --point <lat,lon>] [--kind note|plan]'
    const file = await fileOrFail(id, usage)
    const { NEAR_KINDS, RADII, addReminder, far, pointFromText, radiusOf } = await import('../lib/projects/near.mjs')
    const kind = one('kind') ?? 'note'
    if (!NEAR_KINDS.includes(kind)) fail(`${usage} — --kind is ${NEAR_KINDS.join(' or ')}`, 2)
    const radius = radiusOf(one('radius'))
    if (!radius) fail(`${usage} — the circle is ${RADII.join(', ')} metres`, 2)
    const name = one('place')
    if (!name?.trim()) fail(`${usage} — --place: the place's name in the person's words`, 2)
    if (!words.join(' ').trim()) fail(`${usage} — the words they read there`, 2)
    if (one('step') && one('point')) fail(`${usage} — --event or --point, not both`, 2)
    // the point: given; else the step's own place (or the track at its time); else the matter's last step with a point
    let point = null
    let from = null
    let event = null
    if (one('point')) {
      point = pointFromText(one('point'))
      if (!point) fail(`--point «${clip(one('point'), 40)}» — latitude,longitude in degrees, e.g. 48.8606,2.3376`, 2)
      from = 'given'
    } else {
      const { placeOfMatter, placesOfEvents } = await import('../lib/projects/places.mjs')
      const events = await listEvents(sql, file.id)
      if (one('step')) {
        const ev = events.find((e) => e.id === one('step'))
        if (!ev) fail(`--event ${clip(one('step'), 40)} — no such event in «${clip(file.title, 60)}»`, 2)
        const p = (await placesOfEvents(sql, [ev])).get(ev.id)
        if (p && p.lat !== null && p.lon !== null) { point = p; from = `event ${ev.id} «${clip(ev.text, 60)}»`; event = ev.id }
      } else {
        // where something HAPPENED — never another reminder's own place (its decided or fired step stands where that reminder points)
        const places = new Map([...(await placesOfEvents(sql, events))].filter(([, v]) => v.source !== 'near'))
        const p = placeOfMatter(events, places, 'last')
        if (p) { point = p; from = `record ${p.event} «${clip(events.find((e) => e.id === p.event)?.text, 60)}»`; event = p.event }
      }
    }
    if (!point) fail(`no point for «${clip(name, 60)}»: ${one('step') ? 'that event' : 'nothing of this matter'} has a place on the map — the person marks it in the Mini App («📍 Отметить место» on the event, at that place), or give --point <lat,lon> when you know the place's coordinates`, 2)
    const input = { thread: file.id, name, lat: point.lat, lon: point.lon, radius, words: words.join(' '), event, lang: LANG }
    let r
    if (kind === 'plan') {
      const { placeNext } = await import('../lib/projects/next.mjs')
      try { r = await placeNext(sql, CAL, file.id, input) } catch (e) { if (e instanceof NextRefused) fail(e.message, 2); throw e }
    } else {
      r = await addReminder(sql, { ...input, kind: 'note' })
    }
    const more = kind === 'plan'
      ? ` · ${r.both ? 'beside its time on the clock, at the same place' : 'the matter\'s next contact is this place now'}${r.dropped ? ` (its time entry ${r.dropped} left the calendar)` : ''}${r.replaced ? ` · the earlier plan ${r.replaced} gave way` : ''}`
      : ''
    console.log(`===PROJECTS_NEAR=== ${r.reminder.id} · «${clip(r.reminder.name, 80)}» · ${far(radius)} · ${kind} · matter ${file.id} «${clip(file.title, 60)}» · the point ${point.lat.toFixed(5)},${point.lon.toFixed(5)} from ${from}${more} — it fires once per visit when the person opens the Mini App within ${far(radius)} (no timer, no model); say it in one line, in their words: «напомню, когда будешь рядом с …»`)
  } else if (cmd === 'near-list') {
    const { far, listReminders } = await import('../lib/projects/near.mjs')
    const thread = plain[0] ?? null
    if (thread) await fileOrFail(thread, 'near-list [<matter id>] [--all]')
    const list = await listReminders(sql, { thread, all: has('all') })
    console.log(`===PROJECTS_NEAR_LIST=== ${list.length} ${has('all') ? 'place reminder(s)' : 'armed place reminder(s)'}${thread ? ` of matter ${thread}` : ''}`)
    for (const r of list) {
      const file = await getNode(sql, r.thread)
      console.log(`· ${r.id} · «${clip(r.name, 60)}» · ${far(r.radius_m)} · ${r.kind} · ${r.state}${r.off_why ? ` (${r.off_why})` : ''} · fired ${r.fired_n}×${r.fired_at ? `, the last ${dateOf(r.fired_at)}` : ''} · matter «${clip(file?.title ?? '—', 60)}» ${r.thread}\n  ${clip(r.words, 200)}`)
    }
  } else if (cmd === 'near-off') {
    const [rid, ...why] = plain
    const { getReminder } = await import('../lib/projects/near.mjs')
    const r = await getReminder(sql, rid)
    if (!r) fail(`near-off <reminder id> ["<their words>"] — no place reminder «${clip(rid ?? '', 40)}» (npm run projects -- near-list)`, 2)
    if (r.state !== 'armed') fail(`«${clip(r.name, 60)}» is off already (${r.off_why ?? 'off'})`, 2)
    // a plan was the matter's next contact: its words leave the card, and the clock's safety line gives the matter its check again
    await placeEnds(sql, CAL, r)
    if (why.join(' ').trim()) await addEvent(sql, { thread: r.thread, kind: 'decided', text: why.join(' '), source })
    console.log(`===PROJECTS_NEAR_OFF=== ${r.id} «${clip(r.name, 60)}» off · matter ${r.thread}${r.kind === 'plan' ? ' — the matter has no next contact by place now: its check comes back by time within the hour, or set a time (next … --at)' : ''}`)
  } else if (cmd === 'mark') {
    const [id, status] = plain
    // 912-5: a step done never nudges later — its entries that can still fire go off
    const r = await markEvent(sql, CAL, id, status, { got: one('got'), result: one('result') })
    // 983-7: a build's card follows its steps — the same message, no sound
    const moved = await editBuildCard(r.thread, {}).catch(() => false)
    console.log(`===PROJECTS_MARK=== ${r.id} → ${r.status} · matter ${r.thread}${r.off.length ? ` · calendar entry ${r.off.join(', ')} off` : ''}${moved ? ' · its build card moved' : ''}`)
  } else if (cmd === 'act') {
    // 1011-4: the secretary gives what its action of a matter brought; the engine tells the person and goes on
    const [id, status, ...what] = plain, { actSaid } = await import('../lib/engine/tools.mjs')
    const r = await actSaid(sql, CAL, id, { status, text: what.join(' '), ways: many('way'), artifact: one('artifact'), lang: LANG })
    console.log(r.late ? `===PROJECTS_ACT=== ${r.id} is ${r.state} already — nothing changed` : `===PROJECTS_ACT=== ${r.id} → ${r.state} · matter ${r.matter} — the node tells the person and goes on; write nothing more`)
  } else if (cmd === 'state') {
    const [id, state, ...why] = plain
    // no words of the person — the state in their language, never setState's English «state: <state>» on their row (✗ 2026-12-22)
    // 912-5: a matter done or cancelled — every entry of it that can still fire goes off (nothing turns them on by itself); 918: it ends the next contact by
    // place, a note of a place outlives its matter; 914: opened (again) — its check comes back when its own hour will not
    const { off, places, check, ...r } = await matterState(sql, CAL, id, state, why.join(' ') || stateWords(LANG, state))
    const back = check ? ` · its check is on the clock again: ${whenOf(check)} — ${CHECK_SAY}` : ''
    console.log(`===PROJECTS_STATE=== ${r.id} → ${r.state}${off.length ? ` · calendar entries off: ${off.join(', ')}` : ''}${places.length ? ` · place plan off: ${places.join(', ')}` : ''}${back}`)
  } else if (cmd === 'check') {
    // 989-14 (Roma 3016: «при необходимости поставить задачу на будущее на несколько дней вперёд чтобы потом напомнить»)
    const [id] = plain
    const when = atOf()
    if (!isId(id) || !when) fail('check <matter id> --at "YYYY-MM-DD HH:MM" — the minute of its next check', 2)
    const file = await getNode(sql, id)
    if (!file || file.kind !== 'file' || file.state === 'done' || file.state === 'cancelled' || isQuiet(file)) fail(`check: «${clip(id, 40)}» is not an open matter`, 2)
    const own = entryOf(readSchedule(CAL), file.next_entry)
    if (own && !isCheck(own) && own.enabled !== false && !timeLost(readSchedule(CAL), file)) fail(`check: «${clip(file.title, 60)}» holds a time of its own (${whenOf(own)}) — leave it; the person's time is never replaced`, 2)
    const entry = await armCheck(sql, CAL, file, new Date(), file.next_step, when)
    console.log(`===PROJECTS_CHECK=== ${id} «${clip(file.title, 80)}» · its next check ${whenOf(entry)} (calendar entry ${entry.id}) — nothing goes to the person now`)
  } else if (cmd === 'ask') {
    // 989-14 (Roma 3013: «задачи на сегодня и это один вопрос»): ONE card through the core, one wide button per matter (990)
    // 993-2 (Roma 3179, the card «Эти два дела ещё живы? mxrfznot… mxpdv…» over one button): `--file` takes its value, so no id stays in
    // the words; the question is the code's, by the number of buttons (`askQuestion`) — words given before 993 are accepted and unused;
    // a matter left out is named with why, so the agent can say it in one line instead of guessing
    const ids = many('file')
    if (!ids.length) fail('ask --file <id> [--file <id>]… — the question is the code\'s, by the number of matters', 2)
    const { files, dropped } = await askPlan(sql, readSchedule(CAL), ids, LANG)
    const left = dropped.length ? ` · left out: ${dropped.map((d) => `${d.title ? `«${clip(d.title, 60)}»` : d.id} (${d.why})`).join(', ')}` : ''
    if (!files.length) fail(`ask: none of these is an open matter with a time — nothing to ask${left}`, 2)
    const question = askQuestion(files.length, LANG)
    const r = await askCore({ from: selfId(ROOT), question, files }, { env: { ...process.env, ...env } })
    let mine = ''
    if (!coreDelivered(r)) {
      const bot = botOf(env)
      const sent = []
      for (const chat of bot?.allowed ?? []) {
        const x = await sendWithButtons(env, { chat, text: `⏰ ${question}`, buttons: files.map((f) => ({ label: `💬 ${f.title}`, href: f.href })), max: MINUTE_FILES_MAX })
        if (x.ok) sent.push(chat)
      }
      mine = sent.length ? ` · the own bot sent it (${sent.length})` : ' · the own bot reached nobody'
    }
    // 993-11-4: the same question in each matter's own chat, with its two keys — an older core gives no id, then the question has its own
    const notice = r.id ?? newId()
    let kept = 0
    for (const f of files) {
      const last = (await listEvents(sql, f.thread)).find((e) => e.text && e.status !== 'planned')
      const k = await keepQuestion(sql, { notice, file: f.thread, href: f.href, last: last ? { text: last.text, at: last.at } : null, lang: LANG })
      if (!k.error) kept += 1
    }
    console.log(`===PROJECTS_ASK=== ${files.length} matter(s) · «${question}» · ${r.detail}${coreDelivered(r) ? ' · the core delivered the card in this chat' : mine} · kept in ${kept} matter chat(s)${left}`)
  } else if (cmd === 'rename') {
    // 1011 (kub97, 2026-12-24, need-20261224-f9b7bf): a voice heard «трактор» for «Fractera» — the matter, its events ahead and their bells say the right name; what was said stays as it was said
    const [id, ...words] = plain, title = words.join(' ').trim() || null, from = one('from') ?? null, to = one('to') ?? null
    if (!isId(id) || (title ? Boolean(from || to) : !(from && to))) fail('rename <matter id> "<the new name>"  or  rename <matter id> --from "<the wrong word>" --to "<the right one>" (every form of the word, in the matter and its events ahead)', 2)
    let r
    try { r = await renamed(sql, CAL, id, { title, from, to }, { lang: LANG }) } catch (e) { fail(String(e?.message ?? e), 2) }
    console.log(r ? `===PROJECTS_RENAME=== ${id} · «${r.before}» → «${r.title}» · events changed: ${r.events}; what was said before stays in the history as it was` : `===PROJECTS_RENAME=== ${id} · nothing here is called so — read it: npm run projects -- brief ${id}`)
  } else if (cmd === 'quiet') {
    // 914 (Roma's approval, card 12ecf0d0): «не напоминай про …» — the matter waits, quiet: every entry of it off, no next entry; nothing
    // re-arms it until a time is set again or it is opened
    // 917-8: the same function as the Mini App's «Не напоминать» (lib/projects/next.mjs) — one rule for the button and the words
    const [id, ...why] = plain
    if (!isId(id)) fail(`quiet <matter id> ["<their words>"] — no matter «${clip(id ?? '', 40)}»`, 2)
    let quiet
    try { quiet = await quietFile(sql, CAL, id, why.join(' '), new Date(), LANG) } catch (e) {
      if (e instanceof NextRefused) fail(e.code === 'no-file' ? `quiet <matter id> ["<their words>"] — no matter «${clip(id, 40)}»` : e.message, 2)
      throw e
    }
    const { file, off, places } = quiet
    console.log(`===PROJECTS_QUIET=== ${file.id} «${clip(file.title, 80)}» → waiting, quiet${off.length ? ` · calendar entries off: ${off.join(', ')}` : ''}${places.length ? ` · place reminders off: ${places.join(', ')}` : ''} — no check comes until a time is set again (next ${file.id} "<the event>" --at …) or it is opened (state ${file.id} open); tell the person in one line`)
  } else if (cmd === 'next') {
    const [id, ...words] = plain
    const step = words.join(' ')
    const when = atOf()
    if (has('clear')) {
      const { file, before, check, ended: gone } = await leadEnds(sql, CAL, id)
      // 918: the nearest event cleared ends the next contact by place — a matter has one next contact
      const ended = gone.map((x) => ` · the place plan ${x} gave way`).join('')
      // 914: a matter that is not closed always holds a time — its unfired next entry gives way to the check
      if (!check) console.log(`===PROJECTS_NEXT=== ${id} · no nearest event · the matter is ${isQuiet(file) ? 'quiet' : file.state}: no check${ended}`)
      else console.log(`===PROJECTS_NEXT=== ${id} · no nearest event · its check on the clock ${whenOf(check)} (calendar entry ${check.id}${before && before !== check.id ? `, replaced ${before}` : ''})${ended} — a matter that is not closed always holds a time; silence only by the person's word: quiet ${id}`)
    } else if (when) {
      if (one('entry')) fail('--at writes the entry itself: --at or --entry, not both', 2)
      const r = await nextAt(id, step, when, { mode: modeOf(), say: one('say'), repeat: one('repeat') ?? 'once', until: one('until'), minutes: minutesSaid(), where: one('place'), what: one('what'), wait: waitSaid() })
      console.log(`===PROJECTS_NEXT=== ${id} · next: ${clip(step, 120)} · on the clock ${whenOf(r.entry)}: ${MODE_WORDS[modeOf()]} · calendar entry ${r.entry.id}${r.dropped ? ` (replaced ${r.dropped.id})` : ''}${r.ended}${r.told} — say the minute to the person in words`)
    } else {
      if (one('place') || one('minutes')) fail('--place and --minutes belong to an event on the clock: name its day or its minute too, --at "YYYY-MM-DD[ HH:MM]"', 2)
      const r = await leadWaits(sql, CAL, id, { step, entry: one('entry') })
      console.log(`===PROJECTS_NEXT=== ${r.id} · next: ${r.next_step ?? '—'}${r.next_entry ? ` · calendar entry ${r.next_entry}` : ' · not on the clock (--at "YYYY-MM-DD HH:MM")'}`)
    }
  } else if (cmd === 'summary') {
    const [id, ...words] = plain
    const r = await setSummary(sql, id, words.join(' '))
    console.log(`===PROJECTS_SUMMARY=== ${r.id}`)
  } else if (cmd !== 'mirror') {
    fail('the first word is find | show | brief | pull | folder | plan | add | propose | drafts | item | event | record | mark | rename | state | quiet | next | near | near-list | near-off | summary | mirror | reply | due | artifact | artifacts | artifact-show | artifact-drop', 2)
  }
} catch (e) {
  fail(e.message, 2)
}
// A write is kept whatever the graph says (the database is the truth); only `mirror` itself fails when the graph does not take it.
const mirrored = await mirror()
process.exit(mirrored || cmd !== 'mirror' ? 0 : 1)
