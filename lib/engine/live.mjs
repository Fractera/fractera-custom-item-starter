// THE PLANNER TALKS IN THE GENERAL CHAT (core step 1011-6; Roma, 2026-12-24, Telegram 4105: «нужно провести со мной диалог на тему планирование»; 4111: one card at the end). Everything the loop needs of the
// world while the person waits: the head, the points of places, the choices on the buttons, a message of its own for a question, one card when nothing is asked any more. One set for the server's minute,
// for the Mini App's doors and for the command that heard the person (`npm run projects -- plan`), so a talk begun by one is carried on by any other. No agent speaks here: the words are the engine's.
import { createHash } from 'node:crypto'
import { entryOf, passed, readSchedule } from '../cron/pen.mjs'
import { askClock } from '../clock-ask.mjs'
import { placeMark } from '../cron/mark.mjs'
import { dayWords } from '../day-words.mjs'
import { firstAt } from '../day/day.mjs'
import { hourIn } from '../day/fit-words.mjs'
import { offerFor } from '../day/plan.mjs'
import { entrySaid, takeSaid } from '../day/say.mjs'
import { sendDayAsk } from '../day/send.mjs'
import { coverStep } from '../covers/step.mjs'
import { countDay } from '../maps/engine.mjs'
import { matterModel, matterPerson, runMatter, runNow } from '../matters/dispatch.mjs'
import { routeOf } from '../matters/hand.mjs'
import { fileHref, isCheck } from '../projects/clock.mjs'
import { CARDS } from '../projects/mirror.mjs'
import { vectorsFor } from '../projects/store.mjs'
import { mattersHad, placeOf } from './routes.mjs'
import { levelsOf, sendMatterCard, treeOf } from '../projects/matter-card.mjs'
import { botOf, keepReply, linkLang, personZone, sendKeys, sendWithButtons } from '../projects/telegram.mjs'
import { choicesOf, keepHome, PATIENCE, spotOf } from './choices.mjs'
import { replaceParts } from '../chat/store.mjs'
import { chosenHow, dayAt, deskSay, deskWords, nameOf, openDoor, talkedHere, textOf } from './desk.mjs'
import { LIVE, MIND } from './events.mjs'
import { askMemory, guestsFor } from './guests.mjs'
import { actionRow, eventRow, questionRow, tell as keep } from './hand.mjs'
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
  return [place, `${dayWords(day(new Date(at * 1000)), day(now), lang)} ${hourIn(at, zone)}${last}${placeMark(s, lang)}`].filter(Boolean).join(', ')
}

/** What the card says when the talk is over: the events by their hour, those that wait, else the hour the matter comes back by itself. Pure. @returns {{ lines: string[], next: Record<string, any> | null }} */
export function planLines(events, plan, file, { lang, zone, now, actions = [], sign = () => '🗓' }) {
  // what the node does by itself has no hour of the person's; what it has no instrument for is theirs
  const deed = (e) => actions.find((a) => a.event === e.id && ['ready', 'starting', 'running'].includes(a.state) && (a.tool !== 'person' || a.input?.by)) ?? null, live = events.filter((e) => LIVE.has(e.state))
  // `was` — its hour is behind: the line says which one, for «время ещё не выбрано» would be untrue
  const rows = live.filter((e) => e.entry || !deed(e)).map((e) => { const s = entryOf(plan, e.entry), on = s && s.enabled !== false && !isCheck(s) ? s : null; return { e, s: on && !passed(on, now) ? on : null, was: on && passed(on, now) ? on : null } })
  const set = rows.filter((r) => r.s).sort((a, b) => firstAt(a.s) - firstAt(b.s)), all = [...set, ...rows.filter((r) => !r.s)], many = all.length > 1
  const lines = live.map(deed).filter(Boolean).slice(0, LINES).map((a) => of(lang)[a.tool === 'person' ? 'yours' : 'doing'](clip(a.goal, 80)))
  lines.push(...all.slice(0, LINES).map(({ e, s, was }) => `${sign(e)} ${MIND.has(e.what) ? clip(e.title, 80) : `${many && !e.place ? `${clip(e.title, 40)}: ` : ''}${eventLine(e, s ?? was, { lang, zone, now })}`}`))
  const check = set.length ? null : entryOf(plan, file.next_entry)
  if (check && isCheck(check) && !passed(check, now)) { const at = firstAt(check), day = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(d); lines.push(`🔔 ${of(lang).check(dayWords(day(new Date(at * 1000)), day(now), lang), hourIn(at, zone))}`) }
  return { lines, next: set[0]?.s ?? null }
}

