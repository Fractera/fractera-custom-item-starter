// THE THREADS OF THE MINI APP'S PROJECTS — the agent's one command (node step 912-2; Roma, Telegram 3577: «как сделать так чтобы агент
// мог быстро посмотреть и найти ответ на вопрос где мы вообще обсуждаем токенизацию активов»).
//   npm run projects -- find "<the person's words>" [--in <group>/<item>]      which thread they mean, by meaning (the graph, no model)
//   npm run projects -- show <group>/<item> [--tag <tag>]                         the chats of an item, the freshest first
//   npm run projects -- brief <id>                                                 the card and the last events — enough to go on
//   npm run projects -- pull <id>                                                  every event in full, oldest first
//   npm run projects -- add <group>/<item> "<title>" --text "<what was said>" [--tag <tag>]… [--with "<name>"]… [--summary "<…>"]
//   npm run projects -- event <id> <said|found|decided|sent|reply|reminder|done|cancelled> "<words>" [--parent <event id>]
//                          [--with "<name>"]… [--happened YYYY-MM-DD]
//   npm run projects -- state <id> <open|waiting|done|cancelled> ["<why>"]
//   npm run projects -- next <id> "<the next step>" [--entry <calendar entry id>]
//   npm run projects -- summary <id> "<two sentences>"
//   npm run projects -- item <group> "<title>" [--line "<what lives here>"]       a new item of a group, as the person's «＋ Добавить»
//   npm run projects -- mirror                                                     write what the graph owes now
// A chat is a thread in this element's database (`lib/projects/threads.mjs`, the only writer); every write is mirrored into this
// element's own graph space by functions (`lib/projects/mirror.mjs`) in the same run — the graph asleep, the write stays and the mirror
// is owed until the next run. Lines start with ===PROJECTS_…=== for the agent; no key and no value is ever printed.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { addEvent, addThread, ensureTables, getThread, isId, listEvents, listThreads, projectOf, setNext, setState, setSummary, tabsOf } from '../lib/projects/threads.mjs'
import { find, flush, skeletonGraph } from '../lib/projects/mirror.mjs'
import { elementEnv, graphFor, sqlFor } from '../lib/projects/store.mjs'
import { addItem, readItems, treeDir, writeItems } from '../app/[lang]/(protectedLayer)/tg/_libs/projects-catalog.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = elementEnv(ROOT)
const [cmd, ...rest] = process.argv.slice(2)
const many = (name) => rest.flatMap((a, i) => (a === `--${name}` && rest[i + 1] !== undefined ? [rest[i + 1]] : []))
const one = (name) => many(name)[0] ?? null
const FLAGS = new Set(['--in', '--tag', '--with', '--summary', '--text', '--parent', '--happened', '--entry', '--lang', '--line'])
const plain = rest.filter((a, i) => !a.startsWith('--') && !FLAGS.has(rest[i - 1]))
const fail = (msg, code = 1) => { console.log(`===PROJECTS_FAIL=== ${msg}`); process.exit(code) }
const LANG = one('lang') ?? (String(env.NEXT_PUBLIC_SUPPORTED_LANGUAGES ?? 'en').split(',')[0].trim() || 'en')

// ── the catalog: places in words, the tree for the mirror ──
const catalog = JSON.parse(readFileSync(join(ROOT, 'app', '[lang]', '(protectedLayer)', 'tg', '_data', 'projects.json'), 'utf8'))
const SECTIONS = catalog.sections ?? []
const TREE = treeDir(ROOT)
const itemsOf = (section, group) => readItems(TREE, section, group)
const all = (w) => [...new Set(Object.values(w ?? {}).filter(Boolean))].join(' / ')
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
const sectionOf = (group) => SECTIONS.find((s) => (s.groups ?? []).some((g) => g.slug === group))?.slug ?? null
const href = (t) => `/${LANG}/tg/projects/${t.project}/${t.id}`
const dateOf = (unix) => (unix ? new Date(unix * 1000).toISOString().slice(0, 16).replace('T', ' ') : '—')
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

let store
try { store = sqlFor(ROOT, env) } catch (e) { fail(e.message) }
const { sql } = store
const graph = graphFor(env)
try { await ensureTables(sql) } catch (e) { fail(`the database does not answer (${store.where}): ${e.message}`) }

async function mirror() {
  try {
    const r = await flush({ sql, learn: graph.learn, placeOf, skeleton: skeletonGraph(SECTIONS, itemsOf) })
    if (r.threads || r.tree) console.log(`===PROJECTS_MIRRORED=== ${r.threads} thread(s), ${r.events} event(s)${r.tree ? ', the tree' : ''} → the graph space «projects»`)
    return true
  } catch (e) {
    console.log(`===PROJECTS_MIRROR_OWED=== the graph did not take it (${clip(e.message, 200)}); the database keeps everything, the mirror catches up on the next run or \`npm run projects -- mirror\``)
    return false
  }
}

