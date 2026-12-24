// A STORY BY A FEW WORDS (core step 1010; Roma, 2026-12-22, Telegram 3851: «вообще это на Тенерифе эйфелева башню нету этой же тебе не Париж зато однажды ты
// рассказывал о том что твой ребёнок качался на аттракционе который очень напоминает эйфелеву башню и было это в Санта-Крузе»). Pure: which of the
// person's own messages a search for a place means, which sentence of it to show, and which places that message names. No model: a person who types
// a name into a field waits for the map, not for a thought. The messages come from `told.mjs`, the places are asked of the engine there.
import { wordsOf } from '../projects/words.mjs'

/** What a noun or an adjective may end with (Russian, Spanish, English): two forms of one word part only here — «кит|ы» ~ «кит|ов», never «мор|е» ~ «мор|оз». */
const ENDS = new Set(['', ...'а я у ю ы и е о ь ой ей ою ею ом ем ам ям ах ях ами ями ов ев ию ии ия ий ый ая яя ое ее ые ие ого его ому ему ым им ыми ими ых их ую юю s es a as o os'.split(' ')])
/** The vowel that comes and goes: «рын|ок» ~ «рын|ка», «кон|ец» ~ «кон|ца». */
const flees = (x, y) => /^[оеё][кц]$/.test(x) && y[0] === x[1] && ENDS.has(y.slice(1))
/** Two forms of one word («башня» ~ «башню», «попугаи» ~ «попугаев»); a number is only itself. */
export function sameWord(a, b) {
  if (a === b) return true
  if (/\d/.test(a) || /\d/.test(b)) return false
  let n = 0
  while (n < a.length && n < b.length && a[n] === b[n]) n++
  const [x, y] = [a.slice(n), b.slice(n)]
  return n >= 3 && ((ENDS.has(x) && ENDS.has(y)) || flees(x, y) || flees(y, x))
}

const partsOf = (s) => String(s ?? '').toLowerCase().replace(/ё/g, 'е').split(/[\s-]+/).filter(Boolean)
/** One name in two forms, word by word: «Сиам-парк» ~ «в Сиам Парке»; «Порт Лос-Кристианос» is another place than «Лос Кристианос». */
export function sameName(a, b) {
  const [x, y] = [partsOf(a), partsOf(b)]
  return x.length > 0 && x.length === y.length && x.every((w, i) => sameWord(w, y[i]))
}

/** Less than this share of what was asked, by the weight of its words, is another matter: one number of an address is no story. `SURE` — the map has found the
 *  place itself, and only a story that says nearly all of it stands above it («Hospiten Sur» is no «кино в Gran Sur»). */
export const SHARE = 0.4
export const SURE = 0.7
/** Fewer own words than this beside the asked ones — a message that only asks the same thing, never a story. */
const OWN = 3

/**
 * The messages these words mean, the best first: a word weighs the more the fewer messages hold it, one nobody ever said weighs the most.
 * @template {{ id: string, text: string }} D @param {string} query @param {D[]} docs @param {number} [share] @returns {(D & { score: number, hit: string[] })[]}
 */
export function hitsOf(query, docs, share = SHARE) {
  const asked = wordsOf(query)
  if (!asked.length || !docs.length) return []
  const sets = docs.map((d) => ({ d, words: wordsOf(d.text) }))
  const weight = new Map(asked.map((w) => [w, Math.log(1 + sets.length / Math.max(0.5, sets.filter((s) => s.words.some((x) => sameWord(w, x))).length))]))
  const all = [...weight.values()].reduce((s, x) => s + x, 0)
  return sets
    .map(({ d, words }) => {
      const hit = asked.filter((w) => words.some((x) => sameWord(w, x)))
      const own = words.filter((x) => !asked.some((w) => sameWord(w, x))).length
      return { ...d, hit, own, score: hit.reduce((s, w) => s + (weight.get(w) ?? 0), 0) / all }
    })
    .filter((r) => r.score >= share && r.own >= OWN)
    .sort((a, b) => b.score - a.score)
}

const MOST = 150
const cut = (s) => (s.length > MOST ? `${s.slice(0, MOST - 1).replace(/\s+\S*$/, '')}…` : s)
/** What to show of a message: all of it when it is short, else the sentence the words stand in. */
export function quoteOf(text, hit) {
  const all = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (all.length <= MOST) return all
  const parts = all.split(/(?<=[.!?…])\s+/)
  return cut(parts.find((p) => wordsOf(p).some((x) => hit.some((w) => sameWord(w, x)))) ?? parts[0])
}

const UP = '\\p{Lu}[\\p{L}\'’-]*'
/** A name of several words, with the small words Spanish and its Russian spelling keep inside: «Плая де лас Америкас», «Gran Sur». */
const NAME = `${UP}(?:\\s+(?:(?:de|del|la|las|los|el|y|де|дель|ла|лас|лос|эль)\\s+)*${UP})*`
/** Only the words that lead to a place: «у Анны», «с Пабло», «к Марине» lead to a person. */
const TO = '(?:[Вв]о?|[Нн]а|[Пп]о|[Ии]з|[Дд]о|[Зз]а|[Оо]коло|[Вв]озле|[Пп]од|[Нн]ад|[Чч]ерез|[Ii]n|[Aa]t|[Nn]ear|[Ff]rom|[Tt]o|[Aa]round|[Ee]n|[Hh]asta|[Dd]esde)'
const STRAIGHT = new RegExp(`(?<![\\p{L}\\p{N}])${TO}\\s+(${NAME})`, 'gu')
const THROUGH = new RegExp(`(?<![\\p{L}\\p{N}])${TO}\\s+(?:\\p{Ll}[\\p{L}-]*\\s+){1,2}(${NAME})`, 'gu')
const LATIN = /(?<![\p{L}\p{N}])[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñü'’-]+(?:\s+(?:(?:de|del|la|las|los|el|y)\s+)*[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñü'’-]+)*/gu

/** The names of places a message holds, the surest first: right after «в», «на», «из» …; then a Latin name among Cyrillic words; then one after a common
 *  word («по ущелью Маска»). Whether there is such a place only the map knows. */
export function namesIn(text) {
  const said = String(text ?? '').replace(/\s+/g, ' ')
  const out = [...said.matchAll(STRAIGHT)].map((m) => m[1])
  if (/[а-яё]/i.test(said)) out.push(...[...said.matchAll(LATIN)].map((m) => m[0]))
  out.push(...[...said.matchAll(THROUGH)].map((m) => m[1]))
  return [...new Set(out.map((n) => n.replace(/[-'’]+$/, '')).filter((n) => n.length > 2))].slice(0, 4)
}
