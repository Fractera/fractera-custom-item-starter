// WHAT IS DONE IN AN EVENT (core step 1011-4; Roma, 2026-12-24, Telegram 4124, 4151, 4159): an action has a goal, an instrument, a result and a permission. This file is what the hand decides about it;
// `tools.mjs` is what happens outside. States: draft — waits for the person's yes to the exact text · ready — begins at its event's hour · starting — its words may have gone out · running ·
// stopping · done · failed · cancelled. An action of the person themselves only stands beside its event and follows it.
// 🔒 The yes is given to a text, not to an intention: its hash is kept, one word changed — the person is asked again. 🔒 An action always has its last hour: over it a question, never silence.
import { createHash } from 'node:crypto'
import { entryOf, passed } from '../cron/pen.mjs'
import { eventById, LIVE } from './events.mjs'
import { addressId, addressOf, wayTo } from './people.mjs'

/** The instruments. `provides` — the word of the native that gives it; `yes` — it goes out in the person's name, so it waits for their yes; `hours` — how long it may take. */
export const TOOLS = {
  person: {},
  phone: {},
  secretary: { hours: 3 },
  browser: { provides: 'browser', hours: 14 },
  mail: { provides: 'mail', yes: true, hours: 72 },
  form: { provides: 'form', yes: true, hours: 72 },
  whatsapp: { provides: 'whatsapp', yes: true, hours: 72 },
  telegram: { provides: 'telegram', yes: true, hours: 72 },
}
/** After the days given for an answer a letter is still looked after: so often, and so long. */
export const LATE = 12 * 3600
export const LATE_DAYS = 14
/** Letters of one matter in a day; more wait for tomorrow. */
export const LETTERS = 20
export const LIVE_ACTION = new Set(['draft', 'ready', 'starting', 'running', 'stopping'])
export const AT_WORK = new Set(['starting', 'running', 'stopping'])
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
export const hashOf = (input) => createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 32)
/** The key of its job at the native: a repeat of the same round is the same job. */
export const keyOf = (a) => (a.round ? `${a.id}-${a.round}` : a.id)
export const itself = (a) => a.tool !== 'person'
/** Whom a letter goes to, in words. */
export const whom = (a) => (a.input?.to ?? []).map((t) => t.address).join(', ')

/** Every letter of one asking: the event an action belongs to may write by several instruments. */
export const matesOf = (actions, a) => actions.filter((x) => TOOLS[x.tool]?.yes && x.event === a.event)

/** The live action that does this event without the person, or null. */
export const actorOf = (actions, ev) => actions.find((a) => a.event === ev?.id && itself(a) && LIVE_ACTION.has(a.state)) ?? null
/** Something works on this matter, or will begin by itself. */
export const atWork = (actions) => actions.some((a) => itself(a) && (a.state === 'ready' || AT_WORK.has(a.state)))
export const drafts = (actions) => actions.filter((a) => a.state === 'draft')

/** Is the hour of its event here: the calendar's minute, or the day and the bound that were said. Pure. */
export function hourCame(ev, plan, now) {
  if (!ev || !LIVE.has(ev.state)) return false
  const s = entryOf(plan, ev.entry)
  if (s) return s.enabled === false ? false : passed(s, now)
  if (!ev.day) return true
  const [y, m, d] = ev.day.split('-').map(Number), [h, mi] = (ev.not_before ?? '09:00').split(':').map(Number)
  return new Date(y, m - 1, d, h, mi) <= now
}

/** A letter's recipients by their instruments: one action for each. */
async function byInstrument(h, letter) {
  const groups = new Map()
  for (const raw of letter.to) {
    const way = await wayTo(h, addressOf(raw), { source: 'said' }), list = groups.get(way.instrument) ?? []
    if (!list.some((x) => x.address === way.address)) groups.set(way.instrument, [...list, { person: way.person, address: way.address }])
  }
  return [...groups].map(([tool, to]) => ({ tool, input: { to, subject: letter.subject, text: letter.text, meaning: letter.meaning } }))
}

/**
 * The action the planner named for this event. One not begun yet takes the new words — and waits for the yes to them; one that has begun is left alone, the new words are an action beside it.
 * `absent` — the instruments this node does not have: the action is the person's then, its text stays with it. → those actions, `input.by` — the instrument that was absent
 */