function cardLines(t, last) {
  const lines = [`${t.title} · ${placeOf(t.project)} · ${t.state}${t.facets.length ? ` · ${t.facets.join(', ')}` : ''} · id ${t.id}`]
  if (last) lines.push(`   last: ${last.kind} ${dateOf(last.at)} — ${clip(last.text, 160)}`)
  if (t.next_step || t.next_entry) lines.push(`   next: ${t.next_step ?? '—'}${t.next_entry ? ` (calendar entry ${t.next_entry})` : ''}`)
  if (t.summary) lines.push(`   gist: ${t.summary}`)
  lines.push(`   page: ${href(t)}`)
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
  console.log(`===PROJECTS_FIND=== «${clip(text, 80)}» → ${r.candidates.length ? `${r.candidates.length} thread(s)` : 'no thread'}${r.graph === 'ok' ? '' : ` · by words only — the graph did not answer (${clip(r.graph, 120)})`}`)
  for (const [n, c] of r.candidates.entries()) {
    const last = (await listEvents(sql, c.thread.id))[0]
    console.log([`${n + 1}. ${cardLines(c.thread, last)[0]}`, ...cardLines(c.thread, last).slice(1)].join('\n'))
  }
  if (r.places.length) console.log(`places that fit: ${r.places.map((p) => (p.includes('/') ? `${placeOf(p)} (${p})` : p)).join(' · ')}`)
  if (!r.candidates.length) console.log('nothing close enough: a new thread — add it under the place that fits, and say where it went')
  else if (r.candidates.length > 1) console.log('two or more close: ask the person one question with their titles, never guess')
  process.exit(0)
}

if (cmd === 'show') {
  const project = projectOf(plain[0])
  if (!project) fail('show <group>/<item>', 2)
  const list = await listThreads(sql, { project, facet: one('tag') })
  const tabs = tabsOf(await listThreads(sql, { project }))
  console.log(`===PROJECTS_SHOW=== ${placeOf(project)} (${project}) · ${list.length} thread(s)${tabs.length ? ` · tabs: ${tabs.join(', ')}` : ''}`)
  for (const t of list) console.log(`- ${t.title} · ${t.state}${t.facets.length ? ` · ${t.facets.join(', ')}` : ''} · ${dateOf(t.last_event)} · id ${t.id}`)
  process.exit(0)
}

if (cmd === 'brief' || cmd === 'pull') {
  const t = await getThread(sql, plain[0])
  if (!t) fail(`no thread «${plain[0] ?? ''}»`, 2)
  const events = await listEvents(sql, t.id)
  console.log(`===PROJECTS_${cmd.toUpperCase()}===`)
  console.log(cardLines(t, events[0]).join('\n'))
  const shown = cmd === 'brief' ? events.slice(0, 8) : [...events].reverse()
  for (const e of shown) {
    const text = cmd === 'brief' ? clip(e.text, 240) : e.text
    console.log(`· ${dateOf(e.at)} ${e.kind}${e.parent ? ` (branch of ${e.parent})` : ''}${e.parties.length ? ` · with ${e.parties.join(', ')}` : ''} · ${e.id}\n  ${text.replace(/\n/g, '\n  ')}`)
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

try {
  if (cmd === 'add') {
    const project = projectOf(plain[0])
    if (!project) fail('add <group>/<item> "<title>" --text "<what was said>"', 2)
    const [g, i] = project.split('/')
    const section = sectionOf(g)
    if (!section) fail(`no group «${g}» in the Mini App's Projects (tg/_data/projects.json)`, 2)
    const items = itemsOf(section, g)
    if (!items.some((x) => x.slug === i)) fail(`no item «${i}» in «${g}»${items.length ? ` — its items: ${items.map((x) => x.slug).join(', ')}` : ' — it has none yet'}; a new one: npm run projects -- item ${g} "<title>"`, 2)
    const r = await addThread(sql, { project, title: plain[1], text: one('text'), facets: many('tag'), parties: many('with'), summary: one('summary'), source })
    console.log(`===PROJECTS_ADDED=== ${r.id} under ${placeOf(project)} · page ${href({ project, id: r.id })}`)
  } else if (cmd === 'item') {
    const g = String(plain[0] ?? '')
    const section = sectionOf(g)
    if (!section) fail(`item <group> "<title>": no group «${g}» in the Mini App's Projects`, 2)
    const r = addItem(itemsOf(section, g), { title: plain[1], line: one('line') }, [LANG])
    if (r.error) fail(`the item is not added: ${r.error}`, 2)
    writeItems(TREE, section, g, r.items.map((x) => (x === r.item ? { ...x, added: { by: 'agent', at: x.added.at } } : x)))
    console.log(`===PROJECTS_ITEM=== ${g}/${r.item.slug} · page /${LANG}/tg/projects/${g}/${r.item.slug} · it rides the next commit of this element`)
  } else if (cmd === 'event') {
    const [id, kind, ...words] = plain
    if (!isId(id)) fail('event <id> <kind> "<words>"', 2)
    const r = await addEvent(sql, { thread: id, kind, text: words.join(' '), parent: one('parent'), parties: many('with'), happenedAt: happened(one('happened')), source })
    console.log(`===PROJECTS_EVENT=== ${r.id} · thread ${r.thread}`)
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
    fail('the first word is find | show | brief | pull | add | item | event | state | next | summary | mirror', 2)
  }
} catch (e) {
  fail(e.message, 2)
}
// A write is kept whatever the graph says (the database is the truth); only `mirror` itself fails when the graph does not take it.
const mirrored = await mirror()
process.exit(mirrored || cmd !== 'mirror' ? 0 : 1)
