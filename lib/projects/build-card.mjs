// THE CARD OF A BUILD (node step 983-7; Roma, 2026-12-17, Telegram 2004–2006: «сделай кнопку» → «передал строителю» → the talk goes on, the
// progress comes as a card). One message in the person's chat from the order to the end: the order sends it, every step the builder finishes
// EDITS it (no sound), a wait for the limit or a start that never was edits it too; the end is a NEW card — the phone rings once — with the
// builder's own 390-px picture of the changed place. The look is the matter's card (`feed-card.mjs`): the path, one line of state, the model,
// a quote, the photo, the buttons. Pure — the test and the mock read it.
import { keepTogether } from '../snippet/typeset.mjs'
import { SECTION_EMOJI, cutWords, fitPath, modelName } from './feed-card.mjs'

const WORDS = {
  ru: {
    building: '🛠 Строю', step: 'шаг {i} из {n}', since: 'с {t}', limitTill: '⏸ Жду лимит до {t}', memoryWait: '⏸ Жду свободную память',
    startAt: 'Начну сам в {t}.', startSoon: 'Начну сам, как только освободится.', ordered: 'Строю: {w}', failed: '❌ Не вышло', done: '✅ Готово', steps: 'шагов {n}',
    minutes: '{n} мин', handed: 'Передал строителю: {w}', chat: '💬 В Проекты', deploy: '🚀 Выложить',
  },
  en: {
    building: '🛠 Building', step: 'step {i} of {n}', since: 'since {t}', limitTill: '⏸ Limit till {t}', memoryWait: '⏸ Waiting for memory',
    startAt: 'I start by myself at {t}.', startSoon: 'I start by myself as soon as it frees.', ordered: 'Building: {w}', failed: '❌ It did not work', done: '✅ Done', steps: '{n} steps',
    minutes: '{n} min', handed: 'Handed to the builder: {w}', chat: '💬 To Projects', deploy: '🚀 Put live',
  },
}
export const BUILD_STATES = ['building', 'waits', 'failed', 'done']
/** 983-7 (Roma 2032): the word in the empty top of a card's picture, and the warm colours that tell a build from a project at a glance. */
export const CARD_LABEL = { build: { ru: 'Стройка', en: 'Build' }, matter: { ru: 'Проект', en: 'Project' } }
export const labelOf = (kind, lang) => CARD_LABEL[kind]?.[lang] ?? CARD_LABEL[kind]?.en ?? null
export const BUILD_COLORS = Object.freeze({ background: '#1d1407', primary: '#f5a524' })
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fill = (s, v) => String(s).replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ''))
/** «14:30» on the person's wall (`zone`, IANA); a moment past a day — «чт 14:30». */
export function clockOf(ms, { zone = 'UTC', now = Date.now(), lang = 'ru' } = {}) {
  const d = new Date(ms)
  const hm = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
  if (Math.abs(ms - now) < 20 * 3600_000) return hm
  return `${new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { timeZone: zone, weekday: 'short' }).format(d)} ${hm}`
}

/**
 * The card's caption and buttons for its state. Pure.
 * @param {{ lang?: string, zone?: string, now?: number, section: string, levels: string[], state: string, startedAt: number, endedAt?: number,
 *   steps?: { done: number, all: number, now?: string | null }, waits?: { why: string, until?: number | null }, failed?: string | null,
 *   model?: string | null, effort?: string | null, order: string, gist?: string | null, chatHref: string, deployHref?: string | null,
 *   items?: { text: string, state: string }[] }} c — items (993-11-3): the file's steps the builder wrote, in their order
 * @returns {{ caption: string, buttons: { label: string, href: string }[], card: { title: string, sub: string | null,
 *   progress: { done: number, all: number } | null, items: { text: string, state: 'done' | 'active' | 'planned' }[], note: string | null } }}
 */
export function buildCardOf(c) {
  const w = WORDS[c.lang] ?? WORDS.en
  const at = (ms) => clockOf(ms, { zone: c.zone, now: c.now, lang: c.lang })
  const since = fill(w.since, { t: at(c.startedAt) })
  const steps = c.steps ?? { done: 0, all: 0 }
  let state
  let quote
  if (c.state === 'waits') {
    // one line on a 375-pt phone (the state line measured in `build-card.test.mjs`): the time says which window it is — today the five
    // hours, a weekday the week; «I start by myself» goes into the quote
    const until = c.waits?.until && c.waits.why !== 'memory' ? at(c.waits.until) : null
    state = until ? fill(w.limitTill, { t: until }) : w.memoryWait
    quote = `${until ? fill(w.startAt, { t: until }) : w.startSoon} ${fill(w.ordered, { w: c.order })}`
  } else if (c.state === 'failed') {
    state = `${w.failed} · ${since}`
    quote = c.failed || c.order
  } else if (c.state === 'done') {
    const minutes = Math.max(1, Math.round(((c.endedAt ?? c.now ?? Date.now()) - c.startedAt) / 60_000))
    state = [w.done, ...(steps.all ? [fill(w.steps, { n: steps.all })] : []), fill(w.minutes, { n: minutes })].join(' · ')
    quote = c.gist || c.order
  } else {
    // the steps, once the builder wrote them, say more than the minute it began
    state = [w.building, steps.all ? fill(w.step, { i: Math.min(steps.done + 1, steps.all), n: steps.all }) : since].join(' · ')
    quote = steps.now || fill(w.handed, { w: c.order })
  }
  const model = modelName(c.model)
  const lines = [
    `${SECTION_EMOJI[c.section] ?? '📁'} <b>${esc(keepTogether(fitPath(c.levels)))}</b>`,
    `<i>${esc(keepTogether(state))}</i>`,
    ...(model ? [`✨ <b>${model}</b>${c.effort ? ` · ${esc(c.effort)}` : ''}`] : []),
  ]
  const caption = `${lines.join('\n')}\n<blockquote>${esc(keepTogether(cutWords(quote, 120)))}</blockquote>`
  const buttons = [{ label: w.chat, href: c.chatHref }]
  if (c.state === 'done' && c.deployHref) buttons.push({ label: w.deploy, href: c.deployHref })
  // core step 993-11-3 (the mock 3564–3567, Roma's «продолжай» 3571): the same state as the matter's Projects chat draws it — the chat
  // tool's card: the state with the minute it began, the model, the bar, the steps ✅ ⏳ ○, a word while the builder wrote none
  const items = (c.items ?? []).map((x) => ({ text: cutWords(String(x?.text ?? '').trim(), 160), state: x?.state === 'done' ? 'done' : x?.state === 'active' ? 'active' : 'planned' }))
    .filter((x) => x.text).slice(0, 12)
  const building = !['waits', 'failed', 'done'].includes(c.state)
  const card = {
    title: building && steps.all ? `${state} · ${since}` : state,
    sub: model ? `✨ ${model}${c.effort ? ` · ${c.effort}` : ''}` : null,
    progress: steps.all ? { done: c.state === 'done' ? steps.all : Math.min(Math.max(steps.done, 0), steps.all), all: steps.all } : null,
    items,
    note: building && items.length ? null : cutWords(quote, 400),
  }
  return { caption, buttons, card }
}
