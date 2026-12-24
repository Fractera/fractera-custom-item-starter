// LIKE MATTERS LIE IN ONE PLACE (core step 1011-13; Roma, 2026-12-24, Telegram 4381: «Как ты у нас это сейчас решается можем вы гарантировать что кулинарный этап всегда будет попадать в одно и ту же структуру? Это очень
// очень важно»). A head picked the place of a new matter from the list anew each time, and the same words landed in two places. Now code looks first: a like matter of before gives its place; two places are the person's to
// choose, once — the matter then lies there, and the next like one follows it. Nothing alike — the head's choice, which is the precedent from then on. No model here.
// MEASURED on his seven matters and 38 phrases (the core's logs/1011/routes): of 16 like things 11 right, 2 asked, 3 not recognised, none wrong; of 15 foreign ones none taken for his. So the promise is «there, or I ask, or
// it is new to me» — never «always».
import { sameRoot } from './lasts.mjs'
import { wordsIn } from './guests.mjs'

/** Nearer than this by meaning, in the vector store's own numbers. */
export const NEAR = 0.45
/** Words of any matter: they make no two alike. */
const COMMON = new Set(['встреча', 'встречу', 'дело', 'сделать', 'купить', 'закупить', 'подготовить', 'дома', 'доме', 'новую', 'новый', 'новая', 'надо', 'нужно', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье', 'завтра', 'сегодня', 'meeting', 'make', 'prepare', 'with', 'today', 'tomorrow'])
const telling = (t) => [...new Set(wordsIn(t).filter((w) => w.length > 3 && !COMMON.has(w)))]

/**
 * Where a new matter lies by the like ones of before. Pure.
 * @param {string} title @param {{ id: string, title: string, project: string }[]} had the matters there are, the newest first @param {{ tree: string[], hits?: { id: string, score: number }[] }} q `tree` — the places a matter may live in now, `hits` — the nearest by meaning
 * @returns {{ project: string, like: string } | { ask: string[] } | null} `like` — the matter that showed the place
 */
export function placeOf(title, had, { tree, hits = [] }) {
  const mine = telling(title), known = had.filter((m) => tree.includes(m.project)), shared = known.map((m) => { const theirs = telling(m.title); return mine.filter((w) => theirs.some((x) => sameRoot(w, x))).length }), top = Math.max(0, ...shared)
  const [near] = hits.filter((x) => x.score >= NEAR && known.some((m) => m.id === x.id)).sort((a, b) => b.score - a.score), by = near ? known.find((m) => m.id === near.id) : null
  if (!top) return by ? { project: by.project, like: by.title } : null
  const best = known.filter((_, i) => shared[i] === top), places = [...new Set(best.map((m) => m.project))]
  return places.length === 1 ? { project: places[0], like: best[0].title } : { ask: places.slice(0, 4) }
}
/** The matters there are, whatever their state: a closed one shows the way as well. */
export const mattersHad = (sql) => sql("SELECT id, title, project FROM tg_nodes WHERE kind = 'file' ORDER BY last_event DESC, rowid DESC LIMIT 2000", [])
