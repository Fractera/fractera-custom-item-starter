// THE REPLY AFTER THE PERSON'S «ДА» (core step 1015, part 3; the agreed screens 11, 13, 14; Roma, 2026-12-26, Telegram 4776). The person says what to answer, «Почта» makes the draft out of the correspondence, this element shows the
// exact text and the exact address and keeps it in its own message of the day's talk (`metadata.draft`, drawn by `draft-face.mjs`); after their «да» the same text goes to «Почта» as a job (`POST /api/jobs`, `mail-reply`).
// 🔒 THE YES IS FOR THESE WORDS TO THIS ADDRESS: the press brings the hash of the correspondence, the address, the subject and the text; one word changed is another draft and another question.
// 🔒 ONE «ДА» IS ONE LETTER: a job's key is the message and its round, so a lost answer is asked about again and never sent again. A new round begins only where nothing went — the job said `failed` — or where the person looked into
// «Отправленные» and says it did not go. Whatever «may have gone» is never sent again by itself.
// States: waits → going → sent · maybe; waits ↔ change; asks — the mail needs one more word; pick → picked — whom to answer; gone — cancelled; changed — a newer text took its place.
import { createHash } from 'node:crypto'
import { draftsIn, loadChat, markDraft, messagesById, saveMessage } from '../chat/store.mjs'
import { besideLetter } from './beside.mjs'
import { draftWords, LIVE } from './draft-face.mjs'
import { sayCard } from './word.mjs'

