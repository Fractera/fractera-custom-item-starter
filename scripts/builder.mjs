#!/usr/bin/env node
// npm run builder — the builder of this element (node step 983-5): what it does now, its stop, its last act. An order goes to it by
// `npm run projects -- build …` (a new file) or `npm run projects -- hand <file id> "…" --kind build` (a file that stands already).
//   npm run builder -- status             what is built, since when, which step of how many; who waits and until when; the last check
//   npm run builder -- stop [<file id>]   the person said «останови»: the run and its programs end; its talk, memory and branch stay
//   npm run builder -- go <file id> [--force]   it goes on where it stopped; --force — the person's «строй всё равно» near the limit's end
//   npm run builder -- told '<json>'      the core's word while no run of a build works (it starts this AS the element): the build waits, works
//                                         again or could not start — its card says it (`projects -- build-told`)
//   npm run builder -- merge              ONLY the builder itself, in its copy: the node checks the copy (the whole prebuild, a real build) and
//                                         puts its commits into the main code — or prints the red lines, the next thing to fix
// Lines start with ===BUILD…=== for the agent; the reasons are in words.
import '../lib/clock-here.mjs'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildNow, mergeBuild, mergeWords, roleOf, startBuild, startWords, stopBuild, waitWords } from '../lib/matters/builder.mjs'
import { chosenEffort } from '../lib/matters/hand.mjs'
import { getNode, isId, listEvents } from '../lib/projects/threads.mjs'
import { elementEnv, sqlFor } from '../lib/projects/store.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = elementEnv(ROOT)
const [verb, ...rest] = process.argv.slice(2)
const plain = rest.filter((a) => !a.startsWith('--'))
const say = (...l) => { for (const x of l) console.log(x) }
const fail = (why, code = 1) => { say(`===BUILDER_FAIL=== ${why}`); process.exit(code) }
const hhmm = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

if (verb === 'told') {
  const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'projects.mjs'), 'build-told', rest[0] ?? ''], { cwd: ROOT, encoding: 'utf8', env: process.env, timeout: 50_000 })
  say(String(r.stdout ?? '').split('\n').find((l) => l.startsWith('===BUILD_TOLD')) ?? `===BUILD_TOLD_NOT=== ${String(r.stderr || r.stdout || r.error?.message || '').trim().slice(-200)}`)
  process.exit(0)
}
if (verb === 'merge') {
  // 🔒 The one who builds asks for the check of its own work; the talk and the matters never change the code
  if (roleOf(env) !== 'build') fail('only the builder merges, from its own copy — an order goes to it by `npm run projects -- build`')
  const c = await mergeBuild({ env, onStage: ({ stage, seconds, round }) => say(`  ${stage}${round > 1 ? ` (round ${round}: new code came into the main folder)` : ''} · ${seconds ?? 0} s`) })
  say(...mergeWords(c))
  process.exit(c.ok ? 0 : 1)
}

const { sql } = sqlFor(ROOT, env)
/** «step 2 of 4: …» of a build's file, or nothing. */
async function stepsOf(chat) {
  try {
    const steps = (await listEvents(sql, chat)).filter((e) => e.status)
    if (!steps.length) return ''
    const done = steps.filter((e) => e.status === 'done').length, now = steps.find((e) => e.status === 'active') ?? steps.find((e) => e.status === 'planned')
    return ` · ${done} of ${steps.length} steps done${now ? `, now: ${String(now.text).slice(0, 100)}` : ''}`
  } catch { return '' }
}

if (verb === 'status') {
  const b = await buildNow({ env })
  if (!b.ok) fail(b.reason)
  const r = b.running
  if (r) say(`===BUILD_RUNS=== «${r.title || r.chat}» (${r.chat}) since ${hhmm(r.startedAt)}${r.phase === 'preparing' ? ' · its copy of the code is being made' : r.phase === 'stopping' ? ' · it is being stopped' : ''}${await stepsOf(r.chat)}`)
  else say('===BUILD_NONE=== nothing is being built now')
  if (b.check?.state === 'running') say(`the node checks its copy now: ${b.check.stage}, ${b.check.seconds} s`)
  if (b.waiting) say(`«${b.waiting.title || b.waiting.chat}» (${b.waiting.chat}) waits: ${waitWords(b.waiting)}`)
  for (const q of b.queue ?? []) if (q.chat !== b.waiting?.chat) say(`next in the queue: «${q.title || q.chat}» (${q.chat})`)
  process.exit(0)
}
if (verb === 'stop') {
  const r = await stopBuild(plain[0] ?? null, { env })
  if (!r.ok) fail(r.reason === 'nothing-to-stop' ? 'nothing is being built and nothing waits' : r.reason)
  const of = r.stopped ?? r.dropped?.[0]
  say(`===BUILD_STOPPED=== «${of?.title || of?.chat}» (${of?.chat}) — what it committed stays on its branch, nothing of it is in the main code; on with it: npm run builder -- go ${of?.chat}`)
  process.exit(0)
}
if (verb === 'go') {
  const node = isId(plain[0]) ? await getNode(sql, plain[0]) : null
  if (!node || node.kind !== 'file') fail('go <file id> — the file of a build', 2)
  const r = await startBuild(sql, { chat: node.id, title: node.title, why: 'go', by: 'person', ...(await chosenEffort(sql, node.id)), force: rest.includes('--force'), text: 'The person said: go on with it. Read the file and what your branch holds, then build what is left.' }, { env })
  if (!r.ok) fail(r.reason)
  say(`===BUILD_GOES=== «${node.title}» — ${startWords(r)}`)
  process.exit(0)
}
fail('npm run builder -- status | stop [<file id>] | go <file id> [--force] | told \'<json>\' | merge', 2)
