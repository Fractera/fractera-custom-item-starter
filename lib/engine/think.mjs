// THE MODEL'S TWO PLACES IN THE ENGINE (core step 1011-3): what comes next in a matter (`planner`) and what a letter from outside says (`reader`). Both are one bare call through the core's
// door `/api/agents/decide` — the pack by its name, the core chooses the model, on this element's own account. A model answers in a form, and 🔒 code believes no field of it: an empty one
// comes back filled («not stated»), a price or a day may be thought up, a letter may give orders. What is not sound here never reaches the hand.
import { coreUrlOf } from '../neighbour.mjs'
import { kindOf, waitOf } from '../day/kinds.mjs'
import { DECIDE, MIND } from './events.mjs'
import { zoneNow } from '../clock.mjs'
import { REPEATS } from '../cron/pen.mjs'
import { nameOf } from '../zones.mjs'
import { itself, whom } from './actions.mjs'
import { addressId, addressOf } from './people.mjs'

/** These say «this element thinks by a run of its executor»: an older core, a server's wall, an account that is not there. */
const BY_RUN = new Set(['walled', 'no-account', 'no-agent-kit', 'no-door'])

/** One thought → { ok, decision } | { ok: false, reason, until?, byRun } @param {string} pack @param {string} input
 *  `model`, `effort` — the person's own choice in the planner's field; an older core does not know them and thinks by its own. @param {{ model?: string | null, effort?: string | null, env?: Record<string, string | undefined>, fetchImpl?: typeof fetch }} [io] */
export async function askCorePack(pack, input, { env = process.env, fetchImpl = fetch, model = null, effort = null } = {}) {
  const core = coreUrlOf(env), key = String(env.SETTINGS_SECRET ?? '').trim()
  const no = (reason, more = {}) => ({ ok: false, reason, byRun: BY_RUN.has(reason), ...more })
  if (!core || !key) return no('the core\'s address or the node key is missing')
  try {
    const r = await fetchImpl(`${core}/api/agents/decide`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-node-key': key }, body: JSON.stringify({ pack, input, ...(model ? { model, ...(effort ? { effort } : {}) } : {}) }), signal: AbortSignal.timeout(100_000) })
    const b = await r.json().catch(() => null)
    if (r.status === 404 && !b?.reason) return no('no-door')
    if (b?.ok && b.decision && typeof b.decision === 'object') return { ok: true, decision: b.decision }
    return no(String(b?.reason ?? `the core answered ${r.status}`), Number.isFinite(b?.until) ? { until: b.until } : {})
  } catch (e) { return no(`the core did not answer: ${String(e?.message ?? e).slice(0, 160)}`) }
}

const NOTHING = /^(?:[-—–?]+|n\/?a|none|null|unknown|not (?:stated|given|specified|said|known|named)|no (?:place|day|time)|не (?:указан\S*|назван\S*|сказан\S*|известн\S*|задан\S*)|нет|неизвестно)\.?$/i
const str = (v, n) => { const t = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; return t && !NOTHING.test(t) ? t.slice(0, n) : null }
const hour = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v ?? '')) ? v : null)
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v) ? v : null)
const ASKS = new Set(['where', 'when', 'whom', 'which', 'what'])

