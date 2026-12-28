// 971-2: the matter's card in the general feed — the path on one line by Roma's rule «Б», the stripe, the caption, the buttons, the form.
//   node lib/projects/feed-card.test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CAPTION_MAX, PATH_PX, cardForm, cutWords, feedButtons, feedCardOf, fitPath, modelName, stripeOf, widthOf } from './feed-card.mjs'
import { sendCard } from './telegram.mjs'

// 1380 + 1391 «Б»: the four paths of path-375.png, each within the line — 210 px since Roma's 1429 (a photo card is narrower)
const paths = [
  [['Жизнь', 'Дом и умный дом'], 'Дом и умный дом'],
  [['Жизнь', 'Путешествия, переезды и релокация в Испанию'], 'Путешествия, переезд…'],
  [['Жизнь', 'Дом и умный дом', 'Ремонт своими руками', 'Испанская сантехника'], 'Дом…›Рем…›Испанс…'],
  [['Бизнес', 'Кофейня на Тенерифе', 'Поставщики', 'Зерно и обжарка', 'Счета за декабрь'], 'Кофейня…›…›Счета…'],
]
for (const [levels, want] of paths) {
  const got = fitPath(levels)
  assert.equal(got, want, levels.join(' › '))
  assert.ok(widthOf(got) <= PATH_PX, `${got} fits ${PATH_PX} px`)
}
assert.equal(fitPath(['Жизнь', '', '  Дом  ']), 'Жизнь › Дом', 'empty levels and spaces are dropped')
// 1351: never a one- or two-letter word before «…»
for (const n of [14, 20, 26, 33]) assert.doesNotMatch(cutWords('Купил уголки и шурупы, ремонт ящика комода в выходные сделаю сам', n), /\s[\p{L}\d]{1,2}…$/u, `cut at ${n}`)
assert.equal(stripeOf({ gist: '  Честная цена — около 6 400 €.  ', answer: 'x' }), 'Честная цена — около 6 400 €.')
assert.match(stripeOf({ gist: '', answer: 'У первого подрядчика плитка посчитана с запасом 25 % вместо обычных 10, у второго гидроизоляция дважды.' }), /…$/, 'no gist → the answer\'s first words')
assert.equal(modelName('claude-sonnet-5-5'), 'Sonnet')
assert.equal(modelName('gpt-4'), null)

const base = { lang: 'ru', section: 'life', levels: ['Жизнь', 'Дом и умный дом', 'Ванная'], created: new Date(2026, 10, 21, 12).getTime() / 1000, steps: 47,
  model: 'sonnet', effort: 'medium', gist: 'Честная цена ремонта около 6 400 €, а не 7 900: в каждой из трёх смет нашёл свою переплату.', answer: 'полный ответ', chatHref: '/ru/tg/projects/home/bath/abc123def4567', artifacts: [] }
