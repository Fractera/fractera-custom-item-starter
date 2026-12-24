// THE WORDS OF `npm run projects` THAT TOUCH AN EVENT AND A RECORD (core step 1011-1; Roma, 2026-12-24, Telegram 4177 — the dictionary he
// approved, development-docs/glossary.md «Projects, matters, events»). An EVENT takes time and stands in the matter's plan; a RECORD is one
// line of the matter's history. Until 1011 the command `event` wrote the history, so an agent that did what the dictionary says did the
// opposite. Now `event` makes an event, `record` writes a record, `mark` moves an event. The names of before live for ONE release — the
// core's packs and a session that began earlier still say them — and answer with a hint; the guard `check:dictionary` keeps them out of every
// text an agent reads.
import { KINDS } from './threads.mjs'

export const RENAMED = '===PROJECTS_RENAMED==='

/** What was typed → { cmd, plain, hint }: the command of today. `plain` — the plain words after the command (args.mjs, `plainOf`), `flags` —
 *  every word typed, to see `--at` and `--status`. A name of today passes as it is, `hint` null.
 *  @param {string} cmd @param {string[]} plain @param {string[]} [flags] */
export function verbOf(cmd, plain, flags = []) {
  if (cmd === 'step') return { cmd: 'mark', plain, hint: 'an event is moved by `mark <event id> <planned|active|done>` now' }
  if (cmd === 'event' && plain.length > 2 && KINDS.includes(plain[1])) {
    const status = flags[flags.indexOf('--status') + 1]
    const planned = flags.includes('--at') || (flags.includes('--status') && ['planned', 'active'].includes(status))
    return planned
      ? { cmd: 'event', plain: [plain[0], plain.slice(2).join(' ')], kind: plain[1], hint: 'an event has no kind of a record: `event <matter id> "<words>" [--at …]`' }
      : { cmd: 'record', plain, hint: 'the history is written by `record <matter id> <kind> "<words>"` now; `event` makes an event of the plan' }
  }
  return { cmd, plain, hint: null }
}
