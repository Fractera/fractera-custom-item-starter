// THE MATTER'S CARD IN THE GENERAL FEED (node step 971-2; Roma, Telegram 1348–1391, 2026-12-15). Every answer of the agent about ONE
// matter reaches the person's chat with this element's bot as one message — Bot API `sendPhoto`, the caption ABOVE the photo:
//   1 «<section emoji> <b>Раздел › Группа › Пункт › …</b>» — one line, never wrapped (1380): the last level keeps 40 % of the line, the
//     others share the rest, three letters at least; a cut path drops the section's NAME first — its emoji names it (1391 «Б»)
//   2 «📅 <i>Создан dd.mm.yy · шагов N</i>» (1375) — N is the matter strip's «Шаги» (its events)
//   3 «✨ <b>Model</b> · effort» (1359) — of the session that answered (971-1); unknown → the line is left out, never guessed
//   4 a quote with ONE paragraph — the gist the answering agent wrote (1365); none → the answer's first words with «…»
//   the photo — the matter's snippet (its title 60 %, its drawn cover 40 %, 971-4); the buttons «💬 В Проекты» · «📄 В артефакты» (1348:
//   only with an artifact — one opens it, several open their list). Everything through `keepTogether` (a number holds its word).
// The widths are the phone font's (SF Pro semibold 17 px, `widths.mjs`) — no font is needed on a server. Pure, except `sendCard`.
import { keepTogether } from '../snippet/typeset.mjs'
import { WIDTHS as W } from './widths.mjs'
import { otherRungs, rungParam } from '../matters/choice.mjs'

const ch = (c) => W[c] ?? 10.5
const ELL = ch('…')
const SEP = ch('›')
/** The line's room for the path after its emoji. ✗ 265 px (a text bubble of a 375-px phone) wrapped on Roma's phone (Telegram 1429,
 *  2026-12-15): a PHOTO card is only as wide as its photo — on his 393-pt iPhone about 245 pt after the emoji, his letters ≈ 6 % wider
 *  than these widths; a 375-pt phone is ≈ 18 pt narrower still → 210 keeps one line on both. */
export const PATH_PX = 210
export const CAPTION_MAX = 1024
export const SECTION_EMOJI = { business: '💼', audience: '📣', knowledge: '📚', life: '❤️', elements: '🧩' }
const WORDS = {
  ru: { created: 'Создан', steps: 'шагов', chat: '💬 В Проекты', artifacts: '📄 В артефакты', project: 'Проект', artifact: 'Артефакт', map: 'Карта', plan: 'План', events: 'событий', up: '⬆️ Поднять до {m}' },
  en: { created: 'Created', steps: 'steps', chat: '💬 To Projects', artifacts: '📄 To artifacts', project: 'Project', artifact: 'Artifact', map: 'Map', plan: 'Plan', events: 'events', up: '⬆️ Raise to {m}' },
}
export const widthOf = (s) => [...String(s)].reduce((a, c) => a + ch(c), 0)
const tidy = (s) => s.replace(/[\s,.;:—–-]+$/u, '').replace(/(\s+[\p{L}\d]{1,2})+$/u, '').replace(/[\s,.;:—–-]+$/u, '')

/** A level cut to `px`: its letters + «…», never a one- or two-letter word before it; `word` keeps a whole word when that keeps most. */
function cutTo(s, px, word = false) {
  if (widthOf(s) <= px) return s
  let out = ''
  let w = 0
  for (const c of s) { if (w + ch(c) + ELL > px) break; out += c; w += ch(c) }
  if (word) { const b = out.replace(/\s+\S*$/u, ''); if (b && widthOf(b) >= 0.8 * widthOf(out)) out = b }
  return `${tidy(out)}…`
}

/** Roma's rule (1380) on the levels given: whole when it fits; else the last keeps 40 %, the others share the rest equally (a short one
 *  keeps itself), three letters at least, «›» with no spaces; the middle folds into «…» when three letters each do not fit. */
function fitLevels(levels, maxPx) {
  const full = levels.join(' › ')
  if (widthOf(full) <= maxPx) return full
  if (levels.length < 2) return cutTo(full, maxPx, true)
  const n = levels.length
  const room = maxPx - SEP * (n - 1)
  const lastWant = widthOf(levels[n - 1])
  let left = room - Math.min(lastWant, 0.4 * maxPx)
  const want = levels.slice(0, -1).map(widthOf)
  const give = new Array(n - 1).fill(0)
  let open = want.map((_, i) => i)
  while (open.length && left > 0.5) {
    const each = left / open.length
    const small = open.filter((i) => want[i] - give[i] <= each)
    if (!small.length) { for (const i of open) give[i] += each; left = 0; break }
    for (const i of small) { left -= want[i] - give[i]; give[i] = want[i] }
    open = open.filter((i) => !small.includes(i))
  }
  levels.slice(0, -1).forEach((s, i) => { give[i] = Math.max(give[i], Math.min(widthOf(s), widthOf([...s].slice(0, 3).join('')) + ELL)) })
  const lastGets = room - give.reduce((a, g) => a + g, 0)
  if (lastGets < Math.min(lastWant, maxPx / 3)) {
    if (n > 3 || (n === 3 && levels[1] !== '…')) return fitLevels([levels[0], '…', levels[n - 1]], maxPx)
    return cutTo(levels[n - 1], maxPx, true)
  }
  return [...levels.slice(0, -1).map((s, i) => cutTo(s, give[i])), cutTo(levels[n - 1], lastGets, true)].join('›')
}

