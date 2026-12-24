// THE PLANNER TALKS IN THE GENERAL CHAT (core step 1011-6; Roma, 2026-12-24, Telegram 4105: «нужно провести со мной диалог на тему планирование»; 4111: one card at the end). Everything the loop needs of the
// world while the person waits: the head, the points of places, the choices on the buttons, a message of its own for a question, one card when nothing is asked any more. One set for the server's minute,
// for the Mini App's doors and for the command that heard the person (`npm run projects -- plan`), so a talk begun by one is carried on by any other. No agent speaks here: the words are the engine's.
import { entryOf, passed, readSchedule } from '../cron/pen.mjs'
import { dayWords } from '../day-words.mjs'
import { firstAt } from '../day/day.mjs'
import { hourIn } from '../day/fit-words.mjs'
import { offerFor } from '../day/plan.mjs'
import { entrySaid, takeSaid } from '../day/say.mjs'
import { sendDayAsk } from '../day/send.mjs'
import { countDay } from '../maps/engine.mjs'
import { matterModel, matterPerson, runMatter, runNow } from '../matters/dispatch.mjs'
import { routeOf } from '../matters/hand.mjs'
import { fileHref, isCheck } from '../projects/clock.mjs'
import { sendMatterCard, treeOf } from '../projects/matter-card.mjs'
import { botOf, closeAsk, keepReply, linkLang, personZone, rowsOf, sendWithButtons } from '../projects/telegram.mjs'
import { choicesOf, keepHome, PATIENCE, spotOf } from './choices.mjs'
import { DECIDE, LIVE } from './events.mjs'
import { actionRow, eventRow } from './hand.mjs'
import { keepNeed } from './need.mjs'
import { AGAIN, wordsOf } from './questions.mjs'
import { askCorePack } from './think.mjs'
import { instruments } from './tools.mjs'

const WORDS = {
  ru: { voice: '🗓 Планировщик', orSay: 'Или ответь словами.', gone: '⏳ Уже решено', again: '↩️ Понял, спрошу иначе', free: 'время ещё не выбрано', doing: (t) => `⚙️ Занимаюсь: ${t}`, yours: (t) => `✋ За тобой: ${t}`, check: (d, h) => `напомню ${d} в ${h}`, open: (t) => `💬 ${t}` },
  en: { voice: '🗓 Planner', orSay: 'Or just write it.', gone: '⏳ Decided already', again: '↩️ I see, let me ask again', free: 'its hour is not chosen yet', doing: (t) => `⚙️ On it: ${t}`, yours: (t) => `✋ Yours to do: ${t}`, check: (d, h) => `I will remind you ${d} at ${h}`, open: (t) => `💬 ${t}` },
}
const of = (lang) => WORDS[lang] ?? WORDS.en
const LINES = 3
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const inTime = (p, ms = PATIENCE) => { let t; return Promise.race([p.catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), ms) })]).finally(() => clearTimeout(t)) }

/** When and where an event is, in the person's words: «Mercadona, сегодня 10:50–11:40». Pure. @param {Record<string, any>} e @param {Record<string, any> | null} s its entry @param {{ lang: string, zone: string, now: Date }} q */
export function eventLine(e, s, { lang, zone, now }) {
  const place = e.place ? [e.place.name, e.place.address?.split(', ')[0]].filter(Boolean).join(', ') : null, day = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
  if (!s) return [place, e.day ? dayWords(e.day, day(now), lang) : null, of(lang).free].filter(Boolean).join(', ')
  const at = firstAt(s), last = e.minutes ? `–${hourIn(at + e.minutes * 60, zone)}` : ''
  return [place, `${dayWords(day(new Date(at * 1000)), day(now), lang)} ${hourIn(at, zone)}${last}`].filter(Boolean).join(', ')
}

