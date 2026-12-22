// The card of a build (node step 983-7): every state's words, one line of state on a 375-pt phone, the quote that matters now, «🚀» only at
// the end and only when given. Pure; no network.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BUILD_COLORS, buildCardOf, clockOf, labelOf } from './build-card.mjs'
import { CAPTION_MAX, PATH_PX, widthOf } from './feed-card.mjs'

const T = (s) => Date.parse(`2026-12-17T${s}:00Z`)
const base = { lang: 'ru', zone: 'Atlantic/Canary', now: T('10:12'), section: 'business', levels: ['Бизнес', 'Продукт', 'Кнопка звонка на главной'], startedAt: T('10:12'),
  model: 'opus', effort: 'max', order: 'сделай кнопку звонка на главной', chatHref: '/ru/tg/projects/product/x' }
// `keepTogether` holds a number with its word by a no-break space: the words are compared as a person reads them
const plain = (s) => String(s).replace(/[\u00a0\u202f\u2060]/g, ' ')
const stateLine = (c) => plain(c.caption.split('\n')[1].replace(/<\/?i>/g, ''))
const quote = (c) => plain(/<blockquote>(.*)<\/blockquote>/s.exec(c.caption)[1])

test('983-7: every state says what it is in one line that fits a 375-pt phone; the quote is what matters now', () => {
  const cases = [
    [{ state: 'building' }, '🛠 Строю · с 10:12', 'Передал строителю: сделай кнопку звонка на главной'],
    [{ state: 'building', steps: { done: 1, all: 4, now: 'Ставлю кнопку в подвал' } }, '🛠 Строю · шаг 2 из 4', 'Ставлю кнопку в подвал'],
    [{ state: 'waits', waits: { why: 'fiveHour', until: T('14:30') } }, '⏸ Жду лимит до 14:30', 'Начну сам в 14:30. Строю: сделай кнопку звонка на главной'],
    [{ state: 'waits', waits: { why: 'sevenDay', until: Date.parse('2026-12-23T22:00:00Z') } }, '⏸ Жду лимит до ср 22:00', 'Начну сам в ср 22:00. Строю: сделай кнопку звонка на главной'],
    [{ state: 'waits', waits: { why: 'memory', until: T('11:00') } }, '⏸ Жду свободную память', 'Начну сам, как только освободится. Строю: сделай кнопку звонка на главной'],
    [{ state: 'failed', failed: 'Не нашлось свободного порта' }, '❌ Не вышло · с 10:12', 'Не нашлось свободного порта'],
    [{ state: 'done', steps: { done: 4, all: 4 }, endedAt: T('10:19'), gist: 'Кнопка внизу главной' }, '✅ Готово · шагов 4 · 7 мин', 'Кнопка внизу главной'],
  ]
  for (const [s, line, q] of cases) {
    const c = buildCardOf({ ...base, ...s })
    assert.equal(stateLine(c), line)
    if (q) assert.equal(quote(c), q)
    assert.ok(widthOf(line.replace(/^\S+ /, '')) <= PATH_PX, `«${line}» wraps on a 375-pt phone`)
    assert.ok(c.caption.length <= CAPTION_MAX)
  }
})

test('983-7: «🚀 Выложить» only at the end and only when given; the card always opens its file', () => {
  const done = { ...base, state: 'done', steps: { done: 4, all: 4 }, endedAt: T('10:19') }
  assert.deepEqual(buildCardOf({ ...done, deployHref: '/ru/tg/deploy' }).buttons.map((b) => b.label), ['💬 В Проекты', '🚀 Выложить'])
  assert.deepEqual(buildCardOf(done).buttons.map((b) => b.label), ['💬 В Проекты'])
  assert.deepEqual(buildCardOf({ ...base, state: 'building', deployHref: '/ru/tg/deploy' }).buttons.map((b) => b.label), ['💬 В Проекты'], 'negative: nothing to put live yet')
  assert.equal(stateLine(buildCardOf({ ...base, state: 'nonsense' })), '🛠 Строю · с 10:12', 'an unknown state is a build')
  assert.match(buildCardOf({ ...base, state: 'done', order: '<b>x</b>' }).caption, /&lt;b&gt;x&lt;\/b&gt;/, 'the person\'s words are text, never markup')
  assert.equal(stateLine(buildCardOf({ ...base, lang: 'en', state: 'waits', waits: { why: 'fiveHour', until: T('14:30') } })), '⏸ Limit till 14:30')
})