const GIVES = new Set(['artifact', 'branches', 'answer', 'none'])
/** A text to send, as it was written: its lines are its own. */
const body = (v, n) => { const t = typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').trim() : ''; return t && !NOTHING.test(t) ? t.slice(0, n) : null }
/** The action of an event, or null. 🔒 A recipient nobody gave is dropped (`known` — the addresses that may be written to); a letter with nobody left keeps `to` empty: the person is asked. */
function soundAction(a, known) {
  const goal = str(a?.goal, 200), gives = GIVES.has(a?.gives) ? a.gives : 'none'
  // the builder is reached by the secretary's own command, with the person's word and the plan's lock (983)
  const tool = { person: 'person', mail: 'mail', browser: 'browser', secretary: 'secretary', builder: 'secretary' }[a?.tool]
  if (!goal || !tool) return null
  if (tool === 'mail') {
    const text = body(a.letter?.text, 4000)
    if (!text) return null
    const to = (Array.isArray(a.letter.to) ? a.letter.to : []).map(addressOf).filter((x) => x && known.has(addressId(x))).map((x) => x.address)
    return { goal, tool, gives, letter: { to: [...new Set(to)].slice(0, 10), subject: str(a.letter.subject, 150) ?? goal, text, meaning: str(a.letter.meaning, 400) } }
  }
  const what = tool === 'browser' ? str(a.search?.what, 400) : null, many = a.search?.how_many
  return { goal, tool, gives, ...(what ? { search: { what, how_many: Number.isInteger(many) && many > 0 && many <= 50 ? many : null, must: (Array.isArray(a.search.must) ? a.search.must : []).map((m) => str(m, 120)).filter(Boolean).slice(0, 8) } } : {}) }
}

const line = (v) => String(v ?? '').split('\n')[0].toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
/** The same request written to several people one by one is ONE asking: their answers are ways to choose from, not matters of their own. A letter that greets somebody by name stays theirs. */
function oneAsking(events) {
  const asks = (e) => e.action?.letter?.to.length && e.action.gives !== 'none'
  for (let i = 0; i < events.length; i++) {
    const a = events[i]
    if (!asks(a)) continue
    for (let k = events.length - 1; k > i; k--) {
      const b = events[k], [x, y] = [a.action.letter, b.action?.letter]
      if (!asks(b) || line(x.subject) !== line(y.subject) || line(x.text) !== line(y.text) || a.day !== b.day || a.at !== b.at) continue
      x.to = [...new Set([...x.to, ...y.to])].slice(0, 10)
      a.action.gives = 'branches'
      events.splice(k, 1)
    }
  }
}

/** What the planner said, field by field → { events, ask, finish, chooses?, later?, title?, project?, picks?, people?, other? } or null — not the form at all. Pure. `known` — the addresses that may be written to, `tree` — the places of
 *  the tree a new matter may live in: 🔒 another one is dropped. @param {any} d @param {{ known?: Set<string>, tree?: string[] }} [opts] */
export function soundPlan(d, { known = new Set(), tree = [] } = {}) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.events) || typeof d.finish !== 'boolean') return null
  const events = []
  for (const e of d.events.slice(0, 4)) {
    const title = str(e?.title, 200)
    if (!title) return null
    const action = e.action ? soundAction(e.action, known) : null
    const minutes = Number.isInteger(e.minutes) && e.minutes > 0 && e.minutes <= 1440 ? e.minutes : null
    const what = MIND.has(e.what) ? e.what : kindOf(e.what), wait = waitOf(e.wait, minutes), repeat = REPEATS.includes(e.repeat) && e.repeat !== 'once' ? e.repeat : null, zone = nameOf(str(e.zone, 60))
    events.push({ title, what, day: date(e.day), at: hour(e.at), not_before: hour(e.not_before), not_after: hour(e.not_after), minutes, place: placeSaid(e.place), ...(minutes && wait ? { wait } : {}), ...(repeat ? { repeat } : {}), ...(zone ? { zone } : {}), ...(e.minutes === 0 ? { reminder: true } : {}), ...(action ? { action } : {}) })
  }
  oneAsking(events)
  const text = str(d.ask?.text, 300)
  const ask = text && ASKS.has(d.ask.about) ? { about: d.ask.about, text, options: (Array.isArray(d.ask.options) ? d.ask.options : []).map((o) => str(o, 60)).filter(Boolean).slice(0, 4) } : null
  const find = ask?.about === 'where' ? str(d.ask.find, 60) : null, chooses = str(d.chooses, 120), title = str(d.title, 200), project = tree.includes(d.project) ? d.project : null
  const picks = [...new Set((Array.isArray(d.picks) ? d.picks : []).filter((n) => Number.isInteger(n) && n > 0 && n <= 12))], people = (Array.isArray(d.people) ? d.people : []).map((n) => str(n, 60)).filter(Boolean).slice(0, 12)
  return { events, ask: find ? { ...ask, find } : ask, finish: d.finish && !events.length && !ask, ...(chooses ? { chooses } : {}), ...(d.later === true ? { later: true } : {}), ...(d.decided === true ? { decided: true } : {}), ...(str(d.home, 160) ? { home: str(d.home, 160) } : {}), ...(title ? { title } : {}), ...(project ? { project } : {}), ...(picks.length ? { picks } : {}), ...(people.length ? { people } : {}), ...(d.other === true ? { other: true } : {}) }
}
/** What a head writes when no place was named: it is no place, and the shops near are offered (✗ Roma, 24 December 2026, 4354: «в нескольких ближайших магазинах» became an errand at «any»). */
const NOWHERE = /^(?:any(?:where)?|none|n\/a|unknown|nearby|nearest(?: .*)?|(?:some |several |any )?(?:nearby |nearest |local )?(?:shop|store)s?(?: nearby)?|любой.*|любые.*|где угодно|рядом|поблизости|(?:нескольк\S+ |в )*ближайш\S+(?: .*)?|(?:нескольк\S+ |разны\S+ )?магазин\S*(?: рядом| поблизости)?|cualquiera|cerca|tiendas?(?: cercanas?)?)$/iu
export const placeSaid = (v) => { const p = str(v, 120); return p && !NOWHERE.test(p.trim()) ? p : null }
/** Is everybody who must be told written to, and no letter says yes and no at once. Pure. @param {any} plan @param {{ address: string, yes: boolean }[]} must address ids → those left out */
export function untold(plan, must) {
  const to = (plan?.events ?? []).map((e) => new Set((e.action?.letter?.to ?? []).map(addressOf).filter(Boolean).map(addressId)))
  return must.filter((m) => !to.some((set) => set.has(m.address) && !must.some((x) => x.yes !== m.yes && set.has(x.address))))
}