const card = feedCardOf(base)
const lines = card.caption.split('\n')
assert.equal(lines.length, 4, 'three head lines and the quote')
assert.match(lines[0].replace(/\u00a0/g, ' '), /^❤️ <b>Дом и умный…›Ванная<\/b>$/, 'wider than the line → «Б»: the section\'s name gives way to its emoji')
assert.match(lines[1], /^📅 <i>Создан 21\.11\.26 · шагов 47<\/i>$/)
assert.equal(lines[2], '✨ <b>Sonnet</b> · medium')
assert.match(lines[3], /^<blockquote>Честная цена.*<\/blockquote>$/)
assert.ok(lines[3].includes('6 400 €'), 'a number holds its word (keepTogether)')
// core step 993-6 (Roma 3399): the second row holds the two OTHER models — after Haiku ⬆️ Sonnet ⬆️ Opus, after Sonnet ⬇️ Haiku ⬆️ Opus
const H = '/ru/tg/projects/home/bath/abc123def4567'
assert.deepEqual(card.buttons, [{ label: 'Проект', href: H }, { label: 'Артефакт +', href: `${H}?side=artifact` }, { label: 'План', href: '/ru/tg/plan' }, { label: 'Карта', href: `${H}?side=map`, row: 1 }, { label: '⬇️ Haiku', href: `${H}?up=haiku-medium`, row: 2 }, { label: '⬆️ Opus', href: `${H}?up=opus-high`, row: 2 }], 'the same four keys always, a plus on an artifact nobody made; a Sonnet answer → Haiku and Opus')
const othersOf = (model, effort) => feedCardOf({ ...base, model, effort }).buttons.filter((b) => b.row === 2).map((b) => b.label)
assert.deepEqual(othersOf('haiku', 'medium'), ['⬆️ Sonnet', '⬆️ Opus'])
assert.deepEqual(othersOf('claude-opus-5-5', 'high'), ['⬇️ Haiku', '⬇️ Sonnet'], 'a full model id counts as its family')
assert.deepEqual(othersOf('gpt-4', null), [], 'negative: an unknown model — no button, never a guess')
assert.deepEqual(feedButtons({ lang: 'en', chatHref: H, artifacts: [{ id: 'a' }], model: 'haiku' }).map((b) => b.label), ['💬 To Projects', '📄 To artifacts', '⬆️ Sonnet', '⬆️ Opus'], 'the secretary\'s message gets the same buttons')
assert.equal(feedCardOf({ ...base, model: 'gpt-4' }).caption.split('\n').length, 3, 'negative: an unknown model → no «✨» line, never a guess')
assert.equal(feedCardOf({ ...base, artifacts: [{ id: 'art1' }] }).buttons[1].href, '/ru/tg/projects/home/bath/abc123def4567/art1', 'one artifact opens it')
assert.equal(feedCardOf({ ...base, artifacts: [{ id: 'a' }, { id: 'b' }] }).buttons[1].href, '/ru/tg/projects/home/bath/abc123def4567?side=artifact', 'several open their list')
assert.equal(feedCardOf({ ...base, lang: 'en' }).buttons[0].label, 'Project')
assert.deepEqual(feedCardOf({ ...base, plan: { day: '2026-12-27', label: '27дек' } }).buttons[2], { label: 'План 27дек', href: '/ru/tg/plan?day=2026-12-27' })
assert.match(feedCardOf({ ...base, events: 3 }).caption, /событий 3/)
// the longest case of the mocks (mock3): a path in two lines, 312 steps, Opus · max, a long answer — still within the caption
const long = feedCardOf({ ...base, section: 'knowledge', levels: ['Знания и инструменты', 'Нейросети и автоматизация', 'Отчёты', 'Недельный отчёт по продажам и возвратам'], steps: 312, model: 'opus', effort: 'max', gist: 'Ж'.repeat(400), artifacts: [{ id: 'a' }, { id: 'b' }] })
assert.ok(long.caption.length <= CAPTION_MAX, `${long.caption.length} ≤ ${CAPTION_MAX}`)

// the Bot API form: the photo, the caption above it, ONE row of web_app buttons; 970-4: ⬆️ on a second row of its own
const f = cardForm({ chat: '42', photo: Buffer.from([1, 2, 3]), caption: card.caption, site: 'https://shop.example.com', buttons: feedCardOf({ ...base, artifacts: [{ id: 'art1' }] }).buttons })
assert.equal(f.get('show_caption_above_media'), 'true')
assert.equal(f.get('parse_mode'), 'HTML')
const kb = JSON.parse(f.get('reply_markup')).inline_keyboard
assert.equal(kb.length, 3, 'the card\'s row, the map, the two other models under them')
assert.deepEqual([kb[0].map((b) => b.text), kb[1].map((b) => b.text)], [['Проект', 'Артефакт', 'План'], ['Карта']])
assert.deepEqual(card.head.length, 3); assert.match(card.head[0], /^\S+ \*\*.+\*\*$/u, 'the same lines for a screen')
assert.deepEqual(kb[2].map((b) => b.text), ['⬇️ Haiku', '⬆️ Opus'])
assert.equal(JSON.parse(cardForm({ chat: '42', photo: Buffer.from([1]), caption: 'x', site: 'https://s.example', buttons: feedCardOf({ ...base, model: 'gpt-4' }).buttons }).get('reply_markup')).inline_keyboard.length, 2, 'no model — its own keys alone')
assert.deepEqual(kb[0].map((b) => [b.text, b.web_app.url]), [['Проект', 'https://shop.example.com/ru/tg/projects/home/bath/abc123def4567'], ['Артефакт', 'https://shop.example.com/ru/tg/projects/home/bath/abc123def4567/art1'], ['План', 'https://shop.example.com/ru/tg/plan']])
assert.equal(f.get('photo').size, 3)