/**
 * @param {{ sql: import('./hand.mjs').Sql, dir: string, root?: string, env?: Record<string, string | undefined>, lang?: string, fetchImpl?: typeof fetch, clock?: () => Date, find?: any, day?: any }} at
 *   root — where the element's code stands, dir — where its data does; find, day, think — the map, the engine of time, the head (tests)
 * @returns the loop's `io` with `heard` — what was said to the person, in its order
 */
export function liveIo({ sql, dir, root = process.cwd(), env = process.env, lang = linkLang(env), fetchImpl = fetch, clock = () => new Date(), find, day = (x) => countDay(x, { env }), think: head }) {
  const words = wordsOf(lang), w = of(lang), href = linkLang(env), zone = personZone(env), alone = () => (botOf(env)?.allowed.length ?? 0) < 2
  const whose = async (file) => { const chat = await matterPerson(sql, file.id, env); return { chat, person: { who: chat, alone: alone() } } }
  const evOf = async (id) => (id ? eventRow((await sql('SELECT * FROM tg_events WHERE id = ?', [id]))[0]) : null)
  const heard = [], d = deskWords(lang)
  const howOf = (matter) => chosenHow(sql, matter)
  /** A matter gets its picture with its first card, whoever gave birth to it (Roma, 2026-12-15, 1322; ✗ 2026-12-24, 4359: the planner's own never had one). Asked once, never waited for. */
  const cover = (file) => { if (file?.id && !['done', 'cancelled'].includes(file.state)) void coverStep(sql, { id: file.id, title: file.title }, { env, root, fetchImpl }).catch(() => null) }
  /** The day in whose chat they talk of this matter: a day ahead when they wrote there last, else today's (null). */
  const onOf = async (matter) => { for (const f of await sql("SELECT data FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said') ORDER BY at DESC, rowid DESC LIMIT 1", [matter])) { try { const on = JSON.parse(f.data).desk?.on; if (on > dayAt(clock(), zone)) return on } catch { /* today */ } } return null }
  /** The living line their first words were met with (1011-14): the way in is said by it, whenever it goes. */
  const invitationOf = async (matter) => { const [f] = await sql("SELECT id, data FROM tg_facts WHERE matter = ? AND kind = 'new' LIMIT 1", [matter]); try { const line = f && JSON.parse(f.data).line; return line ? { line, of: f.id } : {} } catch { return {} } }
  const memoryOf = async (matter) => { try { return JSON.parse((await sql('SELECT data FROM tg_facts WHERE id = ?', [`memory:${matter}`]))[0]?.data ?? '{}').known ?? [] } catch { return [] } }
  const think = head ?? ((pack, input, how = null) => askCorePack(pack, input, { env, fetchImpl, model: how?.model ?? null, effort: how?.effort ?? null }))
  const ask = (q) => ({ sql, dir, env, lang, zone, now: clock(), day, ...(find ? { find } : {}), ...q })
  const route = async (chat, kind) => routeOf({ kind, chosen: await matterModel(sql, chat) })
  const io = {
    lang, clock, heard,
    think,
    tree: () => treeOf(root),
    /** 1011-13: where the like matters of before lie, by their words and by meaning; the store silent — by the words alone. Several places come with their names, for the keys. */
    async place(title, tree) {
      const had = await mattersHad(sql), hits = had.length ? await inTime((async () => (await vectorsFor(env)?.search(CARDS, title)) ?? [])()) ?? [] : []
      const r = placeOf(title, had, { tree, hits: hits.map((x) => ({ id: x.refId, score: Number(x.score) || 0 })) })
      return r?.ask ? { ask: await Promise.all(r.ask.map(async (project) => ({ project, label: (await levelsOf(sql, { id: '', project }, { root, lang })).levels.slice(1).join(' › ') }))) } : r
    },
    spot: (name) => spotOf(ask({ person: { who: null, alone: alone() } }), name),
    home: async (words, file) => keepHome(ask({ person: file.state === 'new' ? { who: null, alone: alone() } : (await whose(file)).person }), words),
    choices: async (q, file) => (['where', 'when', 'guests'].includes(q.kind) ? choicesOf(ask({ person: (await whose(file)).person, matter: file.id, memory: await memoryOf(file.id), guests: async (x) => guestsFor({ sql, think, memory: await memoryOf(file.id), now: clock(), how: await howOf(file.id) }, { occasion: x.about?.occasion ?? file.title, matter: file.id }) }), q, await evOf(q.about?.event)) : null),
    /** The deep memory is asked about the people of a plan beside the talk: 10 to 20 seconds, once for a matter, only by the server that stays (1011-11). */
    async recall() {
      for (const row of await sql(`SELECT e.matter, n.title FROM tg_events e JOIN tg_nodes n ON n.id = e.matter WHERE e.what = 'invite' AND e.state = 'open' AND NOT EXISTS (SELECT 1 FROM tg_facts f WHERE f.id = 'memory:' || e.matter) LIMIT 2`, [])) {
        if (recalling.has(row.matter)) continue
        recalling.add(row.matter)
        askMemory(lang === 'ru' ? `С кем я уже собирался: ${row.title}` : `Whom did I meet with: ${row.title}`, { env, lang }).then((known) => keep(sql, dir, { id: `memory:${row.matter}`, kind: 'memory', matter: row.matter, data: { known } }, () => ({}))).catch(() => null).finally(() => recalling.delete(row.matter))
      }
    },
    tools: instruments({
      env, lang,
      run: async (a, text) => { const r = await route(String(a.matter), 'research'); return runMatter(sql, { chat: String(a.matter), title: String(a.goal), text, why: 'step', model: r.model, effort: r.effort, by: r.by }, { env, fetchImpl }) },
      now: (a) => runNow(String(a.matter), { env, fetchImpl }),
    }),
    need: (tool) => keepNeed(tool, { env, fetchImpl }),
    run: (file, text, talk = null) => runMatter(sql, { chat: String(file.id), title: String(file.title), text: talk?.text ?? text, why: 'words', said: text, ...(talk ? { model: talk.model, effort: talk.effort, by: talk.by, kind: talk.kind } : {}) }, { env, fetchImpl }),
    /** The news of a matter and its question: a message of the planner's own chat; the bot gets the way in, once. Nobody to say it to — not said. */
    async tell({ file, q, text }) {
      const { chat } = await whose(file), full = q ? [...text.split('\n').slice(0, -q.text.split('\n').length), textOf(q, lang)].join('\n') : text
      if (!chat) return { ok: false }
      const id = q ? `ask-${q.id}` : `news-${createHash('sha256').update(`${file.id}\n${text}\n${Math.floor(clock().getTime() / 60_000)}`).digest('hex').slice(0, 24)}`
      // what they said in the bot stands there already when they come in
      for (const f of await sql("SELECT id, data, at FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said') AND at > ? ORDER BY at, rowid", [file.id, Math.floor(clock().getTime() / 1000) - 3600])) { const x = JSON.parse(f.data); if (!x.desk && x.live) await deskSay(sql, { zone, id: `words-${createHash('sha256').update(f.id).digest('hex').slice(0, 24)}`, text: x.words ?? x.text, mine: chat, now: new Date(f.at * 1000), matter: file.id }) }
      const kept = await deskSay(sql, { zone, day: await onOf(file.id), id, text: full, now: clock(), ...(q ? { ask: q.id } : {}), matter: file.id })
      if (kept && q) await replaceParts(sql, id, [{ type: 'text', text: full }]) // asked anew by another model: the same message, its words of now
      heard.push(full.replace(/\*\*/g, ''))
      if (q) { const way = await openDoor(env, { chat, lang, ...(await invitationOf(file.id)), now: clock() }, fetchImpl); if (!way.ok) console.error(`[engine] the way to the planner was not sent: ${way.detail}`) }
      return { ok: true }
    },
    /** An answered question: what they chose stands in the talk as their line; what they wrote stands there already. */
    async close(q) {
      if (q.state !== 'answered' || q.answer === AGAIN || q.about?.byWords || !q.answer) return // what they wrote stands there already
      const at = /^at:(.+)$/.exec(q.answer)?.[1], label = at ? eventLine({}, { start: at.slice(0, 10), time: at.slice(11) }, { lang, zone, now: clock() }) : q.buttons.find(([v]) => v === q.answer)?.[1] ?? q.answer
      const { chat } = await whose({ id: q.matter })
      await deskSay(sql, { zone, day: await onOf(q.matter), id: `took-${q.id}`, text: d.took(await nameOf(env, chat, fetchImpl), label), mine: chat ?? '', now: new Date((q.done_at ?? Math.floor(clock().getTime() / 1000)) * 1000), note: true, matter: q.matter })
    },
    /** Words in the planner's chat with nothing to plan in them, or a reminder: one line of the talk. */
    async plain(fact, text = null, on = null) { await deskSay(sql, { zone, day: on, id: `plain-${createHash('sha256').update(fact).digest('hex').slice(0, 24)}`, text: text ?? d.none, now: clock() }) },
    /** An hour was named and nobody has confirmed whose clock it goes by (core step 1036-4): the question where they speak — a line of the planner's chat, or a message of the bot. */
    async askClock(f) {
      const chat = f.data.tg ?? (await whose({ id: f.matter })).chat, desk = f.data.desk ? { id: createHash('sha256').update(f.id).digest('hex').slice(0, 24), on: f.data.desk.on ?? null } : null
      const r = await askClock({ sql, env, lang, chat, desk, named: true, now: clock() }, fetchImpl)
      if (r.text) heard.push(r.text)
      if (!r.ok) console.error(`[engine] nobody could be asked whose clock it is: ${r.detail}`)
    },
    /** A reminder said in the bot and thought over later than they waited for its line (the clock, the account's limit): it comes by itself, never in silence. */
    async receipt(f, text) {
      const chat = f.data.tg ?? (await whose({ id: f.matter })).chat, r = await sendKeys(env, { chat, text, keys: null }, fetchImpl)
      if (!r.ok) { console.error(`[engine] a reminder is set and its line was not sent: ${r.detail}`); return }
      await keepReply(sql, { files: [], chat, messageId: r.messageId, text, at: clock().getTime() })
      heard.push(text)
    },
    /** The talk is over: the matter's one card, with what the day says of its hour. */
    async card(file, { told = [] } = {}) {
      const { chat, person } = await whose(file), now = clock()
      cover(file)
      if (!chat) return { ok: false }
      const events = (await sql('SELECT * FROM tg_events WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(eventRow), actions = (await sql('SELECT * FROM tg_actions WHERE matter = ? ORDER BY created_at, rowid', [file.id])).map(actionRow), { lines, next } = planLines(events, readSchedule(dir), file, { lang, zone, now, actions }), at = { env, lang, person, now: Math.floor(now.getTime() / 1000) }
      const said = next ? await inTime(entrySaid(sql, dir, next.id, at, { day })) : null
      if (next && said && !said.alarm && !said.away) await inTime(offerFor(sql, dir, { ...at, at: firstAt(next), file: file.id, state: 'new' }, { day }))
      const more = await takeSaid(sql, { files: [file.id], lang }).catch(() => ({ lines: [], asks: [] }))
      const all = [...told, ...lines, ...more.lines], text = all.join('\n') || file.title, gist = [...lines, ...more.lines].map((l) => { const t = l.replace(/^(?:🗓|🔔|⚙️|✋) /u, ''); return `${t[0].toUpperCase()}${t.slice(1)}`.replace(/\.$/, '') }).join('. ') || text
      if (await talkedHere(sql, file.id)) { // the talk was in the planner's chat: its end stands there too
        const people = (await sql("SELECT * FROM tg_questions WHERE matter = ? AND kind = 'guests' AND state = 'answered' ORDER BY rowid DESC LIMIT 1", [file.id])).map(questionRow)[0]?.about?.called ?? [], site = `/${href}/tg`
        const day = next ? new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(firstAt(next) * 1000)) : null, words = [`**${file.title}**`, ...told, ...lines, ...(people.length ? [`👥 ${people.join(', ')}`] : []), ...more.lines].join('\n')
        // 🔒 a line of the talk, never the card's second copy: on which day the card stands is counted (`day-of.mjs`, 4293)
        await deskSay(sql, { zone, day: await onOf(file.id), id: `card-${createHash('sha256').update(`${file.id}\n${words}`).digest('hex').slice(0, 24)}`, text: words, now: clock(), matter: file.id, rows: [[{ label: d.chat, href: fileHref(file, href) }], [{ label: d.day, href: `${site}/plan${day ? `?day=${day}` : ''}` }, { label: d.change, href: `${site}/plan?change=${file.id}` }]], card: true })
        heard.push(`«${file.title}»: ${text}`)
        return { ok: true }
      }
      let r = await sendMatterCard(sql, { env, root, lang: href, fetchImpl }, { id: file.id, chat, text, gist, run: await howOf(file.id) })
      if (!r.ok) r = await sendWithButtons(env, { chat, text: `${file.title}\n${text}`, buttons: [{ label: w.open(clip(file.title, 50)), href: fileHref(file, href) }], voice: w.voice }, fetchImpl)
      if (!r.ok) return r
      heard.push(`«${file.title}»: ${text}`)
      for (const a of more.asks) if ((await sendDayAsk(sql, env, { chat, files: [file.id], ask: a }, fetchImpl)).ok) heard.push(a.text)
      return r
    },
    /** A reminder is a line of the day with no card. */
    reminded: ({ title, at, repeat, hours }) => { const s = { start: at.slice(0, 10), time: at.slice(11) }; if (hours) return `${lang === 'ru' ? '🔔 Напомню' : '🔔 I will remind you'} ${hours}: «${title}»`; return lang === 'ru' ? `🔔 Напомню ${repeat && repeat !== 'once' ? `${{ daily: 'каждый день', weekdays: 'по будням', weekly: 'каждую неделю', monthly: 'каждый месяц', yearly: 'каждый год' }[repeat]}, начиная ${dayWords(s.start, new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(clock()), lang)} в ${hourIn(firstAt(s), zone)}` : eventLine({}, s, { lang, zone, now: clock() }).replace(/ (\d\d:\d\d)$/, ' в $1')}: «${title}»` : `🔔 I will remind you ${repeat && repeat !== 'once' ? `${repeat}, from ` : ''}${eventLine({}, s, { lang, zone, now: clock() }).replace(/ (\d\d:\d\d)$/, ' at $1')}: «${title}»` },
    words,
  }
  return io
}
const recalling = new Set()
