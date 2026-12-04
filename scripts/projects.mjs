// THE TREE OF THE MINI APP'S PROJECTS — the agent's one command (node step 912-2; Roma, Telegram 3577: «как сделать так чтобы агент
// мог быстро посмотреть и найти ответ на вопрос где мы вообще обсуждаем токенизацию активов»; 3614: a tree of any depth below an item).
//   npm run projects -- find "<the person's words>" [--in <group>/<item>]   which file they mean, by meaning and words (no model)
//   npm run projects -- show <group>/<item> [--in <folder id>]                 one level: its three numbers, folders and files
//   npm run projects -- brief <id>                                              a file's card and its last events — enough to go on
//   npm run projects -- pull <id>                                               every event of a file in full, oldest first
//   npm run projects -- folder <group>/<item> "<name>" [--in <folder id>]      a new folder (an account, «Reels») at any depth
//   npm run projects -- add <group>/<item> "<title>" --text "<what was said>" [--in <folder id>] [--with "<name>"]… [--summary "<…>"]
//   npm run projects -- item <group> "<title>" [--line "<what lives here>"]    a new item of a group, as the person's «＋ Добавить»
//   npm run projects -- event <id> <said|found|decided|sent|reply|reminder|done|cancelled> "<words>" [--status planned|active|done]
//                          [--task "<…>"] [--got "<…>"] [--result "<…>"] [--entry <calendar id>] [--parent <event id>] [--with …]
//   npm run projects -- step <event id> <planned|active|done> [--got "<…>"] [--result "<…>"]      a step moves (Roma 3624)
//   npm run projects -- state <id> <open|waiting|done|cancelled> ["<why>"]
//   npm run projects -- next <id> "<the next step>" [--entry <calendar entry id>]
//   npm run projects -- summary <id> "<two sentences>"
//   npm run projects -- mirror                                                  write what the graph and the cards' vectors owe now
//   npm run projects -- reply "<your answer>" --chat <chat id> --open <file id | folder id | group/item> [--open …]
//                          912-4: your answer through your own bot with a button into the Mini App for each --open (at most three)
// Folders and files live in this element's database (`lib/projects/threads.mjs`, the only writer); every write is mirrored into this
// element's own graph space by functions (`lib/projects/mirror.mjs`) in the same run — the graph asleep, the write stays and the mirror
// is owed until the next run. 912-4: the same run puts every changed file's card into this element's vector collection `threads` — the
// core's hook searches it before each message of the person and names the file a vague phrase means (`⟦threads · …⟧`). The three numbers count by the calendar's own rule (`lib/cron/occurs.mjs` over data/cron.json).
// Lines start with ===PROJECTS_…=== for the agent; no key and no value is ever printed.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { entryChecks } from '../lib/cron/occurs.mjs'
import { addEvent, addFolder, addThread, children, ensureTables, fileNumbers, filesUnder, getNode, isId, listEvents, numbersOf, pathOf, projectOf, setNext, setState, setStep, setSummary } from '../lib/projects/threads.mjs'
import { find, flush, skeletonGraph } from '../lib/projects/mirror.mjs'
import { elementEnv, graphFor, sqlFor, vectorsFor } from '../lib/projects/store.mjs'
import { BUTTONS_MAX, sendWithButtons } from '../lib/projects/telegram.mjs'
import { addItem, readItems, treeDir, writeItems } from '../app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = elementEnv(ROOT)
const [cmd, ...rest] = process.argv.slice(2)
const many = (name) => rest.flatMap((a, i) => (a === `--${name}` && rest[i + 1] !== undefined ? [rest[i + 1]] : []))
const one = (name) => many(name)[0] ?? null
const FLAGS = new Set(['--in', '--with', '--summary', '--text', '--parent', '--happened', '--entry', '--lang', '--line', '--status', '--task', '--got', '--result', '--chat', '--open'])
const plain = rest.filter((a, i) => !a.startsWith('--') && !FLAGS.has(rest[i - 1]))
const fail = (msg, code = 1) => { console.log(`===PROJECTS_FAIL=== ${msg}`); process.exit(code) }
const LANG = one('lang') ?? (String(env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? 'en').split(',')[0].trim() || 'en')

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
const checks = () => {
  let plan = null
  try { plan = JSON.parse(readFileSync(join(ROOT, 'data', 'cron.json'), 'utf8')) } catch { /* no calendar yet — nothing is on */ }
  return entryChecks(plan && Array.isArray(plan.schedules) ? plan : null)
}
const href = (project, id) => `/${LANG}/tg/projects/${project}${id ? `/${id}` : ''}`
const dateOf = (unix) => (unix ? new Date(unix * 1000).toISOString().slice(0, 16).replace('T', ' ') : '—')
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const numbers = (n) => `${n.records} record(s) · ${n.withTasks} with tasks · ${n.today} today`
const at = async (id) => `${placeOf((await getNode(sql, id)).project)} › ${(await pathOf(sql, id)).map((p) => p.title).join(' › ')}`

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
  console.log(`===PROJECTS_FIND=== «${clip(text, 80)}» → ${r.candidates.length ? `${r.candidates.length} file(s)` : 'no file'}${r.graph === 'ok' ? '' : ` · by words only — the graph did not answer (${clip(r.graph, 120)})`}`)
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
  if (!r.candidates.length) console.log('nothing close enough: a new file — add it at the place that fits, and say where it went')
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

