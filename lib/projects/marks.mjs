// THE STATUS MARKS OF PROJECTS (node step 916; Roma, Telegram 3997: «раздел должен иметь индикацию того что в нём лежит активная
// задача … серый … зелёный … оранжевый … красный»; 4007: the marks on the right of a row, the title never moved). Pure functions over the
// files and the calendar — no model, no state of their own:
//   overdue — a file that is not closed which the clock reminded and nothing came since (its newest event is a `reminder` — the person
//             was asked and has not answered; the clock re-arms its next check by itself, 914, so a passed minute alone rarely stays), or
//             whose one-time entry (its next step or a planned step) passed while that step is not done — the rule of `due overdue`;
//   active  — a file that is open or waiting and not overdue;
//   done    — a finished file. A cancelled one counts nowhere.
// Marks are summed up the tree: a folder, an item, a group, a section — every file below it.
import { isOff } from '../cron/occurs.mjs'
import { passed } from '../cron/pen.mjs'

export const CLOSED = new Set(['done', 'cancelled'])
export const ZERO = Object.freeze({ overdue: 0, active: 0, done: 0 })

/** Each file's own mark — 'overdue' | 'active' | 'done' | null (cancelled).
 *  @param {{ id: string, state: string, next_entry?: string | null }[]} files
 *  @param {{ thread: string, id: string, entry: string | null, status: string }[]} planned  the files' planned steps with an entry
 *  @param {{ schedules?: object[] } | null} plan  data/cron.json
 *  @param {Map<string, string>} [lastKinds]  each file's newest event kind
 *  @returns {Map<string, 'overdue' | 'active' | 'done' | null>} */
export function fileMarks(files, planned, plan, now = new Date(), lastKinds = new Map()) {
  const byId = new Map((plan?.schedules ?? []).map((s) => [s.id, s]))
  const stepsOf = new Map()
  for (const p of planned) if (p.entry) stepsOf.set(p.thread, [...(stepsOf.get(p.thread) ?? []), p])
  const out = new Map()
  for (const f of files) {
    if (f.state === 'done') { out.set(f.id, 'done'); continue }
    if (f.state === 'cancelled') { out.set(f.id, null); continue }
    const late = (s) => s && s.repeat === 'once' && !isOff(plan, s) && passed(s, now)
    const nextLate = f.next_entry ? late(byId.get(f.next_entry)) : false
    // a planned step is still planned (not done) — its entry behind is overdue; a done step is never listed here
    const stepLate = (stepsOf.get(f.id) ?? []).some((p) => late(byId.get(p.entry)))
    const unanswered = lastKinds.get(f.id) === 'reminder'
    out.set(f.id, nextLate || stepLate || unanswered ? 'overdue' : 'active')
  }
  return out
}

/** The sum of marks over some files. @param {Map<string, string | null>} marks @param {string[]} ids */
export function sumMarks(marks, ids) {
  const sum = { overdue: 0, active: 0, done: 0 }
  for (const id of ids) { const m = marks.get(id); if (m) sum[m]++ }
  return sum
}
