// A MATTER IS ERASED WHOLE (core step 1011-12; Roma, 2026-12-24: «Полностью стереть это тоже нужно функция спотыкаться об хвосты которых больше не нужно видеть»; Telegram 4370: «Стереть дело будет только
// голосовая команда стереть удалить уничтожить и так далее без кнопки должна»). No button anywhere: the person's words begin it, one question names the matter and what goes with it, their «да» in words does it.
// 🔒 It cannot be undone, so: a voice hears wrong — nothing goes by the first words; only code reads these words, no head and no agent may say «да»; an answer later than a quarter of an hour is none.
// What goes: the matter, its events, records, facts, questions, actions, ways, its hours on the calendar, its talk, its lines in the chats of the days, artifacts, pictures, its cover — by one fact of the hand, so
// a stop in the middle is finished at the next minute. What lives outside (the storage's files, the vectors, the graph, the card in the bot) is a debt kept beside: `sweep` pays it, the minute asks again.
import { tell } from './hand.mjs'
import { namedIn, wordsIn } from './guests.mjs'
import { ensureChatTables } from '../chat/tables.mjs'

/** An unanswered question is over by itself, in seconds. */
export const ERASE_FOR = 15 * 60
const unix = (d) => Math.floor(d.getTime() / 1000)
const VERB = '(?:сотри(?:те)?|стереть|сотрём|сотрем|удали(?:те|ть)?|удаляй(?:те)?|уничтожь(?:те)?|уничтожить|erase|delete|destroy|wipe)'
const SOFT = '(?:пожалуйста|давай(?:те)?|слушай|надо|нужно|хочу|можешь|please|can you|i want to|let\'s)', WHOLE = '(?:полностью|целиком|совсем|насовсем|навсегда|окончательно|completely|entirely|for good|forever)'
const THING = '(?:дело|проект|matter|project)', IT = '(?:это|этот|его|её|ее|всё|все|this|that|it|the)'
const END = '[\\s.!»"]*$', re = (s) => new RegExp(s, 'iu')
const BARE = re(`^[\\s«"]*(?:${SOFT}[\\s,]+)*(?:${WHOLE}\\s+)?${VERB}(?:[\\s,]+(?:${WHOLE}|${IT}|${THING}|${SOFT}))*${END}`)
const NAMED = re(`^[\\s«"]*(?:${SOFT}[\\s,]+)*(?:${WHOLE}\\s+)?${VERB}\\s+(?:(?:${WHOLE}|${IT})\\s+)*${THING}[\\s,:]+(.+)$`)
const YES = re(`^[\\s«"]*(?:да|ага|угу|yes|yep)(?:[\\s,]+(?:да|${VERB}|${WHOLE}|${IT}|${SOFT}|${THING}|конечно|точно))*${END}`)
const NO = re(`^[\\s«"]*(?:нет|не\\s+(?:надо|нужно|стирай|удаляй)|оставь|отмена|передумал\\p{L}*|no|nope|don't|keep it|cancel)(?![\\p{L}])`)

/** Do these words order to erase a matter? `named` — how they called it, null — the one they stand in. A thing inside a matter («удали молоко из списка») is no such order. Pure. → { named } | null */
export function wantsErase(text) {
  const t = String(text ?? '').trim()
  if (!t || t.length > 200) return null
  if (BARE.test(t)) return { named: null }
  const m = NAMED.exec(t)
  return m ? { named: m[1].replace(re(`[\\s,]*(?:${WHOLE}|${SOFT})${END}`), '').replace(/^(?:про|о|об|насчёт|насчет|about|called)\s+/iu, '').replace(/^[«"\s]+|[»"\s.!]+$/gu, '') || null } : null
}
/** «да» — true, «нет» — false, anything else — null. Pure. */
export const sureIn = (text) => (YES.test(String(text ?? '')) ? true : NO.test(String(text ?? '')) ? false : null)