export const hashOf = (d) => createHash('sha256').update([d.thread, d.to, d.subject, d.text].join('\u0000')).digest('hex').slice(0, 20)
export const keyOf = (id, d) => `${id}-${d.round ?? 0}`
/** So long the first answer to «send» may be on its way; after it the job itself is asked. */
const ASK_AFTER = 5000
const text = (s, n) => String(s ?? '').trim().slice(0, n)
const line = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const nameOf = (c) => line(String(c?.who ?? '').split(/[,(]/)[0] || c?.who || c?.address, 60)

/** What the mail refused, in its own words (the door of the jobs calls them `reason`); a silence — in ours. */
const SILENT = { ru: 'Почта сейчас не отвечает. Попробуйте через минуту.', en: 'The mail does not answer now. Try again in a minute.' }
const whyOf = (r, lang) => { const why = line(r?.why ?? r?.reason, 300); return why ? `${why[0].toUpperCase()}${why.slice(1)}${/[.!?…]$/.test(why) ? '' : '.'}` : SILENT[lang === 'ru' ? 'ru' : 'en'] }

/**
 * @typedef {{ sql: any, call: (method: string, path: string, body?: object) => Promise<any>, chat: string, lang: string, base: string, zone: string, via?: string, how?: object, now?: () => number, beside?: typeof besideLetter }} Io
 *   `call` — a door of the element that gives `mailbox`; its answer, a refusal as it is, `{ ok: false, error: 'silent' }` when nobody answered
 * @typedef {{ ids: string[], words: string, why?: string, names?: string[] }} Order one reply they asked for: one id — it is clear to whom; several — they choose
 */
/** @param {Io} io */
async function keep(io, words, draft = null, rows = []) {
  const { sql, chat, via = 'miniapp', now = Date.now } = io
  const { id } = await saveMessage(sql, chat, { role: 'assistant', parts: [{ type: 'text', text: words }, ...(rows.length ? [{ type: 'data-buttons', data: { rows } }] : [])], metadata: { via, author: 'agent', sender: 'hq', at: now(), ...(draft ? { draft } : {}) } })
  return { id, words, draft }
}
/** The cards of these correspondences by their ids. @param {Io} io */
async function cardsOf(io, ids) {
  const r = ids.length ? await io.call('GET', `/api/mail-threads?${new URLSearchParams({ lang: io.lang, ids: ids.join(',') })}`) : null
  return new Map((r?.list ?? []).map((c) => [c.id, c]))
}

/** The next of the replies they asked for; those after it wait inside it: one question at a time. @param {Io} io @param {Order[]} queue @returns {Promise<{ id: string, words: string, draft: any } | null>} */
export async function nextReply(io, queue) {
  const [q, ...then] = queue
  if (!q) return null
  if (q.ids.length === 1) return makeDraft(io, { thread: q.ids[0], words: q.words, then })
  const w = draftWords(io.lang), cards = await cardsOf(io, q.ids), of = q.ids.filter((id) => cards.has(id)).map((id) => ({ id, who: nameOf(cards.get(id)), line: line(cards.get(id).line, 80) || null }))
  if (!of.length) { const said = await keep(io, whyOf(null, io.lang)); return (await nextReply(io, then)) ?? said }
  if (of.length === 1) return makeDraft(io, { thread: of[0].id, words: q.words, then })
  return keep(io, `${w.whom} ${of.map((c) => c.who).join(', ')}`, { state: 'pick', of, words: q.words, why: line(q.why, 200) || null, then })
}

/** One thought of the mail → a card that waits, a question back, or why it cannot be. `was` — the text that stood before. @param {Io} io @param {{ thread: string, words: string, was?: string, then?: Order[] }} q */
export async function makeDraft(io, { thread, words, was = '', then = [] }) {
  const { sql, call, chat, lang, zone, base, how = {}, now = Date.now, beside = besideLetter } = io, w = draftWords(lang)
  // «добавь, что приду с Ильёй» is said about the text that stands above
  const had = (await draftsIn(sql, ['waits', 'change', 'asks'], { chat })).filter((m) => m.metadata.draft.thread === thread), stood = was || had[0]?.metadata.draft.text || ''
  // what the element holds beside the letter only adds two rows: without it the reply is whole
  const near = await beside(sql, { lang, zone, now: now() }).catch(() => [])
  const [r, box] = await Promise.all([call('POST', '/api/mail-draft', { id: thread, words, was: stood, lang, zone, lines: near.map((n) => n.line), ...how }), call('GET', `/api/mailbox?lang=${encodeURIComponent(lang)}`)])
  const who = nameOf(r?.card) || line(r?.draft?.to?.name, 60)
  if (r?.ok && r.ask) return keep(io, line(r.ask, 600), { state: 'asks', thread, who, words, was: stood, then })
  const d = r?.ok ? r.draft : null
  if (!d?.text || !d.to?.address) {
    const said = await keep(io, whyOf(r, lang), null, [[{ label: LETTER[lang === 'ru' ? 'ru' : 'en'], href: `${base}/letters/${thread}` }]])
    return (await nextReply(io, then)) ?? said
  }
  // a newer text for the same correspondence takes the place of the one that waited
  for (const m of had) await markDraft(sql, m.id, { ...m.metadata.draft, state: 'changed', then: [], at: now() }, { from: m.metadata.draft.state })
  const seen = new Set(), rows = (d.lines ?? []).map((n) => near[n - 1]).filter((n) => n && !seen.has(n.kind) && seen.add(n.kind)).map(({ kind, title, href }) => ({ kind, title, href }))
  const draft = { state: 'waits', thread, who, to: String(d.to.address), subject: line(d.subject, 300), text: text(d.text, 8000), meaning: text(d.meaning, 8000) || null, rows, box: line(box?.box?.address, 120) || null, words, round: 0, then }
  return keep(io, `${w.ask} ${who || draft.to}\n${draft.text}`, { ...draft, hash: hashOf(draft) })
}
const LETTER = { ru: 'Открыть письмо', en: 'Open the letter' }

/** What the job says → the state of the draft; null — it still goes on. Pure. */
export function afterJob(r, d, { lang, now }) {
  const again = (note, more = {}) => ({ ...d, state: 'waits', round: (d.round ?? 0) + 1, note, ...more })
  if (r?.state === 'done') { const at = Number(r.result?.sentAt); return at > 0 ? { ...d, state: 'sent', at: at * 1000, note: null } : { ...d, state: 'maybe', note: line(r.result?.why ?? r.why, 300) || null } }
  if (r?.state === 'failed') return again(whyOf(r, lang), { needs: r.needs === 'box' ? 'box' : null })
  // cancelled in the very moment of the sending it may still go: nobody here cancels a job, so whoever did leaves it to their eyes
  if (r?.state === 'cancelled') return { ...d, state: 'maybe', note: null }
  // the door never took it: the same key may be brought once more, nothing went
  if (r?.error === 'no_job') return { ...d, state: 'waits', note: SILENT[lang === 'ru' ? 'ru' : 'en'] }
  // it understood and refused; a silence is no answer at all: the letter may be on its way
  if (r?.ok === false && !['silent', 'busy', 'bad_key'].includes(String(r.error)) && !r.state) return again(whyOf(r, lang), { needs: r.error === 'no_password' ? 'box' : null })
  if (r?.state === 'maybe') return { ...d, state: 'maybe', note: line(r.why, 300) || null }
  return null
}
/** The state is written; a reply that is over lets the next one come. @param {Io} io */
async function settle(io, id, d, r) {
  const next = afterJob(r, d, { lang: io.lang, now: io.now?.() ?? Date.now() })
  if (!next || !await markDraft(io.sql, id, next.state === 'sent' ? { ...next, then: [] } : next, { from: 'going' })) return next?.state ?? 'going'
  if (next.state === 'sent') await nextReply(io, d.then ?? [])
  return next.state
}
const draftOf = async (io, id) => { const m = (await messagesById(io.sql, [id]))[0]; return m?.chatId === io.chat ? m.metadata.draft ?? null : null }

/** Their «да». `hash` — of the text they saw. @param {Io} io @returns {Promise<{ ok: boolean, state?: string, error?: string }>} */
export async function sendDraft(io, id, hash) {
  const { sql, call, lang, now = Date.now } = io, d = await draftOf(io, id)
  if (!d || !['waits', 'change'].includes(d.state)) return { ok: false, error: 'over' }
  if (hash !== d.hash || hashOf(d) !== d.hash) return { ok: false, error: 'other_text' }
  const going = { ...d, state: 'going', since: now(), note: null, needs: null }
  if (!await markDraft(sql, id, going, { from: d.state })) return { ok: false, error: 'over' }
  const r = await call('POST', '/api/jobs', { tool: 'mail-reply', key: keyOf(id, d), lang, answers: false, input: { thread: d.thread, to: [{ address: d.to }], subject: d.subject, text: d.text } })
  return { ok: true, state: await settle(io, id, going, r) }
}
/** Replies whose end nobody heard yet: asked about at the next reading of the talk. → how many still go on @param {Io} io */
export async function lookAfter(io) {
  const { sql, call, now = Date.now, lang } = io
  let left = 0
  for (const m of await draftsIn(sql, ['going'], { chat: io.chat })) {
    const d = m.metadata.draft
    if (now() - (d.since ?? 0) < ASK_AFTER) { left++; continue }
    if (await settle(io, m.id, d, await call('GET', `/api/jobs/${keyOf(m.id, d)}?lang=${encodeURIComponent(lang)}`)) === 'going') left++
  }
  return left
}

/** A key of a card. @param {Io} io @param {{ id: string, press: string, hash?: string }} b */
export async function pressDraft(io, { id, press, hash = '' }) {
  const { sql, now = Date.now } = io, d = await draftOf(io, id), over = { ok: false, error: 'over' }
  if (!d) return over
  const turn = async (state, more = {}) => (await markDraft(sql, id, { ...d, state, ...more }, { from: d.state }) ? { ok: true, state } : over)
  if (press === 'send') return sendDraft(io, id, hash)
  if (press === 'change' && d.state === 'waits') return turn('change', { note: null })
  if (press === 'no' && ['waits', 'change', 'asks', 'pick'].includes(d.state)) { const r = await turn('gone', { at: now(), then: [] }); if (r.ok) await nextReply(io, d.then ?? []); return r }
  if (press === 'went' && d.state === 'maybe') { const r = await turn('sent', { at: d.since ?? now(), note: null, then: [] }); if (r.ok) await nextReply(io, d.then ?? []); return r }
  // they looked and it is not there: only their word begins another round
  if (press === 'notwent' && d.state === 'maybe') return turn('waits', { round: (d.round ?? 0) + 1, note: null })
  if (press.startsWith('to:') && d.state === 'pick') {
    const of = d.of ?? [], want = press === 'to:all' ? of : of.filter((c) => c.id === press.slice(3))
    if (!want.length) return over
    const r = await turn('picked', { names: want.map((c) => c.who).join(', '), then: [] })
    if (r.ok) await nextReply(io, [...want.map((c) => ({ ids: [c.id], names: [c.who], words: d.words })), ...(d.then ?? [])])
    return r
  }
  return over
}

const PUNCT = '[\\s.,!)…👍✅🙏]*'
const YES = new RegExp(`^(?:да|ага|угу|ок|окей|давай|хорошо|верно|yes|yep|ok|okay|sure)?[,\\s]*(?:отправ(?:ь|ляй|ляйте|ьте)|шли|посылай|send)?(?:\\s+(?:его|ответ|так|it))?${PUNCT}$`, 'iu')
const NO = new RegExp(`^(?:нет|no)?[,\\s]*(?:не\\s+(?:надо|нужно|отправляй(?:те)?|посылай(?:те)?)|отмен(?:а|и|ить)|don'?t(?:\\s+send)?(?:\\s+it)?|cancel)?${PUNCT}$`, 'iu')
/** «да», «отправь» · «не надо» · anything else. Only the whole phrase: «да, но в пять» is no yes. Pure. */
export const wordOfYes = (said) => { const s = String(said ?? '').trim(); return !/\p{L}/u.test(s) ? null : NO.test(s) ? 'no' : YES.test(s) ? 'yes' : null }

/** Their words while a card of a reply is the last thing said. → true — they were about it. @param {Io} io @param {string} said @param {any[]} messages the talk before these words */
export async function hearDraft(io, said, messages) {
  const m = messages.at(-1), d = m?.role === 'assistant' ? m.metadata?.draft : null
  if (!d || !LIVE.includes(d.state)) return false
  const word = wordOfYes(said)
  // the card above turns thin where it stands: whoever said it in words hears the answer below them, unless the next question is that answer
  const heard = async (words) => { if (!d.then?.length) await keep(io, words) }
  if (word === 'no' && d.state !== 'maybe') { const r = await pressDraft(io, { id: m.id, press: 'no' }); if (r.ok) await heard(draftWords(io.lang).didNot); return r.ok }
  if (word === 'yes' && ['waits', 'change'].includes(d.state)) { const r = await sendDraft(io, m.id, d.hash); if (r.state === 'sent') await heard(draftWords(io.lang).didSend); return r.ok }
  if (d.state === 'change') { await makeDraft(io, { thread: d.thread, words: said, was: d.text, then: d.then ?? [] }); return true }
  if (d.state === 'asks') {
    if (!await markDraft(io.sql, m.id, { ...d, state: 'answered' }, { from: 'asks' })) return false
    await makeDraft(io, { thread: d.thread, words: [d.words, said].filter(Boolean).join('\n'), was: d.was ?? '', then: d.then ?? [] })
    return true
  }
  return false
}
/** «Ответить» of a letter's own page: the talk asks what to say. @param {Io} io */
export async function beginReply(io, thread) {
  const card = (await cardsOf(io, [thread])).get(thread)
  if (!card) return { ok: false, error: 'gone' }
  const { messages } = await loadChat(io.sql, io.chat, { limit: 1 }), last = messages.at(-1)?.metadata?.draft
  if (last?.state !== 'asks' || last.thread !== thread) await keep(io, draftWords(io.lang).what(line(sayCard(card, { now: io.now?.() ?? Date.now(), zone: io.zone, lang: io.lang }), 200)), { state: 'asks', thread, who: nameOf(card), words: '', was: '', then: [] })
  return { ok: true }
}
