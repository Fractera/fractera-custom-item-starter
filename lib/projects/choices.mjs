// A MATTER IS BORN BY THE PERSON'S PRESS (node step 972; Roma, 2026-12-15, Telegram 1437: «при заведении дела нужно проанализировать и
// проконсультироваться с пользователем … Кнопки: в работу, в план, диалог»; 1446: «вывести Telegram приложение в котором нет ничего кроме
// этого одного единственного сообщения»; 1456: «для каждого из ответов … кнопку … уточнить подробности?»; 1474: «должна же быть …
// четвёртая кнопка это удалить … пользователь может передумать»; 1478: «на этом этапе дело ещё не должно быть заведено»).
// The agent's answer only PROPOSES matters: each proposal is a DRAFT here — its place (group/item), its title, the trouble in one
// sentence, the agent's retelling (what it does without the person · what it needs from them) and its recommendation. The answer
// carries a web_app button per draft, «<section emoji> <title> — уточнить», into the Mini App's one-message window (`tg/choice/<id>`):
// «В работу / Позже / Обсудить» bear the FILE at the press (`choice-press.mjs`), «Удалить» drops the draft. Until the press nothing is
// in Projects; the draft keeps the press (`chosen`) and the file it bore (`file`). This file is the table's only writer.
// 🔒 The press is the person's only (the window's door); an agent's command never writes `chosen`.
import { isId, newId, nowUnix, projectOf } from './threads.mjs'
import { SECTION_EMOJI } from './feed-card.mjs'

/** The four presses, in the order the window shows them. */
export const CHOICES = ['work', 'later', 'talk', 'drop']
/** What the agent may recommend: never «drop» — the person drops a proposal, the agent never proposes to drop. */
export const RECOMMENDS = ['work', 'later', 'talk']
export const TITLE_MAX = 160
export const TEXT_MAX = 600
export const RETOLD_MAX = 600
const LABEL_MAX = 60   // telegram.mjs clips a label at 60 — the suffix must survive it

const WORDS = {
  ru: {
    clarify: 'уточнить', start: 'Начать работу по делу', ready: 'Хочу сначала обсудить это дело. Что тебе нужно от меня?',
    dropped: '🗑 Отказался от дела «{title}» — его не будет',
    chose: { work: 'Выбрано: в работу', later: 'Выбрано: позже — {when}', talk: 'Выбрано: обсудить' },
  },
  en: {
    clarify: 'clarify', start: 'Start the work on the matter', ready: 'I would like to discuss this matter first. What do you need from me?',
    dropped: '🗑 Turned down the matter «{title}» — there will be none',
    chose: { work: 'Chosen: start now', later: 'Chosen: later — {when}', talk: 'Chosen: discuss' },
  },
}

/** The words of a press in this language: the decided step it leaves, the «later» step's name, «Обсудить»'s ready message, the line a
 *  dropped proposal leaves in the element's talk. Pure. */
export function choiceWords(lang, chosen, { when = '', title = '' } = {}) {
  const w = WORDS[lang] ?? WORDS.en
  return { said: w.chose[chosen]?.replace('{when}', when) ?? null, step: w.start, ready: w.ready, dropped: w.dropped.replace('{title}', title) }
}

const clean = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t }

/** Why this proposal cannot be kept, in words — or null. Pure. */
export function proposalRefusal({ project, title, text, retold, recommend }) {
  if (!projectOf(project)) return 'the place is <group>/<item> of the Mini App\'s Projects'
  if (!String(title ?? '').trim()) return 'no title: the matter in a few words of the person\'s language'
  if (!String(text ?? '').trim()) return 'no --text: the trouble in one sentence, how it started'
  if (!String(retold ?? '').trim()) return 'no --choice: what you do without them · what you need from them'
  if (!RECOMMENDS.includes(recommend)) return `--recommend is one of ${RECOMMENDS.join(' | ')}`
  return null
}

/**
 * A proposal kept as a draft → { id } | { error }. Nothing is in Projects until the person presses.
 * @param {(text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>} sql
 * @param {{ project: string, title: string, text: string, retold: string, recommend: string }} p
 */