// 912-4 (Roma 3630): the answer with buttons — a file opens its chat page, a folder its level, `group/item` the item where «＋ Добавить»
// starts a new file. The words are the agent's whole answer of the turn: the node keeps only the last reply of a turn, so nothing after it.
if (cmd === 'reply') {
  const text = plain.join(' ').trim()
  const chat = one('chat')
  const opens = many('open')
  if (!text || !chat || !opens.length) fail('reply "<your answer>" --chat <chat id> --open <file id | folder id | group/item> [--open …]', 2)
  if (opens.length > BUTTONS_MAX) fail(`at most ${BUTTONS_MAX} buttons: one clearly nearer → one, close → two or three`, 2)
  const buttons = []
  for (const o of opens) {
    const project = projectOf(o)
    if (project) { buttons.push({ label: `＋ ${placeOf(project)}`, href: href(project) }); continue }
    const node = isId(o) ? await getNode(sql, o) : null
    if (!node) fail(`no file, folder or item «${clip(o, 60)}»`, 2)
    buttons.push({ label: `${node.kind === 'folder' ? '📁' : '💬'} ${node.title}`, href: href(node.project, node.id) })
  }
  const r = await sendWithButtons(env, { chat, text, buttons })
  if (!r.ok) fail(`not sent — ${r.detail}; answer in plain words with the reply tool instead`)
  console.log(`===PROJECTS_REPLY=== sent with ${buttons.length} button(s) · ${r.detail} — this message is your answer of the turn: send nothing after it`)
  process.exit(0)
}

if (cmd === 'brief' || cmd === 'pull') {
  const t = await getNode(sql, plain[0])
  if (!t || t.kind !== 'file') fail(`no file «${plain[0] ?? ''}»`, 2)
  const events = await listEvents(sql, t.id)
  console.log(`===PROJECTS_${cmd.toUpperCase()}=== ${numbers(fileNumbers(t, events, checks()))}`)
  console.log((await cardLines(t, events[0])).join('\n'))
  const shown = cmd === 'brief' ? events.slice(0, 8) : [...events].reverse()
  for (const e of shown) {
    const text = cmd === 'brief' ? clip(e.text, 240) : e.text
    const fields = [e.task && `task: ${e.task}`, e.got && `got: ${e.got}`, e.result && `result: ${e.result}`, e.entry && `calendar entry ${e.entry}`].filter(Boolean)
    console.log(`· ${dateOf(e.at)} ${e.kind} · ${e.status}${e.parent ? ` · branch of ${e.parent}` : ''}${e.parties.length ? ` · with ${e.parties.join(', ')}` : ''} · ${e.id}\n  ${text.replace(/\n/g, '\n  ')}${fields.length ? `\n  ${fields.map((f) => (cmd === 'brief' ? clip(f, 200) : f)).join('\n  ')}` : ''}`)
  }
  if (cmd === 'brief' && events.length > 8) console.log(`… ${events.length - 8} earlier event(s): npm run projects -- pull ${t.id}`)
  process.exit(0)
}