test('983-7: the time on the person\'s wall; a moment past a day carries its weekday', () => {
  assert.equal(clockOf(T('14:30'), { zone: 'Atlantic/Canary', now: T('10:00') }), '14:30')
  assert.equal(clockOf(T('14:30'), { zone: 'Europe/Moscow', now: T('10:00') }), '17:30')
  assert.match(clockOf(Date.parse('2026-12-23T22:00:00Z'), { zone: 'Atlantic/Canary', now: T('10:00') }), /^ср 22:00$/)
})

test('983-7 (Roma 2032): the big word of a card\'s picture and the warm colours of a build', () => {
  assert.deepEqual([labelOf('build', 'ru'), labelOf('matter', 'ru'), labelOf('build', 'en'), labelOf('matter', 'de'), labelOf('artifact', 'ru')], ['Стройка', 'Проект', 'Build', 'Project', null], 'negative: no word for anything else')
  assert.match(BUILD_COLORS.background, /^#[0-9a-f]{6}$/); assert.match(BUILD_COLORS.primary, /^#[0-9a-f]{6}$/)
})

test('993-11-3: the Projects chat\'s card — the state with its minute, the model, the bar, the steps ✅ ⏳ ○; a word while there are none', () => {
  const items = [{ text: 'Прочитал задачу и страницу дела', state: 'done' }, { text: 'Делаю кнопку «Позвонить сантехнику»', state: 'active' }, { text: 'Проверка на телефоне', state: 'planned' }, { text: 'Сборка и снимок 390 px', state: 'planned' }]
  const at = buildCardOf({ ...base, state: 'building', steps: { done: 1, all: 4, now: items[1].text }, items }).card
  assert.deepEqual({ ...at, title: plain(at.title) }, { title: '🛠 Строю · шаг 2 из 4 · с 10:12', sub: '✨ Opus · max', progress: { done: 1, all: 4 }, items, note: null }, 'the mock 3564–3567')
  const first = buildCardOf({ ...base, state: 'building' }).card
  assert.deepEqual([plain(first.title), first.progress, first.items, plain(first.note)], ['🛠 Строю · с 10:12', null, [], 'Передал строителю: сделай кнопку звонка на главной'], 'no steps yet — the word says what is built')
  const waits = buildCardOf({ ...base, state: 'waits', waits: { why: 'fiveHour', until: T('14:30') }, items }).card
  assert.deepEqual([plain(waits.title), plain(waits.note)], ['⏸ Жду лимит до 14:30', 'Начну сам в 14:30. Строю: сделай кнопку звонка на главной'], 'a wait says when it starts by itself')
  const failed = buildCardOf({ ...base, state: 'failed', failed: 'Не нашлось свободного порта' }).card
  assert.equal(plain(failed.note), 'Не нашлось свободного порта')
  const done = buildCardOf({ ...base, state: 'done', steps: { done: 3, all: 4 }, endedAt: T('10:19'), gist: 'Кнопка внизу главной', items }).card
  assert.deepEqual([done.progress, plain(done.note)], [{ done: 4, all: 4 }, 'Кнопка внизу главной'], 'the end fills the bar')
  const odd = buildCardOf({ ...base, state: 'building', steps: { done: 0, all: 1 }, items: [{ text: '  ', state: 'done' }, { text: 'Шаг', state: 'whatever' }, null] }).card
  assert.deepEqual(odd.items, [{ text: 'Шаг', state: 'planned' }], 'negative: an empty step goes, an unknown state is «впереди»')
  assert.equal(buildCardOf({ ...base, state: 'building', model: null }).card.sub, null, 'no model named — no model line')
})
