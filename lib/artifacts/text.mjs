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

/** The description of an artifact born before it had one: the first sentence of its text, never a heading or a list of shopping. */
export function firstWords(body, max = DESCRIPTION_MAX) {
  const lines = String(body ?? '').split('\n')
  const prose = lines.find((l) => l.trim() && !/^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|\||!\[|```|~~~|[-*_]{3,}\s*$|[{[<])/.test(l))
  const text = clean(plainText(prose ?? ''), 1000)
  if (text.length <= max) return text
  const sentence = /^.{20,}?[.!?…](?=\s)/.exec(text.slice(0, max + 1))?.[0]
  return sentence ?? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}