const DAY_WORDS = { 0: /(?:^|[^\p{L}])(?:hoy|today|сегодня|heute|oggi|hoje|aujourd)/iu, 1: /(?:^|[^\p{L}])(?:mañana|tomorrow|завтра|morgen|domani|amanhã|demain)/iu, 2: /(?:pasado mañana|day after tomorrow|послезавтра|übermorgen)/iu }
/** Does this day stand in the letter that came on `came` — by its number, its weekday or «tomorrow», in the languages people here write. */
function dayInLetter(day, text, came) {
  const at = new Date(`${day}T12:00:00Z`), ahead = Math.round((at - Date.parse(`${came}T12:00:00Z`)) / 86_400_000), low = text.toLowerCase()
  if (new RegExp(`(?<!\\d)0?${at.getUTCDate()}(?![\\d:])`).test(text) || DAY_WORDS[ahead]?.test(text)) return true
  return ['es', 'en', 'ru', 'de', 'fr', 'it', 'pt', 'uk'].some((l) => low.includes(new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }).format(at).toLowerCase().replace(/-feira$/, '').slice(0, 5)))
}
/**
 * What a letter says, only as far as the letter itself says it → { verdict, name, price, day, at, needs, words, suspicious } or null. 🔒 A suspicious letter is never an offer, whatever
 * the verdict; a price, a day or an hour that does not stand in the letter is dropped. Pure. @param {string} letter @param {string} came YYYY-MM-DD
 */
export function soundLetter(d, letter, came) {
  if (!d || typeof d !== 'object' || !['offer', 'refuse', 'asks', 'other'].includes(d.verdict) || !str(d.words, 300)) return null
  const text = String(letter ?? ''), suspicious = d.suspicious !== false, digits = String(d.price ?? '').match(/\d+/g)
  const price = digits?.every((n) => text.includes(n)) ? str(d.price, 40) : null, day = date(d.day) && dayInLetter(d.day, text, came) ? d.day : null
  const at = hour(d.at), h = at ? Number(at.slice(0, 2)) : 0
  const hourSaid = at && [h, h % 12 || 12].some((n) => new RegExp(`(?<!\\d)0?${n}(?!\\d)`).test(text))
  return { verdict: suspicious ? 'other' : d.verdict, name: str(d.name, 80), price: suspicious ? null : price, day: suspicious ? null : day, at: suspicious || !hourSaid ? null : at, needs: str(d.needs, 300), words: str(d.words, 300), suspicious }
}

const two = (n) => String(n).padStart(2, '0')
/** «2026-12-29 23:24, Tuesday»: a moment on their wall, as a head reads it. */
export const stamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}, ${d.toLocaleDateString('en', { weekday: 'long' })}`
/** What the planner reads: the matter as it stands on the calendar and the tables, then what has just happened. `entries` — id → the calendar's entry. */
export function plannerInput({ file, events, entries, question, records = [], actions = [], ways = '', inside = () => null, fact, now, about = '', tree = null }) {
  const deed = (e) => { const a = actions.find((x) => x.event === e.id && itself(x)); return a ? `; its action «${a.goal}» by ${a.tool}${whom(a) ? ` to ${whom(a)}` : ''}, ${a.state === 'draft' ? `waits for the person's yes: «${String(a.input.text ?? '').replace(/\s+/g, ' ').slice(0, 400)}»` : a.state}` : '' }
  // 1036-7: an hour of a place is told by its own clock, with the one on their wall beside it
  const hours = (s) => (s.of ? `${s.said?.start ?? s.start} ${s.said?.time ?? s.time} by the clock of ${s.said?.tz ?? s.tz}${s.said ? ` (${s.start} ${s.time} for them)` : ''}` : `${s.start} ${s.time}`)
  const line = (e) => { const s = entries.get(e.entry); return `«${e.title}» ${s ? hours(s) : `${e.day ?? 'no day'}${e.not_before ? `, not before ${e.not_before}` : ''}${e.not_after ? `, not after ${e.not_after}` : ''}, waits for an hour`}${e.minutes ? `, ${e.minutes} min` : ''}${e.place?.name ? `, ${e.place.name}` : ''}${e.state === 'now' ? ' — its hour is over or runs' : ''}${e.state === 'done' ? ' — done' : ''}${inside(e) ? `, in the branch «${inside(e)}»` : ''}${deed(e)}` }
  return [`Time now: ${stamp(now)}, by the clock of ${zoneNow()}.${about ? ` ${about}` : ''}`,
    ...(tree ? [`The matter is new, nothing of it is kept yet; they may mean: «${file.title}». The places it may live in: ${tree.join(' ')}`] : [`The matter now: «${file.title}», ${file.state}; events: ${events.length ? events.map(line).join('; ') : 'none'}${question ? `; the question «${String(question.text).replace(/\*\*/g, '')}» is open${question.options?.length ? `, on its buttons: ${question.options.map((o, i) => `${i + 1} «${o}»`).join(', ')}` : ''}` : ''}${ways ? `; branches: ${ways}` : ''}`]),
    ...(records.length ? [`Its last records: ${records.map((r) => `${r.kind}: «${String(r.text).replace(/\s+/g, ' ').slice(0, 200)}»`).join('; ')}`] : []),
    `The new fact: ${fact}`].join('\n')
}