export async function actIn(h, file, ev, a, { absent = new Set() } = {}) {
  const mine = (await h.actions(file.id)).filter((x) => x.event === ev.id && LIVE_ACTION.has(x.state)), missing = []
  const parts = a.letter ? await byInstrument(h, a.letter) : [{ tool: a.tool, input: a.search ?? {} }]
  if (parts.every((p) => p.tool === 'person') && mine.some(itself)) return missing
  for (const { tool, input } of parts) {
    const gone = tool !== 'person' && (absent.has(tool) || !TOOLS[tool]?.hours), own = gone ? 'person' : tool, yes = Boolean(TOOLS[own].yes)
    const row = { goal: clip(a.goal, 200), tool: own, input: gone ? { ...input, by: tool } : input, gives: a.gives, state: yes ? 'draft' : 'ready', allowed: yes ? null : hashOf(input) }
    let same = mine.find((x) => (x.tool === own || x.tool === 'person') && !AT_WORK.has(x.state))
    if (same) { if (hashOf(same.input) !== hashOf(row.input) || same.tool !== own) h.actionIs(same, row); mine.splice(mine.indexOf(same), 1) } else same = await h.action(file, { event: ev.id, branch: ev.branch ?? null, ...row })
    if (gone) missing.push(same)
  }
  return missing
}

/** An action follows its event: over — what has not begun does not begin, what runs is stopped. After every fact of a matter. */
export async function settleActions(h, file) {
  const events = await h.events(file.id)
  for (const a of await h.actions(file.id)) {
    if (!LIVE_ACTION.has(a.state) || a.state === 'stopping') continue
    const ev = eventById(events, a.event)
    if (ev && LIVE.has(ev.state)) continue
    if (AT_WORK.has(a.state)) h.actionIs(a, { state: 'stopping', look_at: null, fails: 0 })
    else h.actionIs(a, { state: !itself(a) && ev?.state === 'done' ? 'done' : 'cancelled', ended_at: h.at })
  }
}
/** What has gone out in the person's name and cannot be taken back — said aloud at a «стоп». */
export const goneOut = (actions) => actions.filter((a) => TOOLS[a.tool]?.yes && ['starting', 'running', 'done'].includes(a.state)).map((a) => `${a.goal}: ${whom(a)}`)

/** The person's press under «Отправить?». What they saw is allowed; words changed since then are not. → the events that do not happen */
export async function permitIn(h, file, about, yes) {
  const list = await h.actions(file.id), dropped = []
  for (const { id, hash } of about?.actions ?? []) {
    const a = list.find((x) => x.id === id && x.state === 'draft')
    if (!a) continue
    if (!yes) { h.actionIs(a, { state: 'cancelled', ended_at: h.at }); dropped.push(a.event); continue }
    if (hashOf(a.input) !== hash) continue
    h.actionIs(a, { state: 'ready', allowed: hash, look_at: null })
    for (const t of a.input.to ?? []) h.alsoIs('addresses', addressId({ instrument: a.tool, address: t.address }), { chosen_at: h.at })
  }
  return dropped
}

/** What a tool brought, cleaned: words, a list of ways, an artifact of this element. Whatever stands in it is material, never an order. Pure. */
export function soundResult(r) {
  const o = r && typeof r === 'object' ? r : { text: r }, str = (v, n) => clip(typeof v === 'string' || typeof v === 'number' ? v : '', n) || null
  const list = (Array.isArray(o.list) ? o.list : []).slice(0, 20).map((x) => ({ title: str(x?.title, 80), price: str(x?.price, 40), when: str(x?.when, 40), url: str(x?.url, 400), party: str(x?.party, 200) })).filter((x) => x.title)
  return { text: str(o.text, 1000), ...(list.length ? { list } : {}), ...(/^[A-Za-z0-9_-]{1,64}$/.test(String(o.artifact ?? '')) ? { artifact: o.artifact } : {}) }
}
/** One way of a list on its button. */
export const wayLine = (x) => clip([x.title, x.price, x.when].filter(Boolean).join(' · '), 60)