const count = (n, [one, few, many]) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many}`
const WORDS = {
  ru: {
    sure: (t, l) => `**Стереть дело «${t}» насовсем?** ${l ? `Уйдёт и всё, что в нём: ${l}. ` : ''}Вернуть будет нельзя. Напиши или скажи «да», и сотру.`,
    parts: { events: ['событие', 'события', 'событий'], hours: ['запись календаря', 'записи календаря', 'записей календаря'], talk: ['сообщение', 'сообщения', 'сообщений'], artifacts: ['артефакт', 'артефакта', 'артефактов'], pictures: ['файл', 'файла', 'файлов'] },
    done: 'Готово, дело стёрто. От него ничего не осталось.', kept: (t) => `Хорошо, дело «${t}» остаётся.`, none: (n) => (n ? `Дела «${n}» я не нашёл. Назови его так, как оно стоит в «Делах».` : 'Какое дело стереть? Назови его.'), many: (l) => `Таких дел несколько: ${l}. Какое стереть?`,
  },
  en: {
    sure: (t, l) => `**Erase the matter «${t}» for good?** ${l ? `Everything in it goes too: ${l}. ` : ''}It cannot be brought back. Write or say “yes”, and I will erase it.`,
    parts: { events: ['event', 'events', 'events'], hours: ['calendar entry', 'calendar entries', 'calendar entries'], talk: ['message', 'messages', 'messages'], artifacts: ['artifact', 'artifacts', 'artifacts'], pictures: ['file', 'files', 'files'] },
    done: 'Done, the matter is erased. Nothing of it is left.', kept: (t) => `All right, the matter «${t}» stays.`, none: (n) => (n ? `I did not find the matter «${n}». Call it the way it stands among your matters.` : 'Which matter shall I erase? Name it.'), many: (l) => `There are several such matters: ${l}. Which one shall I erase?`,
  },
}
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] ?? WORDS.en

/** The matters these words may mean, the newest first: every word of the title stands in them, or every word of theirs in the title. */
export async function mattersNamed(sql, named) {
  const all = await sql("SELECT id, title FROM tg_nodes WHERE kind = 'file' ORDER BY last_event DESC, rowid DESC", []), exact = all.filter((n) => wordsIn(n.title).join(' ') === wordsIn(named).join(' '))
  if (exact.length) return exact
  return all.filter((n) => namedIn(n.title, named) || (wordsIn(named).some((w) => w.length > 2) && namedIn(named, n.title)))
}

const media = "SELECT media FROM tg_artifact_media WHERE artifact IN (SELECT id FROM tg_artifacts WHERE thread = ?) UNION SELECT media FROM tg_event_media WHERE thread = ? UNION SELECT media FROM tg_node_covers WHERE node = ? AND media IS NOT NULL UNION SELECT f.storage_id AS media FROM chat_files f JOIN chat_messages m ON m.id = f.message_id WHERE m.chat_id = ? AND f.storage_id NOT IN (SELECT f2.storage_id FROM chat_files f2 JOIN chat_messages o ON o.id = f2.message_id WHERE o.chat_id != ?)"
/** What goes with it, counted now. */
async function lossOf(h, id) {
  const n = async (text) => Number((await h.sql(text, [id]))[0]?.n ?? 0)
  return { events: await n("SELECT COUNT(*) AS n FROM tg_events WHERE matter = ?"), hours: h.plan.schedules.filter((s) => s.thread === id).length, talk: await n('SELECT COUNT(*) AS n FROM chat_messages WHERE chat_id = ?'), artifacts: await n('SELECT COUNT(*) AS n FROM tg_artifacts WHERE thread = ?'), pictures: (await h.sql(media, [id, id, id, id, id])).length }
}

/** The question about erasing that waits for a yes — in this matter, or the last one asked anywhere. */
const waiting = async (sql, matter, now) => (await sql(`SELECT q.id, q.matter, n.title FROM tg_questions q JOIN tg_nodes n ON n.id = q.matter WHERE q.kind = 'erase' AND q.state = 'open' AND q.created_at > ?${matter ? ' AND q.matter = ?' : ''} ORDER BY q.created_at DESC, q.rowid DESC LIMIT 1`, [unix(now) - ERASE_FOR, ...(matter ? [matter] : [])]))[0] ?? null

/**
 * The person's words, wherever they say them: do they order to erase a matter, or answer that question? null — neither, the words go their usual way. The caller says `text` to the person.
 * `matter` — the one they stand in; null — the chat of a day or the bot. @param {import('./hand.mjs').Sql} sql @param {string} dir @param {{ id: string, matter?: string | null, text: string, now?: Date, lang?: string }} said
 * @returns {Promise<{ erase: 'asks' | 'done' | 'kept' | 'which', text: string, matter?: string, question?: string } | null>}
 */
export async function eraseHeard(sql, dir, { id, matter = null, text, now = new Date(), lang = 'ru' }) {
  const order = wantsErase(text), sure = order ? null : sureIn(text), w = of(lang)
  if (!order && sure === null) return null
  await ensureChatTables(sql)
  if (!order) {
    const q = await waiting(sql, matter, now)
    if (!q) return null
    if (!sure) { await tell(sql, dir, { id: `erase:${id}`, kind: 'kept', now }, (h) => h.alsoIs('questions', q.id, { state: 'gone', done_at: h.at })); return { erase: 'kept', text: w.kept(q.title), matter: q.matter } }
    await eraseMatter(sql, dir, q.matter, { id, now })
    return { erase: 'done', text: w.done, matter: q.matter }
  }
  const found = order.named ? await mattersNamed(sql, order.named) : matter ? await sql("SELECT id, title FROM tg_nodes WHERE id = ? AND kind = 'file'", [matter]) : []
  if (found.length !== 1) return { erase: 'which', text: found.length ? w.many(found.slice(0, 5).map((n) => `«${n.title}»`).join(', ')) : w.none(order.named) }
  const [file] = found
  const r = await tell(sql, dir, { id: `erase:${id}`, kind: 'erase-asked', matter: file.id, now }, async (h) => {
    const loss = await lossOf(h, file.id), said = w.sure(file.title, Object.entries(loss).filter(([, n]) => n).map(([k, n]) => count(n, w.parts[k])).join(', '))
    for (const old of await h.sql("SELECT id FROM tg_questions WHERE kind = 'erase' AND state = 'open'", [])) h.alsoIs('questions', old.id, { state: 'gone', done_at: h.at })
    // shown already: whoever called says it this minute, and no key and no hour of the calendar stands behind it
    const q = await h.question(file, { kind: 'erase', text: said, about: { byWords: true }, show_at: h.at, shown: h.at, live: 1 })
    return { question: q.id, said }
  })
  return { erase: 'asks', text: r.said, matter: file.id, question: r.question }
}

/** What is left of it outside the tables is written down beside them, under a name that says nothing. */
const DEBT = 'erased:'
/** It is done: one fact of no matter, its deeds hold the matter's id only until they are done. */
export const eraseMatter = (sql, dir, matter, { id, now = new Date() }) => tell(sql, dir, { id: `erase:${id}`, kind: 'erase', now }, async (h) => {
  const file = await h.file(matter)
  if (!file) return { gone: true }
  const cards = (await h.sql('SELECT tg_chat AS chat, tg_msg AS msg FROM chat_messages WHERE chat_id = ? AND tg_msg IS NOT NULL AND role = \'assistant\' AND metadata LIKE \'%"card":true%\' AND metadata NOT LIKE \'%"cardGone":%\'', [matter])).map((c) => [c.chat, c.msg])
  const words = (await h.sql("SELECT id FROM tg_facts WHERE matter = ? AND kind IN ('new', 'said', 'erase-asked')", [matter])).map((f) => f.id.replace(/^(?:new|said|erase):/, ''))
  for (const q of await h.sql('SELECT id FROM tg_questions WHERE matter = ?', [matter])) words.push(...(await h.sql('SELECT id FROM chat_messages WHERE id = ? OR id LIKE ? OR id LIKE ?', [`took-${q.id}`, `ask-${q.id}%`, `moved-${q.id}-%`])).map((m) => m.id))
  h.plan.schedules = h.plan.schedules.filter((s) => s.thread !== matter)
  h.erase({ matter, words, debt: `${DEBT}${id}`, owes: { matter, project: file.project, media: (await h.sql(media, [matter, matter, matter, matter, matter])).map((m) => m.media), cards } })
  return { erased: true }
})

/**
 * The debts of what was erased: files, vectors, the graph, cards in the bot. Each is dropped from its list only when its own store said so; the rest is asked again at the next turn. A run of the matter that was at
 * work may still have written a line — so the rows are cleared once more until it is over. Never in the hand: it waits for the network. → how many are still owed
 * @param {{ media: (id: string) => Promise<unknown>, vectors: (matter: string) => Promise<unknown>, graph: (mark: { project: string, matter: string }) => Promise<unknown>, card: (chat: number, msg: number) => Promise<unknown>,
 *   busy: (matter: string) => Promise<boolean> }} io each says true when it is gone there
 */
export async function sweep(sql, dir, io, now = new Date()) {
  let owed = 0
  for (const row of await sql('SELECT key, value FROM tg_mirror WHERE key LIKE ? ORDER BY at LIMIT 200', [`${DEBT}%`])) {
    const was = JSON.parse(row.value)
    if (was.next > unix(now)) { owed += 1; continue }
    const left = { ...was, media: [], cards: [] }, ok = async (f) => { try { return Boolean(await f()) } catch { return false } }
    if (await ok(async () => io.busy(was.matter))) { owed += 1; continue }
    for (const m of was.media) if (!(await ok(() => io.media(m)))) left.media.push(m)
    for (const [chat, msg] of was.cards) if (!(await ok(() => io.card(chat, msg)))) left.cards.push([chat, msg])
    if (!was.vectors && (await ok(() => io.vectors(was.matter)))) left.vectors = true
    if (!was.graph && (await ok(() => io.graph(was)))) left.graph = true
    const tries = (was.tries ?? 0) + 1, paid = !left.media.length && !left.cards.length && left.vectors && left.graph
    await tell(sql, dir, { kind: 'swept', now }, (h) => { h.erase({ matter: was.matter, words: [], debt: row.key, owes: paid ? null : { ...left, tries, next: unix(now) + Math.min(60 * 2 ** tries, 86_400) } }) })
    if (!paid) owed += 1
  }
  return owed
}