const happened = (raw) => {
  if (!raw) return undefined
  const d = Date.parse(`${raw}T12:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(d)) fail('--happened is YYYY-MM-DD', 2)
  return Math.floor(d / 1000)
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
    const project = projectOf(plain[0])
    if (!project) fail('add <group>/<item> "<title>" --text "<what was said>" [--in <folder id>]', 2)
    await itemMustExist(project)
    const r = await addThread(sql, { project, parent: one('in'), title: plain[1], text: one('text'), parties: many('with'), summary: one('summary'), source })
    console.log(`===PROJECTS_ADDED=== ${r.id} · ${await at(r.id)} · page ${href(project, r.id)}`)
  } else if (cmd === 'item') {
    const g = String(plain[0] ?? '')
    const section = sectionOf(g)
    if (!section) fail(`item <group> "<title>": no group «${g}» in the Mini App's Projects`, 2)
    const r = addItem(itemsOf(section, g), { title: plain[1], line: one('line') }, [LANG])
    if (r.error) fail(`the item is not added: ${r.error}`, 2)
    writeItems(TREE, section, g, r.items.map((x) => (x === r.item ? { ...x, added: { by: 'agent', at: x.added.at } } : x)))
    console.log(`===PROJECTS_ITEM=== ${g}/${r.item.slug} · page ${href(`${g}/${r.item.slug}`)} · it rides the next commit of this element`)
  } else if (cmd === 'event') {
    const [id, kind, ...words] = plain
    if (!isId(id)) fail('event <id> <kind> "<words>"', 2)
    const r = await addEvent(sql, { thread: id, kind, text: words.join(' '), status: one('status') ?? undefined, task: one('task'), got: one('got'), result: one('result'),
      entry: one('entry'), parent: one('parent'), parties: many('with'), happenedAt: happened(one('happened')), source })
    console.log(`===PROJECTS_EVENT=== ${r.id} · file ${r.thread}`)
  } else if (cmd === 'step') {
    const [id, status] = plain
    const r = await setStep(sql, id, status, { got: one('got'), result: one('result') })
    console.log(`===PROJECTS_STEP=== ${r.id} → ${r.status} · file ${r.thread}`)
  } else if (cmd === 'state') {
    const [id, state, ...why] = plain
    const r = await setState(sql, id, state, why.join(' '))
    console.log(`===PROJECTS_STATE=== ${r.id} → ${r.state}`)
  } else if (cmd === 'next') {
    const [id, ...words] = plain
    const r = await setNext(sql, id, { step: words.join(' '), entry: one('entry') ?? undefined })
    console.log(`===PROJECTS_NEXT=== ${r.id} · next: ${r.next_step ?? '—'}${r.next_entry ? ` · calendar entry ${r.next_entry}` : ''}`)
  } else if (cmd === 'summary') {
    const [id, ...words] = plain
    const r = await setSummary(sql, id, words.join(' '))
    console.log(`===PROJECTS_SUMMARY=== ${r.id}`)
  } else if (cmd !== 'mirror') {
    fail('the first word is find | show | brief | pull | folder | add | item | event | step | state | next | summary | mirror | reply', 2)
  }
} catch (e) {
  fail(e.message, 2)
}
// A write is kept whatever the graph says (the database is the truth); only `mirror` itself fails when the graph does not take it.
const mirrored = await mirror()
process.exit(mirrored || cmd !== 'mirror' ? 0 : 1)
