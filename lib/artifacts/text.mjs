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
