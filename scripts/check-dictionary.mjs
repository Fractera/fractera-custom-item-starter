// THE DICTIONARY'S GUARD (core step 1011-1; Roma, 2026-12-24, Telegram 4177). A project holds matters, a matter holds events, an event takes
// time, a record is a line of the history (development-docs/glossary.md, «Projects, matters, events»). An agent speaks to its person with the
// words it reads, so an old word put back into an instruction, a skill, a task or a command's line stops the build. Comments of code are not
// read here: in code a matter is still `kind: 'file'`.
//   node scripts/check-dictionary.mjs           the element's own texts
//   node scripts/check-dictionary.mjs --self    the samples: every old word is caught, today's words pass
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
/** [what is wrong, the word of today] */
export const OLD = [
  [/projects -- step\b/, '`projects -- mark <event id> …`'],
  [/projects -- event \S+ (?:<kind>|(?:said|found|decided|sent|reply|reminder|done|cancelled)\b)/, '`projects -- record <matter id> <kind> "…"`'],
  [/<file id>|<step id>/, '<matter id>, <event id>'],
  [/\bplanned steps?\b/i, 'an event (it is planned)'],
  [/\b(?:file|matter)'s (?:next )?steps?\b|\bnext step of (?:the|a|this) (?:file|matter)\b/i, 'an event of the matter, its nearest event'],
  [/\bfiles? of (?:the Mini App's )?Projects\b|\b(?:file|matter) is a matter\b|\ba file that is not closed\b/i, 'a matter'],
  [/\bkinds? of activity\b|\bactivit(?:y|ies) of (?:the|a|their) (?:day|person|matter)\b/i, 'an event, its kind'],
  [/план(?:ы)? на сегодня|дат[аыу] дела/i, 'событие, ближайшее событие'],
  [/(?:^|[^а-яё])шаг(?:и|ов|а)? дела|файл(?:ы|а)? дела/i, 'события дела, дело'],
]
const GROUPS = ['.claude/modes', '.claude/skills/own-service-props-skills', '.claude/skills/build-skills']
const CODE = ['scripts/projects.mjs', 'lib/cron/wake.ts', 'lib/cron/pen.mjs', 'lib/covers/task.mjs', ...['lib/matters', 'lib/projects'].flatMap((d) => files(d, /(?<!\.test)\.mjs$/))].filter((p) => !/verbs\.mjs$/.test(p))
const UI = files('app/[lang]/(protectedLayer)/tg', /\.i18n\.ts$/)

function files(dir, name) {
  const at = join(ROOT, dir)
  if (!existsSync(at)) return []
  return readdirSync(at).flatMap((f) => (statSync(join(at, f)).isDirectory() ? files(join(dir, f), name) : name.test(f) ? [join(dir, f)] : []))
}

/** The old words of one text → [line, the words, the word of today]. `code` — comment lines are left out. */
export function wrongIn(text, { code = false } = {}) {
  return text.split('\n').flatMap((line, n) => {
    if (code && /^\s*(?:\/\/|\/?\*)/.test(line)) return []
    return OLD.flatMap(([re, now]) => { const m = re.exec(line); return m ? [[n + 1, m[0].trim(), now]] : [] })
  })
}

if (process.argv.includes('--self')) {
  const bad = ['npm run projects -- step x1 done', 'npm run projects -- event {id} found "x"', 'event <file id>', 'a planned step waits', 'the file\'s next step', 'a file of Projects', 'its kind of activity', 'Твой план на сегодня', 'шаги дела']
  const good = ['npm run projects -- event {id} "Mercadona" --at "2026-12-25 10:50"', 'npm run projects -- record {id} found "x"', 'npm run projects -- mark x1 done', 'the nearest event of the matter', 'the next step of the plan', 'План дела', 'a file you touch leaves clean']
  const missed = bad.filter((t) => !wrongIn(t).length), blamed = good.filter((t) => wrongIn(t).length)
  if (missed.length || blamed.length || wrongIn('// a planned step', { code: true }).length) { console.error(`===DICTIONARY_SELF_FAILED=== missed: ${missed.join(' | ')} · blamed: ${blamed.join(' | ')}`); process.exit(1) }
  console.log(`===DICTIONARY_SELF_OK=== ${bad.length} old words caught, ${good.length} of today pass`)
} else {
  const list = [['CLAUDE.md'], ...GROUPS.map((g) => files(g, /\.md$/)), UI].flat().filter((p) => existsSync(join(ROOT, p))).map((p) => [p, false]).concat(CODE.map((p) => [p, true]))
  const wrong = list.flatMap(([p, code]) => {
    const text = readFileSync(join(ROOT, p), 'utf8')
    return wrongIn(text, { code }).map(([n, w, now]) => `${relative(ROOT, join(ROOT, p))}:${n} — «${w}» → ${now}`)
  })
  if (wrong.length) { console.error(`===DICTIONARY_FAILED=== ${wrong.length} old word(s); the dictionary — development-docs/glossary.md\n${wrong.join('\n')}`); process.exit(1) }
  console.log(`===DICTIONARY_OK=== ${list.length} texts speak the dictionary's words`)
}
