// THE MORNING QUESTION IN THE MATTER'S OWN CHAT (core step 993-11-4; Roma, 2026-12-20, Telegram 3499: every button of the Telegram feed
// works inside Projects too; 2026-12-22, 3598: one block of buttons in a talk). The secretary's one card (ask.mjs) asks about several
// matters in the bot's chat; here the same question stands in EACH matter's own chat as a message of the secretary with its two keys —
// «✅ Закрыть · ⏰ Отложить» — so it waits for the person wherever they open the matter. The keys lead to the matter itself
// (`?review=<notice>&do=close|later`): an address never acts, the screen catches the tap and presses the matter's one door (`tg/api/next`).
// The decision rewrites the question ONCE into the words of its outcome, with no keys (993-15) — the talk remembers what was decided.
// 🔒 A matter holds one such question: this morning's takes the place of yesterday's unanswered one. The chat store is the only door.
import { deleteMessage, messagesOfAsk, openAsksOf, replaceParts, saveMessage } from '../chat/store.mjs'

export const REVIEW_KEYS = ['close', 'later']
const OUTCOME_MAX = 200
const LAST_MAX = 160
const NOTICE = /^[A-Za-z0-9_-]{1,64}$/
const FILE = /^[a-z0-9]{12,40}$/
const HREF = /^\/(?!\/)[^\s?#]*$/
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

const WORDS = {
  ru: { ask: '⏰ Это дело ещё живо?', last: 'Последний шаг — {day}: «{text}».', close: '✅ Закрыть', later: '⏰ Отложить', locale: 'ru-RU' },
  en: { ask: '⏰ Is this matter still alive?', last: 'The last step — {day}: “{text}”.', close: '✅ Close', later: '⏰ Postpone', locale: 'en-GB' },
}
const wordsOf = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

/** The question's id in one matter's chat: the notice's and the matter's together (`metadata.ask` — letters and digits, 8–40); null — not theirs. */
export function reviewAsk(notice, file) {
  if (!NOTICE.test(String(notice ?? '')) || !FILE.test(String(file ?? ''))) return null
  const id = `${String(notice).toLowerCase().replace(/[^a-z0-9]/g, '').slice(-(40 - file.length) || undefined)}${file}`
  return id.length > file.length && id.length <= 40 ? id : null
}

/** The question's words and keys (pure). `last` — the matter's last step `{ text, at }` in unix seconds, none — the question alone.
 *  @param {{ notice: string, href: string, last?: { text: string, at: number } | null, lang?: string }} q */
export function questionParts({ notice, href, last = null, lang = 'en' }) {
  const w = wordsOf(lang)
  const said = clip(last?.text, LAST_MAX)
  const day = last?.at ? new Date(last.at * 1000).toLocaleDateString(w.locale, { day: 'numeric', month: 'long' }) : ''
  const text = said && day ? `${w.ask}\n${w.last.replace('{day}', () => day).replace('{text}', () => said)}` : w.ask
  const key = (label, act) => ({ label, href: `${href}?review=${encodeURIComponent(notice)}&do=${act}` })
  return [{ type: 'text', text }, { type: 'data-buttons', data: { rows: [[key(w.close, 'close'), key(w.later, 'later')]] } }]
}

/** Keep the question in the matter's chat; the matter's older one that nobody answered leaves it. A second keeping of the same question
 *  changes nothing. → { stored, replaced } · { error } — a chat that cannot keep it never stops the card in Telegram.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 *  @param {{ notice: string, file: string, href: string, last?: { text: string, at: number } | null, lang?: string, at?: number }} q */
export async function keepQuestion(sql, { notice, file, href, last = null, lang = 'en', at = Date.now() }) {
  const ask = reviewAsk(notice, file)
  if (!ask || !HREF.test(String(href ?? ''))) return { error: 'the notice, the matter or its address is not one' }
  try {
    const open = (await openAsksOf(sql, file)).filter((m) => m.metadata?.review)
    if (open.some((m) => m.metadata.ask === ask)) return { stored: false, replaced: 0 }
    const saved = await saveMessage(sql, file, { role: 'assistant', parts: questionParts({ notice, href, last, lang }),
      metadata: { via: 'clock', author: 'agent', sender: 'secretary', at, ask, review: String(notice) } })
    // the new one stands first, then the older ones go: a failure between the two leaves a question, never none
    for (const m of open) await deleteMessage(sql, m.id)
    return { stored: saved.stored, replaced: open.length }
  } catch (e) {
    return { error: String(e?.message ?? e).slice(0, 200) }
  }
}

/** The person decided: the question becomes the words of the outcome and loses its keys — ONCE, a second press changes nothing. Without
 *  words of the outcome nothing is rewritten. → how many messages changed.
 *  @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 *  @param {{ notice: string, file: string, text: unknown }} q */
export async function settleQuestion(sql, { notice, file, text }) {
  const ask = reviewAsk(notice, file)
  const words = typeof text === 'string' ? clip(text, OUTCOME_MAX) : ''
  if (!ask || !words) return 0
  let n = 0
  for (const m of await messagesOfAsk(sql, ask)) {
    if (!m.parts.some((p) => p.type === 'data-buttons')) continue
    if (await replaceParts(sql, m.id, [{ type: 'text', text: words }])) n += 1
  }
  return n
}