// sending: sendPhoto to an admitted chat; negative — a chat the bot never admitted gets nothing
const dir = mkdtempSync(join(tmpdir(), 'feed-card-'))
mkdirSync(join(dir, 'channel', 'telegram'), { recursive: true })
writeFileSync(join(dir, 'channel', 'telegram', '.env'), 'TELEGRAM_BOT_TOKEN=123:abc\n')
writeFileSync(join(dir, 'channel', 'telegram', 'access.json'), JSON.stringify({ allowFrom: ['42'] }))
writeFileSync(join(dir, 'domain.json'), JSON.stringify({ url: 'https://shop.example.com' }))
const env = { SERVICE_DATA_DIR: dir }
const calls = []
const fake = async (url, init) => { calls.push({ url, body: init.body }); return { json: async () => ({ ok: true, result: { message_id: 77 } }) } }
const stranger = await sendCard(env, { chat: '99', photo: Buffer.from([1]), caption: 'x', buttons: card.buttons }, fake)
assert.equal(stranger.ok, false)
assert.equal(calls.length, 0, 'negative: nothing reaches Telegram for a chat the bot never admitted')
const sent = await sendCard(env, { chat: '42', photo: Buffer.from([1]), caption: card.caption, buttons: card.buttons }, fake)
assert.deepEqual([sent.ok, sent.messageId], [true, 77], sent.detail)
assert.match(calls[0].url, /\/bot123:abc\/sendPhoto$/)
assert.equal(calls[0].body.get('show_caption_above_media'), 'true')
console.log('===FEED_CARD_OK=== the path on one line by «Б», the stripe, four lines (three without a model), the buttons by the artifacts, one row, caption above')

// core step 993-9 (Roma 3426): the place question — its line and three windows, each on its own row ABOVE the feed's rows
{
  const { placeAskOf } = await import('./feed-card.mjs')
  const { messageWithButtons } = await import('./telegram.mjs')
  const q = placeAskOf({ lang: 'ru', ask: 'mxyz1234abcd', kind: 'строительный  магазин' })
  assert.equal(q.line, '📍 Запомнить «строительный магазин» среди ваших мест?')
  assert.deepEqual(q.buttons.map((b) => b.href), ['/ru/tg/place/mxyz1234abcd?via=here', '/ru/tg/place/mxyz1234abcd?via=map', '/ru/tg/place/mxyz1234abcd?via=no'])
  const H = '/ru/tg/projects/home/byt/abc'
  const all = [...q.buttons, ...feedButtons({ lang: 'ru', chatHref: H, artifacts: [], model: 'claude-sonnet-5-5' })]
  const m = messageWithButtons({ chat: '1', text: 'x', site: 'https://e.example', buttons: all, max: 4 })
  assert.deepEqual(m.reply_markup.inline_keyboard.map((r) => r.map((b) => b.text)), [['📍 Да, я ещё здесь'], ['🗺 Уже уехал, отмечу на карте'], ['Не запоминать'], ['💬 В Проекты'], ['⬇️ Haiku', '⬆️ Opus']])
  const plain = messageWithButtons({ chat: '1', text: 'x', site: 'https://e.example', buttons: feedButtons({ lang: 'ru', chatHref: H, artifacts: [], model: 'claude-sonnet-5-5' }), max: 4 })
  assert.deepEqual(plain.reply_markup.inline_keyboard.map((r) => r.length), [1, 2], 'negative: no question — the feed\'s two rows as before')
  console.log('  ✓ 993-9: the place question — its line, three windows on their own rows above the feed\'s')
}
