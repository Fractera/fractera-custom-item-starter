// THE WORDS OF A THREAD SEARCH — the second layer next to the graph's meaning, done by functions (node step 912-2; Roma, Telegram 3571:
// «должны делать функции а не искусственный интеллект или не только искусственный интеллект»). Measured on the node's graph in 912-2:
// the meaning misses what people say shortly — a bare abbreviation («STO» → nothing, though the thread says it), a declined noun
// («с комодом» → the Lanzarote hotel, while the drawer thread says «комода»). Words catch both: the same word or the same beginning of a
// declined one (комодом ~ комода, доставкой ~ доставка), weighted by how rare it is among this element's threads. No stemmer and no
// model: a common beginning of at least five letters covering 80 % of the shorter word is the whole rule (the core's recall uses it).

// Words that say nothing about WHAT — function words and the ones people point at the past with («напомни, на чём остановились»).
const STOP = new Set(`и в во не что он на я с со как а то все всё она так его но да ты к у же вы за бы по только ее её мне было вот от
меня еще ещё нет о из ему теперь когда ну ли если уже или ни быть был до вас там потом себя ничего может они тут где есть надо для мы тебя
их чем была сам без чего раз тоже себе под будет тогда кто этот того потому этого какой здесь этом один мой тем чтобы сейчас были куда
можно при об после над больше тот через эти нас про всего них какая много эту моя свою этой перед лучше том такой им всегда это эта этим
этих тебе твой твоя нам кого кому ком чём какие такое просто очень давай давайте скажи пожалуйста привет спасибо хочу хотел хотела нужно
напомни напомните вспомни помнишь продолжим продолжить продолжаем остановились работать работу поработать поговорим обсуждали обсуждаем
решили тему теме сколько стоит какой какая каких
a an the and or but if then when where what which who this that these those is are was were be been have has had do does did of in on
at by for with about into to from up out over again here there all any some no not only so than too very can will just should now i me
my we our you your he she it its they them their how why would could please hi hello thanks ok yes remind remember continue let lets`.split(/\s+/).filter(Boolean))

const RUN = /[\p{L}\p{N}][\p{L}\p{N}-]*/gu
const CYR = /[а-яё]/i

/** The informative words of a text, lower-case, `ё` as `е`, each once. */
export function wordsOf(text) {
  const out = new Set()
  for (const m of String(text ?? '').matchAll(RUN)) {
    const w = m[0].toLowerCase().replace(/ё/g, 'е')
    if (STOP.has(w) || (w.length < 3 && !/\d/.test(w))) continue
    out.add(w)
  }
  return [...out]
}

/** A word that names one thing — a number, an abbreviation («STO»), a Latin word in Russian words («modelo»), a name in the middle of
 *  a sentence («юрист Иванов») — enough on its own to point at a thread; every other word needs a second one beside it. */
export function strongWords(text) {
  const src = String(text ?? '')
  const cyr = CYR.test(src)
  const out = new Set()
  for (const m of src.matchAll(RUN)) {
    const raw = m[0]
    const w = raw.toLowerCase().replace(/ё/g, 'е')
    if (STOP.has(w) || (w.length < 2)) continue
    const before = src.slice(0, m.index).replace(/\s+$/, '')
    const start = !before || /[.!?…:\n«"(]$/.test(before)
    const caps = raw.length >= 2 && raw === raw.toUpperCase() && /\p{L}/u.test(raw)
    if (/\d/.test(raw) || caps || (cyr && /^[a-z]/i.test(raw)) || (raw[0] !== raw[0].toLowerCase() && !start)) out.add(w)
  }
  return [...out]
}

const prefix = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i }
/** The same word, or two forms of one: a common beginning of ≥ 5 letters covering ≥ 80 % of the shorter (комодом ~ комода). */
export const near = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && prefix(a, b) >= Math.max(5, Math.ceil(0.8 * Math.min(a.length, b.length))))

/** Threads by the person's words: `docs` — [{ id, text }] (a thread's title, tags, summary, next step, events and names). Each matched
 *  word weighs ln(1 + N / its threads); a thread counts with two matched words or with one strong word. → [{ id, score, words }] */
export function byWords(query, docs) {
  const q = wordsOf(query)
  if (!q.length || !docs.length) return []
  const strong = new Set(strongWords(query))
  const sets = docs.map((d) => ({ id: d.id, words: wordsOf(d.text) }))
  const df = new Map(q.map((w) => [w, sets.filter((d) => d.words.some((x) => near(w, x))).length]))
  const out = []
  for (const d of sets) {
    const hit = q.filter((w) => d.words.some((x) => near(w, x)))
    if (!hit.length) continue
    const score = hit.reduce((s, w) => s + Math.log(1 + sets.length / df.get(w)), 0)
    out.push({ id: d.id, score, words: hit, enough: hit.length >= 2 || hit.some((w) => strong.has(w)) })
  }
  return out.sort((a, b) => b.score - a.score)
}
