// The work of the door POST /api/mail-word (core step 1015, part 2; the agreed screens 20, 21): the element that gives `mailbox` says that there is something to tell the person — the digest of the morning, an urgent letter,
// an urgent letter that was dealt with. It gives facts, the words are this element's (`lib/mail/word.mjs`); it is said once (`lib/mail/say.mjs`).
//   { kind: 'digest', day, letters, rest, closed: [{ name, count }], waiting: [card], waitingAll, due: [card], urgent: [id] }
//   { kind: 'urgent', letters: [card + { proven, links }] } · { kind: 'settled', letters: [card + { did, doneAt }] }
//   the digest's own `offers: { unread, phrase }` — the mailings in one phrase; the word of the group `offers` has `phrase` too, once a day (Roma, 4918, 4922)
//   { kind: 'group', rule: { id, name, color }, unread, last: card, at } · with unread 0 { readAt } — the letters of one rule of the person, one message for them all (Roma, 4903)
//   → 200 { ok, said: true } | { ok, said: false, why: 'already' | 'nobody' } — the end of it · 503 { error: 'silent' } — Telegram did not take it: once more at the next look
// 🔒 Heard only from the mail itself: these words reach the person as this element's own, so whoever else calls — a neighbour with a good pair key — is refused. Pure: no request, no key — route.ts gives `mail` and `say`.
const refuse = (status, error, reason) => ({ status, body: { ok: false, error, reason } })
const ID = /^[A-Za-z0-9_-]{1,64}$/, DAY = /^\d{4}-\d{2}-\d{2}$/
const COLORS = new Set(['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey'])
const list = (v, most) => (Array.isArray(v) ? v.slice(0, most) : [])
const words = (v, n) => (typeof v === 'string' && v.trim() ? v.replace(/\s+/g, ' ').trim().slice(0, n) : null)
const count = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0)

/** A correspondence as this element needs it; whatever else came is dropped here. null — it names no letter. */
function cardOf(c) {
  if (!ID.test(String(c?.id ?? '')) || !count(c.at)) return null
  return {
    id: String(c.id), who: words(c.who, 80), address: words(c.address, 200), line: words(c.line, 160), state: words(c.state, 20), term: DAY.test(String(c.term ?? '')) ? c.term : null, amount: words(c.amount, 40), at: c.at,
    ...(typeof c.proven === 'boolean' ? { proven: c.proven } : {}), ...(c.links === true ? { links: true } : {}), ...(words(c.did, 20) ? { did: words(c.did, 20) } : {}), ...(count(c.doneAt) ? { doneAt: c.doneAt } : {}),
  }
}
const cards = (v, most) => list(v, most).map(cardOf).filter(Boolean)

/** The body as it may be said, or null. Pure. @param {any} b */
export function wordOfMail(b) {
  if (b?.kind === 'urgent' || b?.kind === 'settled') { const letters = cards(b.letters, 20); return letters.length ? { kind: b.kind, letters } : null }
  if (b?.kind === 'group') {
    const rule = { id: String(b.rule?.id ?? ''), name: words(b.rule?.name, 40), color: COLORS.has(b.rule?.color) ? b.rule.color : 'grey' }, unread = count(b.unread)
    return ID.test(rule.id) && rule.name && (unread ? count(b.at) : true) ? { kind: 'group', rule, unread, last: cardOf(b.last), at: count(b.at), readAt: count(b.readAt), ...(words(b.phrase, 90) ? { phrase: words(b.phrase, 90) } : {}) } : null
  }
  if (b?.kind !== 'digest' || !DAY.test(String(b.day ?? ''))) return null
  const waiting = cards(b.waiting, 5), due = cards(b.due, 3)
  return { kind: 'digest', day: b.day, waiting, due, waitingAll: Math.max(count(b.waitingAll), waiting.length), rest: count(b.rest), urgent: list(b.urgent, 8).filter((x) => ID.test(String(x))).map(String),
    closed: list(b.closed, 3).map((c) => ({ name: words(c?.name, 60), count: count(c?.count) || 1 })).filter((c) => c.name),
    ...(count(b.offers?.unread) ? { offers: { unread: count(b.offers.unread), phrase: words(b.offers.phrase, 90) } } : {}) }
}

/** @param {any} input @param {{ kind: string, id?: string } | null | undefined} caller
 *  @param {{ mail?: () => Promise<string | null>, say?: (word: any) => Promise<any> }} [io] `mail` — the id of the element that gives the mailbox */
export async function handle(input, caller, { mail = async () => null, say = async () => ({ said: false, why: 'nobody' }) } = {}) {
  if (!caller) return refuse(401, 'bad_key', 'no key of this node')
  if (caller.kind !== 'node' && (!caller.id || caller.id !== await mail())) return refuse(403, 'not_the_mail', 'only the element that gives `mailbox` says what came to it')
  const word = wordOfMail(input)
  if (!word) return refuse(422, 'bad_input', '{ kind: "digest", day, … } | { kind: "urgent" | "settled", letters: [card] } | { kind: "group", rule, unread, at }')
  const r = await say(word)
  return 'silent' in r ? refuse(503, 'silent', 'Telegram did not take it: call again at the next look') : { status: 200, body: { ok: true, ...r } }
}
