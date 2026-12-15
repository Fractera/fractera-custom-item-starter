// THE WORDS OF AN ARTIFACT — pure functions over its body (node step 968-G1a-1), with no Node import: the same code runs on the server
// (the description of an older artifact, its machine copy) and in the person's browser («Скопировать»).

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

/** The description a stranger reads under the title — in a messenger's card, in a search answer — at most this long. */
export const DESCRIPTION_MAX = 160

/** The Markdown of a body as a person's plain text: no heading signs, stars, ticks or fences; a task «☐»/«☑», a link its words and its
 *  address, a picture its caption. What «Скопировать» puts on the clipboard and the first sentence is read from. */
export function plainText(body) {
  const out = []
  let code = false
  for (const raw of String(body ?? '').replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(raw)) { code = !code; continue }
    if (code) { out.push(raw); continue }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(raw)) { out.push(''); continue }
    out.push(raw
      .replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^\s*>\s?/, '')
      .replace(/^(\s*)[-*+]\s+\[ \]\s+/, '$1☐ ').replace(/^(\s*)[-*+]\s+\[[xX]\]\s+/, '$1☑ ').replace(/^(\s*)[*+]\s+/, '$1- ')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_m, words, to) => (/^(https?:|mailto:|tel:)/i.test(to) && to !== words ? `${words} (${to})` : words))
      .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, '$2').replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)(?<=\S)\*(?![\w*])/g, '$1$2').replace(/`([^`]+)`/g, '$1'))
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

const words = (v) => String(v ?? '').toLowerCase().replace(/ё/g, 'е').match(/[\p{L}\p{N}]+/gu) ?? []

/** A body without its own first heading when that heading says the title again — every page draws the title above the body (✗ live
 *  2026-12-15, v0.3.298: an agent begins a document with «# <title>» and the person read it twice). A heading of other words stays, and
 *  so does the kept body: `artifact-show` gives it whole. */
export function withoutTitle(body, title) {
  const text = String(body ?? '')
  const m = /^\s*#[ \t]+([^\n]*)(?:\n|$)/.exec(text)
  const head = m ? words(m[1]) : []
  const said = new Set(words(title))
  return head.length && head.filter((w) => said.has(w)).length / head.length >= 0.6 ? text.slice(m[0].length).replace(/^\s*\n/, '') : text
}

/** An artifact's body as a page shows it: the kit's Markdown without the title said twice; another kind — as it is kept. */
export const shownBody = (a) => (a.tool === 'artifact-markdown' ? withoutTitle(a.body, a.title) : a.body)

// the writing of a language; every language not named here is written in Latin letters
const SCRIPTS = { Cyrillic: 'ru uk be bg sr mk kk ky mn tg', Arabic: 'ar fa ur ps', Devanagari: 'hi mr ne', Han: 'zh ja', Greek: 'el', Hebrew: 'he', Hangul: 'ko', Thai: 'th', Georgian: 'ka', Armenian: 'hy', Bengali: 'bn' }
const scriptOf = (lang) => Object.keys(SCRIPTS).find((s) => SCRIPTS[s].split(' ').includes(lang)) ?? 'Latin'

/** The language of an artifact's words — its page's address, its `lang` and what search engines are told hang on it: the one the agent
 *  named; else the one it had, or its person's, when the words are written in that language's letters; else English or the first the
 *  site speaks that fits (a Russian person's page «for a friend who reads no Russian» is not a Russian one). Letters, not a model. */
export function wordsLang(text, { asked = null, kept = null, person = null, speaks = [] }) {
  if (asked) return asked
  const sample = plainText(text).slice(0, 4000)
  const count = (s) => sample.match(new RegExp(`\\p{Script=${s}}`, 'gu'))?.length ?? 0
  const script = [...Object.keys(SCRIPTS), 'Latin'].map((s) => [s, count(s)]).sort((a, b) => b[1] - a[1])[0]
  const likely = [kept, person, ...(speaks.includes('en') ? ['en'] : []), ...speaks].filter(Boolean)
  return (script[1] ? likely.find((l) => scriptOf(l) === script[0]) : null) ?? likely[0] ?? null
}

/** The description of an artifact born before it had one: the first sentence of its text, never a heading or a list of shopping. */
export function firstWords(body, max = DESCRIPTION_MAX) {
  const lines = String(body ?? '').split('\n')
  const prose = lines.find((l) => l.trim() && !/^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\||!\[|```|~~~|[-*_]{3,}\s*$|[{[<])/.test(l))
  const text = clean(plainText(prose ?? ''), 1000)
  if (text.length <= max) return text
  const sentence = /^.{20,}?[.!?…](?=\s)/.exec(text.slice(0, max + 1))?.[0]
  return sentence ?? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

/** 975: how many questions close an article, and how long one and its answer may be — a question is a line, an answer a few sentences. */
export const QUESTIONS_MIN = 2
export const QUESTIONS_MAX = 8
export const QUESTION_MAX = 160
export const ANSWER_MAX = 700

/** The questions of an article as the agent writes them in a file: every question is a Markdown heading, its answer the text under it —
 *  `{ items: [{ q, a }] }`, or `{ error }` in words. An answer is one paragraph: its lines joined, the marks of a list dropped, **bold**
 *  and [links](…) kept (the page draws them). Text above the first question is refused, never thrown away in silence. Pure. */
export function questionsOf(text) {
  const items = []
  let code = false
  for (const raw of String(text ?? '').replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(raw)) { code = !code; continue }
    const head = code ? null : /^ {0,3}#{1,6}[ \t]+(\S.*?)(?:[ \t]+#+)?[ \t]*$/.exec(raw)
    if (head) { items.push({ q: clean(plainText(head[1]), 1000), a: '' }); continue }
    const line = raw.replace(/^\s*>\s?/, '').replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim()
    if (!line) continue
    if (!items.length) return { error: `«${clean(line, 60)}» stands above the first question — every question is a heading (## …), its answer the text under it` }
    const last = items.at(-1)
    last.a = `${last.a} ${line}`.trim()
  }
  if (items.length < QUESTIONS_MIN || items.length > QUESTIONS_MAX) return { error: `${items.length} question(s) — an article closes with ${QUESTIONS_MIN} to ${QUESTIONS_MAX}; each is a heading (## …) with its answer under it` }
  const seen = new Set()
  for (const { q, a } of items) {
    if (!a) return { error: `«${clean(q, 60)}» has no answer` }
    if ([...q].length > QUESTION_MAX) return { error: `the question «${clean(q, 60)}…» is ${[...q].length} characters — at most ${QUESTION_MAX}` }
    if ([...a].length > ANSWER_MAX) return { error: `the answer to «${clean(q, 60)}» is ${[...a].length} characters — at most ${ANSWER_MAX}; a long one is a section of the text` }
    if (seen.has(q.toLowerCase())) return { error: `«${clean(q, 60)}» is asked twice` }
    seen.add(q.toLowerCase())
  }
  return { items }
}

/** The search words of an article: at most ten short phrases, each once, joined by a comma. */
export function keywordsOf(text) {
  const kept = new Map()
  for (const raw of String(text ?? '').split(/[,;\n]/)) {
    const w = clean(raw, 60)
    if (w && !kept.has(w.toLowerCase())) kept.set(w.toLowerCase(), w)
  }
  return [...kept.values()].slice(0, 10).join(', ')
}

/** The words of an article's text and how many minutes they take to read (200 a minute, at least one). */
export const wordCount = (body) => words(plainText(body)).length
export const readingMinutes = (body) => Math.max(1, Math.round(wordCount(body) / 200))