export async function proposeMatter(sql, p, now = nowUnix()) {
  const why = proposalRefusal(p)
  if (why) return { error: why }
  const id = newId()
  await sql('INSERT INTO tg_matter_drafts (id, project, title, text, retold, recommend, at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, projectOf(p.project), clean(p.title, TITLE_MAX), clean(p.text, TEXT_MAX), clean(p.retold, RETOLD_MAX), p.recommend, now])
  return { id }
}

/** A draft, or null. */
export async function draftOf(sql, id) {
  if (!isId(id)) return null
  const [r] = await sql('SELECT id, project, title, text, retold, recommend, at, chosen, chosen_at, file FROM tg_matter_drafts WHERE id = ?', [id])
  return r ?? null
}

/** The window's view of a draft — its words, the press if made and the file it bore — or null. */
export async function choiceOf(sql, id) {
  const d = await draftOf(sql, id)
  return d ? { id: d.id, project: d.project, title: d.title, retold: d.retold, recommend: d.recommend, chosen: d.chosen ?? null, file: d.file ?? null } : null
}

/** The file a press bore, kept on the draft at once — a press whose run failed is pressed again without a second file. */
export async function bindFile(sql, id, file) {
  await sql('UPDATE tg_matter_drafts SET file = ? WHERE id = ? AND file IS NULL', [file, id])
}

/**
 * The person's press kept — only while the draft is still theirs to decide, so two presses never both win.
 * → { ok: true } | { ok: false, code }: `no-draft`; `chosen` — a press stands already (its word in `chosen`); `bad-choice`.
 */
export async function chooseDraft(sql, { id, chosen }, now = nowUnix()) {
  if (!CHOICES.includes(chosen)) return { ok: false, code: 'bad-choice' }
  const d = await draftOf(sql, id)
  if (!d) return { ok: false, code: 'no-draft' }
  if (d.chosen) return { ok: false, code: 'chosen', chosen: d.chosen }
  await sql('UPDATE tg_matter_drafts SET chosen = ?, chosen_at = ? WHERE id = ? AND chosen IS NULL', [chosen, now, id])
  const after = await draftOf(sql, id)
  return after?.chosen === chosen ? { ok: true } : { ok: false, code: 'chosen', chosen: after?.chosen ?? null }
}

/** The newest drafts with what became of them — for the agent before it proposes again (`projects propose`, `projects drafts`). */
export async function recentDrafts(sql, n = 10) {
  return sql('SELECT id, project, title, recommend, at, chosen, chosen_at, file FROM tg_matter_drafts ORDER BY at DESC, id DESC LIMIT ?', [n])
}

/** core step 993-11-4: the proposals that still wait for the person's press, the newest first, and how many wait in all — «Ждёт вашего
 *  решения» on the home of Projects. A pressed one, «Удалить» included, is never here. */
export async function openDrafts(sql, n = 4) {
  const rows = await sql('SELECT id, project, title, at FROM tg_matter_drafts WHERE chosen IS NULL ORDER BY at DESC, id DESC LIMIT ?', [n])
  const [all] = await sql('SELECT COUNT(*) AS n FROM tg_matter_drafts WHERE chosen IS NULL')
  return { rows, all: Number(all?.n ?? 0) }
}

/**
 * The button into the choice window: «<section emoji> <title> — уточнить»; the title is cut so the suffix survives Telegram's 60. Pure.
 * @param {{ lang?: string, section?: string | null, title: string, id: string }} m
 */
export function choiceButtonOf({ lang = 'en', section = null, title, id }) {
  const w = WORDS[lang] ?? WORDS.en
  const emoji = SECTION_EMOJI[section ?? ''] ?? '📁'
  const tail = ` — ${w.clarify}`
  const room = LABEL_MAX - emoji.length - 1 - tail.length   // UTF-16 units, as telegram.mjs clips
  return { label: `${emoji} ${clean(title, room)}${tail}`, href: `/${lang}/tg/choice/${id}` }
}
