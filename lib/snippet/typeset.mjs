// THE WORDS OF A CARD, TYPESET (node step 971; Roma, Telegram 1323, on the card of a link: «Снипет тоже шикарный: 60% текст , 40%
// иллюстрация? Божественно»). A card is read at a glance, so its lines must not break where a reader stumbles: a number never parts from
// the word after it («4 м²», «8 шагов»), and a one- or two-letter word — a preposition, a conjunction — never hangs at the end of a line
// («что проверить в / договоре»). Each is bound to the next word by a no-break space; the words themselves never change.

/** @param {unknown} text @returns {string} */
export const keepTogether = (text) => String(text ?? '').replace(/(?<=^|[\s(«„"'–—-])(\p{L}{1,2}|\d+(?:[.,]\d+)?)[ \t]+(?=\S)/gu, '$1 ')
  // «17:00–18:00» is one thing: a line never ends on its dash
  .replace(/(\d{1,2}:\d{2})–(?=\d{1,2}:\d{2})/gu, '$1\u2060–\u2060')