/** Line 1's path — 1391 «Б»: a path that does not fit drops the section's NAME first, then Roma's rule cuts the rest. */
export function fitPath(levels, maxPx = PATH_PX) {
  const clean = levels.map((s) => String(s ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean)
  if (widthOf(clean.join(' › ')) <= maxPx || clean.length < 2) return fitLevels(clean, maxPx)
  return fitLevels(clean.slice(1), maxPx)
}

/** Words cut at a word, never a one- or two-letter word before the «…» (Roma 1351, the mocks of 1355). */
export function cutWords(text, max) {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  return `${tidy(flat.slice(0, max + 1).replace(/\s+\S*$/u, ''))}…`
}

/** Line 4: the gist the agent wrote (one paragraph, at most four lines of the quote), else the answer's first words. */
export const stripeOf = ({ gist, answer }) => (String(gist ?? '').trim() ? cutWords(gist, 120) : cutWords(answer, 96))

const MODELS = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' }
/** «Opus» for `opus` or `claude-opus-…`; an unknown name → null (line 3 is left out). */
export const modelName = (m) => MODELS[String(m ?? '').toLowerCase()] ?? MODELS[/^claude-(opus|sonnet|haiku)\b/.exec(String(m ?? '').toLowerCase())?.[1]] ?? null
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const dd = (n) => String(n).padStart(2, '0')
const dateOf = (unix) => { const d = new Date(unix * 1000); return `${dd(d.getDate())}.${dd(d.getMonth() + 1)}.${dd(d.getFullYear() % 100)}` }

/**
 * The buttons of a matter's answer in the feed — the card's and the secretary's message alike. Pure.
 * Row 1: «💬 В Проекты» and «📄 В артефакты» when the matter has any. Row 2 (core step 993-6, Roma 3399): the two OTHER models — one tap
 * opens the matter and asks the same again there (970-4's link `?up=<model>-<effort>`); a model the answer does not name has none.
 * @param {{ lang?: string, chatHref: string, artifacts: { id: string }[], model?: string | null }} c
 * @returns {{ label: string, href: string, row?: number }[]}
 */
export function feedButtons(c) {
  const w = WORDS[c.lang] ?? WORDS.en
  const buttons = [{ label: w.chat, href: c.chatHref }]
  if (c.artifacts.length === 1) buttons.push({ label: w.artifacts, href: `${c.chatHref}/${c.artifacts[0].id}` })
  else if (c.artifacts.length > 1) buttons.push({ label: w.artifacts, href: `${c.chatHref}?side=artifact` })
  return [...buttons, ...rungKeys(c)]
}
/** The two OTHER models, a row of their own. */
function rungKeys(c) {
  const buttons = [], order = ['haiku', 'sonnet', 'opus']
  const at = order.indexOf(/(opus|sonnet|haiku)/.exec(String(c.model ?? '').toLowerCase())?.[1] ?? '')
  for (const r of otherRungs({ model: c.model })) buttons.push({ label: `${order.indexOf(r.model) > at ? '⬆️' : '⬇️'} ${modelName(r.model)}`, href: `${c.chatHref}?up=${rungParam(r)}`, row: 2 })
  return buttons
}

// core step 993-9 (Roma 3426: «вопрос … должен быть не утвердительный а именно вопросительный»): the place question under the secretary's
// answer and its three answers, each a window of the Mini App (the plugin drops plain callback buttons while the agent runs — measured)
const PLACE_WORDS = {
  ru: { ask: '📍 Запомнить «{kind}» среди ваших мест?', here: '📍 Да, я ещё здесь', map: '🗺 Уже уехал, отмечу на карте', no: 'Не запоминать', where: '📍 Где это: «{kind}»? Покажи на карте, и я посчитаю дорогу.', show: '🗺 Показать на карте', skip: 'Не надо' },
  en: { ask: '📍 Save «{kind}» among your places?', here: "📍 Yes, I'm still here", map: "🗺 I've left, I'll mark it on the map", no: "Don't save", where: '📍 Where is «{kind}»? Show it on the map, and I will count the road.', show: '🗺 Show it on the map', skip: 'No need' },
}

/** The question's line and its three buttons, one per row above the feed's rows. Pure. `ahead` (core step 1009) — a place they are still to go to:
 *  nobody is there yet, so it asks where it is and offers the map alone.
 * @param {{ lang?: string, ask: string, kind: string, ahead?: boolean }} p */
export function placeAskOf(p) {
  const w = PLACE_WORDS[p.lang] ?? PLACE_WORDS.en
  const at = `/${p.lang ?? 'en'}/tg/place/${p.ask}`
  if (p.ahead) return { line: w.where.replace('{kind}', String(p.kind).replace(/\s+/g, ' ').trim()), buttons: [{ label: w.show, href: `${at}?via=map`, row: -2 }, { label: w.skip, href: `${at}?via=no`, row: -1 }] }
  return {
    line: w.ask.replace('{kind}', String(p.kind).replace(/\s+/g, ' ').trim()),
    buttons: [{ label: w.here, href: `${at}?via=here`, row: -3 }, { label: w.map, href: `${at}?via=map`, row: -2 }, { label: w.no, href: `${at}?via=no`, row: -1 }],
  }
}

/**
 * The card's caption and buttons. Pure — the test reads it.
 * @param {{ lang?: string, section: string, levels: string[], created: number, steps: number, model?: string | null, effort?: string | null,
 *   gist?: string | null, answer: string, chatHref: string, artifacts: { id: string }[] }} c
 * @returns {{ caption: string, head: string[], buttons: { label: string, href: string, row?: number }[] }}
 */
export function feedCardOf(c) {
  const w = WORDS[c.lang] ?? WORDS.en
  const model = modelName(c.model), emoji = SECTION_EMOJI[c.section] ?? '📁', path = keepTogether(fitPath(c.levels)), born = `${w.created} ${dateOf(c.created)} · ${c.events === undefined ? `${w.steps} ${c.steps}` : `${w.events} ${c.events}`}`
  const lines = [
    `${emoji} <b>${esc(path)}</b>`,
    `📅 <i>${born}</i>`,
    ...(model ? [`✨ <b>${model}</b>${c.effort ? ` · ${esc(c.effort)}` : ''}`] : []),
  ]
  // the same three lines for a screen of the Mini App, where bold is **bold** and italic is _italic_ (Roma, 4362: one card of a matter, the same in Projects and in the plan)
  const head = [`${emoji} **${path}**`, `📅 _${born}_`, ...(model ? [`✨ **${model}**${c.effort ? ` · ${c.effort}` : ''}`] : [])]
  const caption = `${lines.join('\n')}\n<blockquote>${esc(keepTogether(stripeOf(c)))}</blockquote>`
  return { caption, head, buttons: cardKeys(c) }   // ≤ CAPTION_MAX by construction: one line of path, two short lines, ≤ 121 characters of the quote
}

/**
 * The keys of the matter's CARD (Roma, 2026-12-24, Telegram 4118, 4119, 4132 — the card he agreed; 4360 — its map): always the same four, whatever it holds — his three in one row, the map under them —, so nobody looks for a key that is not there. An artifact
 * nobody made yet wears a plus. `plan` — { day, label }: the nearest event, its hour today, else its date («27дек»); a card that lies in the bot for days says no hour.
 */
export function cardKeys(c) {
  const w = WORDS[c.lang] ?? WORDS.en, one = c.artifacts.length === 1 ? `/${c.artifacts[0].id}` : '?side=artifact'
  return [
    { label: w.project, href: c.chatHref }, { label: c.artifacts.length ? w.artifact : `${w.artifact} +`, href: `${c.chatHref}${one}` },
    { label: [w.plan, c.plan?.label].filter(Boolean).join(' '), href: `/${c.lang ?? 'en'}/tg/plan${c.plan?.day ? `?day=${c.plan.day}` : ''}` }, { label: w.map, href: `${c.chatHref}?side=map`, row: 1 },
    ...rungKeys(c),
  ]
}
/** The card's rows — the ONE grouping the card sends and the chat store keeps (core step 993-11-1). Pure.
 *  970-4: a button with `row: 2` (⬆️) stands on its own row under the card's others — whole on a 375-pt phone.
 *  @param {{ label: string, href: string, row?: number }[]} buttons @returns {{ label: string, href: string }[][]} */
export function cardRowsOf(buttons) {
  const key = (b) => ({ label: b.label, href: b.href })
  const rows = [...new Set(buttons.map((b) => b.row ?? 0))].sort((a, b) => a - b)
  return rows.map((r) => buttons.filter((b) => (b.row ?? 0) === r).map(key))
}

/** The Bot API's form of the card: the photo as a file, the caption above it, its rows of `web_app` buttons. Pure.
 *  @param {{ chat: string, photo: Buffer, caption: string, site: string, buttons: { label: string, href: string }[] }} m */
export function cardForm({ chat, photo, caption, site, buttons, above = true }) {
  const f = new FormData()
  f.set('chat_id', String(chat))
  f.set('photo', new Blob([photo], { type: 'image/png' }), 'card.png')
  f.set('caption', caption)
  f.set('parse_mode', 'HTML')
  if (above) f.set('show_caption_above_media', 'true')
  f.set('reply_markup', JSON.stringify({ inline_keyboard: cardRowsOf(buttons).map((r) => r.map((b) => ({ text: b.label, web_app: { url: `${site}${b.href}` } }))) }))
  return f
}
