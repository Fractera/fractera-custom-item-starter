// WHOM TO CALL — ONLY BY THE PERSON'S OWN RECORDS (core step 1011-11; Roma, 2026-12-24, Telegram 4270). 🔒 A name is offered only when a kept record of theirs names this person together with such an
// occasion. A head reads the numbered records, code believes none of it: a name that does not stand in the record it was given for is dropped, and whoever a record speaks against is out.
// No record, a memory that sleeps, a head that is silent — not one name, only the question. Never the address book. An offered name invites nobody.
// ✗ 24 December, measured: the deep memory answers a question about people with its nearest neighbours by meaning, none of them about people — so what it gives is a candidate, like any other record.
import { dayOf as dayIn } from '../clock.mjs'
import { storeHeaders } from '../fractera/store-key.mjs'
import { neighbourFetch } from '../neighbour.mjs'

const RECORDS = 40, LONG = 280, OFFERED = 6
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }
const low = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е')
export const wordsIn = (s) => low(s).match(/[\p{L}\p{N}]+/gu) ?? []
/** One name in two of its forms: «Серёжа» — «Серёжей», «Anna» — «Anna's»; a short one only whole or with one letter more. */
export const sameName = (a, b) => { if (a === b) return true; const n = Math.min(a.length, b.length), keep = n <= 3 ? n - 1 : n - 2; return keep >= 2 && Math.abs(a.length - b.length) <= 3 && a.slice(0, keep) === b.slice(0, keep) }
/** Does the name stand in these words, every word of it. Pure. */
export const namedIn = (name, text) => { const mine = wordsIn(name), all = wordsIn(text); return mine.length > 0 && mine.every((m) => all.some((w) => sameName(m, w))) }
/** Somebody may be named here: a word with a capital that does not begin the phrase. The rest never leaves the element. */
const NAMES = /[^\s.!?«"(—–-]\s+["«(]?\p{Lu}\p{Ll}+/u

/** The person's own words that may name somebody, the newest first; `except` — the matter that is planned now. → [{ text, at }] unix seconds */
export async function ownRecords(sql, { except = null, now = new Date() } = {}) {
  const from = Math.floor(now.getTime() / 1000) - 2 * 366 * 86_400
  const rows = [...await sql("SELECT text, at, thread AS place FROM tg_thread_events WHERE at > ? AND kind IN ('said', 'decided', 'done') AND status = 'done' ORDER BY at DESC, rowid DESC LIMIT 600", [from]),
    ...await sql("SELECT text, at / 1000 AS at, chat_id AS place FROM chat_messages WHERE at > ? AND author LIKE 'person:%' AND chat_id NOT LIKE 'day-%' ORDER BY at DESC, rowid DESC LIMIT 600", [from * 1000]).catch(() => [])]
  const seen = new Set(), out = []
  for (const r of rows.sort((a, b) => b.at - a.at)) {
    const text = clip(r.text, LONG), key = low(text)
    if (r.place === except || seen.has(key) || !NAMES.test(text)) continue
    seen.add(key)
    out.push({ text, at: Math.floor(r.at) })
    if (out.length >= RECORDS) break
  }
  return out
}

/** What the node's deep memory keeps in THIS element's space about these words → [{ text, at }], and nothing at all when it sleeps. It takes 10 to 20 seconds: asked beside the talk. */
export async function askMemory(words, { env = process.env, lang = 'ru', ms = 45_000, call = neighbourFetch } = {}) {
  try {
    const r = await call('memory', '/v1/recall', { method: 'POST', headers: storeHeaders(env), body: JSON.stringify({ text: words, lang, want_chain: false }), signal: AbortSignal.timeout(ms) }, { env })
    const known = r.ok ? (await r.json().catch(() => null))?.known : null
    return (Array.isArray(known) ? known : []).flatMap((k) => { const at = Date.parse(String(k?.said_at ?? '')), text = clip(k?.value, LONG); return text && Number.isFinite(at) ? [{ text, at: Math.floor(at / 1000), memory: true }] : [] }).slice(0, 12)
  } catch { return [] }
}

const dayOf = (at) => dayIn(new Date(at * 1000))
/** What the pack `people` reads. */
export const peopleInput = (occasion, records) => [`The occasion: «${clip(occasion, 200)}»`, 'The records:', ...records.map((r, i) => `${i + 1}. [${dayOf(r.at)}] «${r.text}»`)].join('\n')
/** What it said, as far as the records say it → [{ name, text, at }]. Pure. */
export function soundPeople(d, records) {
  const list = (Array.isArray(d?.people) ? d.people : []).flatMap((p) => { const r = records[Number(p?.record) - 1], name = clip(p?.name, 40); return r && name && namedIn(name, r.text) ? [{ name, against: p.against === true, together: p.together === true, text: r.text, at: r.at }] : [] })
  const same = (a, b) => { const [x, y] = [wordsIn(a), wordsIn(b)]; return x.length === y.length && x.every((w, i) => sameName(w, y[i])) }, out = []
  for (const p of list) if (p.together && !p.against && !list.some((x) => x.against && same(x.name, p.name)) && !out.some((x) => same(x.name, p.name))) out.push({ name: p.name, text: p.text, at: p.at })
  return out.slice(0, OFFERED)
}

/** Whom to offer for this occasion → [{ name, text, at }]. @param {{ sql: any, think: (pack: string, input: string, how?: any) => Promise<any>, memory?: any[], now?: Date }} io */
export async function guestsFor({ sql, think, memory = [], now = new Date(), how }, { occasion, matter }) {
  const records = [...await ownRecords(sql, { except: matter, now }), ...memory].slice(0, RECORDS + 12)
  if (!records.length) return []
  const r = await think('people', peopleInput(occasion, records), how).catch(() => null)
  return r?.ok ? soundPeople(r.decision, records) : []
}
