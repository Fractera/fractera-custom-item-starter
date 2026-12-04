// THIS ELEMENT'S CALENDAR — every change of `data/cron.json` goes through the one pen `lib/cron/pen.mjs` (core step 699).
//   npm run calendar -- list
//   npm run calendar -- add --event <id> --name "<name>" [--message "<words>"] --time HH:MM --repeat once|daily|weekdays|weekly|monthly|yearly
//                          --start YYYY-MM-DD [--until YYYY-MM-DD] [--id <id>]
//   npm run calendar -- pause <id> · resume <id> · cancel <id> · repeats off|on
//
// Why a command and not a hand edit — the pen's header (the owner of the node, 2026-11-08: a hand-written `saidAt` made the core's
// canvas call an entry «missed» before it existed). 912-5: an entry that belongs to a file of the Mini App's Projects (`thread`) is
// changed only through that file — `npm run projects -- next | step | state` — and refused here: the file holds its id.
import { boundWhy, catalogOf, elementDirOf, entryOf, lineOf, newEntry, readSchedule, saveSchedule } from '../lib/cron/pen.mjs'

const DIR = elementDirOf()
const [cmd, ...rest] = process.argv.slice(2)
const flag = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] ?? '' : null }
const fail = (msg) => { console.log(`===CALENDAR_FAIL=== ${msg}`); process.exit(1) }
const plan = readSchedule(DIR)

if (cmd === 'list' || !cmd) {
  console.log(plan.schedules.length ? plan.schedules.map(lineOf).join('\n') : 'no entries')
  if (plan.repeatsPaused) console.log('all repeating entries are paused (repeatsPaused)')
  process.exit(0)
}

if (cmd === 'add') {
  let entry
  try {
    entry = newEntry(plan, { event: flag('--event'), name: flag('--name'), message: flag('--message'), time: flag('--time'), repeat: flag('--repeat'),
      start: flag('--start'), until: flag('--until'), id: flag('--id') }, { events: catalogOf(DIR) })
  } catch (e) { fail(e.message) }
  plan.schedules.push(entry)
  saveSchedule(DIR, plan)
  console.log(`===CALENDAR_OK=== added ${lineOf(entry)}`)
  process.exit(0)
}

if (['pause', 'resume', 'cancel'].includes(cmd)) {
  const id = rest[0]
  const s = entryOf(plan, id)
  if (!s) fail(`no entry «${id ?? ''}» — npm run calendar -- list`)
  const why = boundWhy(s)
  if (why) fail(why)
  if (cmd === 'cancel') plan.schedules = plan.schedules.filter((x) => x.id !== id)
  else s.enabled = cmd === 'resume'
  saveSchedule(DIR, plan)
  console.log(`===CALENDAR_OK=== ${cmd}d ${id}`)
  process.exit(0)
}

if (cmd === 'repeats') {
  const v = rest[0]
  if (!['on', 'off'].includes(v)) fail('repeats on|off')
  plan.repeatsPaused = v === 'off'
  saveSchedule(DIR, plan)
  console.log(`===CALENDAR_OK=== repeating entries ${v === 'off' ? 'paused' : 'on'}`)
  process.exit(0)
}

fail('list · add … · pause <id> · resume <id> · cancel <id> · repeats on|off')