/** What the card says when the talk is over: the events by their hour, those that wait, else the hour the matter comes back by itself. Pure. @returns {{ lines: string[], next: Record<string, any> | null }} */
export function planLines(events, plan, file, { lang, zone, now, actions = [] }) {
  // what the node does by itself has no hour of the person's; what it has no instrument for is theirs
  const deed = (e) => actions.find((a) => a.event === e.id && ['ready', 'starting', 'running'].includes(a.state) && (a.tool !== 'person' || a.input?.by)) ?? null, live = events.filter((e) => LIVE.has(e.state))
  const rows = live.filter((e) => e.entry || !deed(e)).map((e) => ({ e, s: (() => { const s = entryOf(plan, e.entry); return s && s.enabled !== false && !passed(s, now) ? s : null })() }))
  const set = rows.filter((r) => r.s).sort((a, b) => firstAt(a.s) - firstAt(b.s)), all = [...set, ...rows.filter((r) => !r.s)], many = all.length > 1
  const lines = live.map(deed).filter(Boolean).slice(0, LINES).map((a) => of(lang)[a.tool === 'person' ? 'yours' : 'doing'](clip(a.goal, 80)))
  lines.push(...all.slice(0, LINES).map(({ e, s }) => `🗓 ${e.what === DECIDE ? clip(e.title, 80) : `${many && !e.place ? `${clip(e.title, 40)}: ` : ''}${eventLine(e, s, { lang, zone, now })}`}`))
  const check = set.length ? null : entryOf(plan, file.next_entry)
  if (check && isCheck(check) && !passed(check, now)) { const at = firstAt(check), day = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(d); lines.push(`🔔 ${of(lang).check(dayWords(day(new Date(at * 1000)), day(now), lang), hourIn(at, zone))}`) }
  return { lines, next: set[0]?.s ?? null }
}

/**
 * @param {{ sql: import('./hand.mjs').Sql, dir: string, root?: string, env?: Record<string, string | undefined>, lang?: string, fetchImpl?: typeof fetch, clock?: () => Date, find?: any, day?: any }} at
 *   root — where the element's code stands, dir — where its data does; find, day — the map and the engine of time (tests)
 * @returns the loop's `io` with `heard` — what was said to the person, in its order
 */
export function liveIo({ sql, dir, root = process.cwd(), env = process.env, lang = linkLang(env), fetchImpl = fetch, clock = () => new Date(), find, day = (x) => countDay(x, { env }) }) {
  const words = wordsOf(lang), w = of(lang), href = linkLang(env), zone = personZone(env), alone = () => (botOf(env)?.allowed.length ?? 0) < 2
  const whose = async (file) => { const chat = await matterPerson(sql, file.id, env); return { chat, person: { who: chat, alone: alone() } } }
  const evOf = async (id) => (id ? eventRow((await sql('SELECT * FROM tg_events WHERE id = ?', [id]))[0]) : null)
  const heard = []
  const ask = (q) => ({ sql, dir, env, lang, zone, now: clock(), day, ...(find ? { find } : {}), ...q })
  const route = async (chat, kind) => routeOf({ kind, chosen: await matterModel(sql, chat) })
  return {
    lang, clock, heard,
    think: (pack, input) => askCorePack(pack, input, { env, fetchImpl }),
    tree: () => treeOf(root),
    spot: (name) => spotOf(ask({ person: { who: null, alone: alone() } }), name),
    home: async (words, file) => keepHome(ask({ person: file.state === 'new' ? { who: null, alone: alone() } : (await whose(file)).person }), words),
    choices: async (q, file) => (['where', 'when'].includes(q.kind) ? choicesOf(ask({ person: (await whose(file)).person }), q, await evOf(q.about?.event)) : null),
    tools: instruments({
      env,
      run: async (a, text) => { const r = await route(String(a.matter), 'research'); return runMatter(sql, { chat: String(a.matter), title: String(a.goal), text, why: 'step', model: r.model, effort: r.effort, by: r.by }, { env, fetchImpl }) },
      now: (a) => runNow(String(a.matter), { env, fetchImpl }),
    }),
    need: (tool) => keepNeed(tool, { env, fetchImpl }),
    run: (file, text, talk = null) => runMatter(sql, { chat: String(file.id), title: String(file.title), text: talk?.text ?? text, why: 'words', said: text, ...(talk ? { model: talk.model, effort: talk.effort, by: talk.by, kind: talk.kind } : {}) }, { env, fetchImpl }),
    /** The news of a matter and its question, a message of their own; nobody to say it to, no bot — not said. */
    async tell({ file, q, text }) {
      const { chat } = await whose(file)
      if (!chat) return { ok: false }
      const keys = (q?.buttons ?? []).flatMap(([v, label], i) => (v === 'words' ? [] : [{ label, href: v === 'home' ? `/${href}/tg/maps/places/new?as=home` : `/${href}/tg/ask/${q.id}?v=${i}`, row: q.kind === 'when' ? Math.floor(i / 2) + 1 : i + 1 }]))
      const buttons = keys.length ? keys : [{ label: w.open(clip(file.title, 50)), href: fileHref(file, href) }], full = q?.buttons?.some(([v]) => v === 'words') ? `${text}\n${w.orSay}` : text
      const r = await sendWithButtons(env, { chat, text: full, buttons, voice: w.voice, max: 4 }, fetchImpl)
      if (!r.ok) return r
      await keepReply(sql, { files: [file.id], chat, messageId: r.messageId, text: full, rows: rowsOf(buttons, 4), ask: q?.id ?? null })
      heard.push(text)
      return r
    },
    /** An answered question: its own message says what came of it. */
    async close(q) {
      const at = /^at:(.+)$/.exec(q.answer ?? '')?.[1], label = at ? eventLine({}, { start: at.slice(0, 10), time: at.slice(11) }, { lang, zone, now: clock() }) : q.buttons.find(([v]) => v === q.answer)?.[1] ?? q.answer
      await closeAsk(sql, env, { ask: q.id, text: `${q.about?.said ?? q.text}\n${q.answer === AGAIN ? w.again : q.state === 'answered' && label ? `✅ ${label}` : w.gone}` }, fetchImpl).catch(() => null)
    },
    /** The talk is over: the matter's one card, with what the day says of its hour. */
    async card(file, { told = [] } = {}) {
      const { chat, person } = await whose(file), now = clock()
      if (!chat) return { ok: false }
      const events = (await sql('SELECT * FROM tg_events WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(eventRow), actions = (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(actionRow), { lines, next } = planLines(events, readSchedule(dir), file, { lang, zone, now, actions }), at = { env, lang, person, now: Math.floor(now.getTime() / 1000) }
      const said = next ? await inTime(entrySaid(sql, dir, next.id, at, { day })) : null
      if (next && said && !said.alarm && !said.away) await inTime(offerFor(sql, dir, { ...at, at: firstAt(next), file: file.id, state: 'new' }, { day }))
      const more = await takeSaid(sql, { files: [file.id], lang }).catch(() => ({ lines: [], asks: [] }))
      const all = [...told, ...lines, ...more.lines], text = all.join('\n') || file.title, gist = [...lines, ...more.lines].map((l) => { const t = l.replace(/^(?:🗓|🔔|⚙️|✋) /u, ''); return `${t[0].toUpperCase()}${t.slice(1)}`.replace(/\.$/, '') }).join('. ') || text
      let r = await sendMatterCard(sql, { env, root, lang: href, fetchImpl }, { id: file.id, chat, text, gist })
      if (!r.ok) r = await sendWithButtons(env, { chat, text: `${file.title}\n${text}`, buttons: [{ label: w.open(clip(file.title, 50)), href: fileHref(file, href) }], voice: w.voice }, fetchImpl)
      if (!r.ok) return r
      heard.push(`«${file.title}»: ${text}`)
      for (const a of more.asks) if ((await sendDayAsk(sql, env, { chat, files: [file.id], ask: a }, fetchImpl)).ok) heard.push(a.text)
      return r
    },
    /** A reminder is a line of the day with no card. */
    reminded: ({ title, at, repeat }) => { const s = { start: at.slice(0, 10), time: at.slice(11) }; return lang === 'ru' ? `🔔 Напомню ${repeat && repeat !== 'once' ? `${{ daily: 'каждый день', weekdays: 'по будням', weekly: 'каждую неделю', monthly: 'каждый месяц', yearly: 'каждый год' }[repeat]}, начиная ${dayWords(s.start, new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(clock()), lang)} в ${hourIn(firstAt(s), zone)}` : eventLine({}, s, { lang, zone, now: clock() }).replace(/ (\d\d:\d\d)$/, ' в $1')}: «${title}»` : `🔔 I will remind you ${repeat && repeat !== 'once' ? `${repeat}, from ` : ''}${eventLine({}, s, { lang, zone, now: clock() }).replace(/ (\d\d:\d\d)$/, ' at $1')}: «${title}»` },
    words,
  }
}
