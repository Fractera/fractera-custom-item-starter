// What the person told about a place (core step 1010). Roma's own example (Telegram 3851) is the first sample; nothing here asks a real engine.
import assert from 'node:assert/strict'
import test from 'node:test'
import Database from 'better-sqlite3'
import { ensureChatTables, saveMessage } from '../chat/store.mjs'
import { sqlOnFile } from '../projects/store.mjs'
import { addThread, ensureTables } from '../projects/threads.mjs'
import { toldOf } from './told.mjs'
import { hitsOf, namesIn, quoteOf, sameName, sameWord, SURE } from './told-words.mjs'

const JULY = Date.UTC(2026, 6, 14, 18)
const TOWER = 'Вчера были в Санта-Крузе на ярмарке, ребёнок качался на аттракционе, который очень напоминает Эйфелеву башню'
const CRUZ = { lat: 28.4636, lon: -16.2518, name: 'Санта-Крус-де-Тенерифе', address: null, guess: false, kind: false }
/** The engine's answer by the name it was asked for; every question is written down. */
const engine = (known, asked = []) => ({ asked, find: async ({ words }) => { asked.push(words); return { found: known[words] ? [known[words]] : [], reason: null, away: null, area: null } } })
async function talk(rows) {
  const db = new Database(':memory:'), sql = sqlOnFile(db)
  await ensureTables(sql); await ensureChatTables(sql)
  for (const [chat, text, author = 'person:42', at = JULY] of rows) await saveMessage(sql, chat, { role: author === 'agent' ? 'assistant' : 'user', parts: [{ type: 'text', text }], metadata: { via: 'telegram', author, at } })
  return { sql, close: () => db.close() }
}

test('his own example: the tower the island has not, the child, the day and the town', async () => {
  const { sql, close } = await talk([['general', TOWER], ['general', 'Купили бананы прямо на плантации возле Гарачико'], ['general', 'Там правда есть башня?', 'agent']])
  const io = engine({ 'Санта-Крузе': CRUZ })
  const told = await toldOf(sql, { words: 'Эйфелева башня', near: { lat: 28.0925, lon: -16.7335 }, lang: 'ru', areas: ['Тенерифе'] }, io)
  assert.deepEqual(told.map((t) => [t.quote, t.at, t.href, t.place?.name]), [[TOWER, JULY, null, 'Санта-Крус-де-Тенерифе']])
  assert.ok(told[0].place.away > 55_000 && told[0].place.away < 70_000, `${told[0].place.away} m`)
  assert.deepEqual(io.asked, ['Санта-Крузе'], 'only the name of a place leaves the element, never the message')
  close()
})

test('two forms of one word, and two words that only begin alike', () => {
  for (const [a, b] of [['башня', 'башню'], ['киты', 'китов'], ['попугаи', 'попугаев'], ['рынок', 'рынка'], ['школа', 'школой'], ['beach', 'beaches']]) assert.ok(sameWord(a, b), `${a} ~ ${b}`)
  for (const [a, b] of [['море', 'мороз'], ['банк', 'банкомат'], ['порт', 'портал'], ['лес', 'лестница'], ['вода', 'водка'], ['12', '120']]) assert.ok(!sameWord(a, b), `NEGATIVE: ${a} is not ${b}`)
})

test('a message that only asks the same is no story; one number of an address is no story; a sure find of the map wants nearly all the words', () => {
  const docs = [{ id: 'ask', text: 'Найди Эйфелеву башню' }, { id: 'tower', text: TOWER }, { id: 'cinema', text: 'Кино на английском показывают в торговом центре Gran Sur по вторникам' }, { id: 'wash', text: 'Машину мыли на заправке, там автомат за 5 евро' }]
  assert.deepEqual(hitsOf('Эйфелева башня', docs).map((h) => h.id), ['tower'])
  assert.deepEqual(hitsOf('Авенида Бруссель 5', docs), [])
  assert.deepEqual(hitsOf('Hospiten Sur', docs, SURE), [])
  assert.deepEqual(hitsOf('кино', docs, SURE).map((h) => h.id), ['cinema'])
})

test('the names a message holds: after a word that leads to a place, never after one that leads to a person', () => {
  assert.deepEqual(namesIn('Полку присмотрели в Леруа в Лас Чафирас, белая'), ['Леруа', 'Лас Чафирас'])
  assert.deepEqual(namesIn('Гуляли по Плая де лас Америкас'), ['Плая де лас Америкас'])
  assert.deepEqual(namesIn('Кино показывают в торговом центре Gran Sur'), ['Gran Sur'])
  assert.deepEqual(namesIn('Спускались по ущелью Маска'), ['Маска'])
  assert.deepEqual(namesIn('We had fish in Los Abrigos last week'), ['Los Abrigos'])
  assert.deepEqual(namesIn('Был у Анны, говорил с Пабло, иду к Марине'), [], 'NEGATIVE: people')
})

test('NEGATIVE: a guess, a kind of place and the island itself are not the place of a story; it is still told, and leads to its matter', async () => {
  const { sql, close } = await talk([])
  const { id } = await addThread(sql, { project: 'family/kids', title: 'Выходные', text: 'На Тенерифе видел башню в Парке, похожую на Эйфелеву', at: JULY / 1000 })
  const told = await toldOf(sql, { words: 'Эйфелева башня', lang: 'ru', areas: ['Тенерифе'] }, engine({ Тенерифе: { ...CRUZ, name: 'Тенерифе' }, Парке: { ...CRUZ, name: 'Parque', kind: true } }))
  assert.deepEqual(told.map((t) => [t.place, t.title, t.href]), [[null, 'Выходные', `/ru/tg/projects/family/kids/${id}`]])
  close()
})

test('one of their own places answers for its name before the map is asked - for that very name only', async () => {
  assert.ok(sameName('Сиам-парк', 'Сиам Парке')); assert.ok(!sameName('Порт Лос-Кристианос', 'Лос Кристианос'), 'NEGATIVE: the port is not the town')
  const { sql, close } = await talk([['general', 'Полку присмотрели в Леруа, белая, 24 евро']])
  const io = engine({}), own = { id: 'p1', name: 'Леруа', lat: 28.04, lon: -16.6, address: 'Las Chafiras' }
  const [t] = await toldOf(sql, { words: 'полка', lang: 'ru', places: [own] }, io)
  assert.deepEqual([t.place.name, t.place.address, io.asked], ['Леруа', 'Las Chafiras', []])
  close()
})

test('NEGATIVE: with several people here nobody sees what another one told, nor words nobody signed', async () => {
  const { sql, close } = await talk([['general', TOWER, 'person:telegram-7'], ['general', 'Полку в ванную присмотрели белую, 24 евро', 'person:42']])
  await addThread(sql, { project: 'family/kids', title: 'Башня', text: 'Эйфелева башня в Лего: собрать к празднику вместе', at: JULY / 1000 })
  const ask = (who, words) => toldOf(sql, { words, lang: 'ru', person: { who, alone: false } }, engine({}))
  assert.equal((await ask('42', 'Эйфелева башня')).length, 0)
  assert.equal((await ask('7', 'Эйфелева башня')).length, 1)
  assert.equal((await ask('42', 'полка')).length, 1)
  close()
})

test('a long message gives the sentence the words stand in; the same words kept twice stand once', async () => {
  const long = `${'Утром дождь, потом солнце, потом опять дождь и ветер с океана. '.repeat(4)}Зато у воды в Лос Абригос нашли рыбный ресторан. ${'Вечером смотрели кино дома и рано легли спать. '.repeat(3)}`
  assert.equal(quoteOf(long, ['ресторан']), 'Зато у воды в Лос Абригос нашли рыбный ресторан.')
  const { sql, close } = await talk([['general', TOWER]])
  await addThread(sql, { project: 'family/kids', title: 'Выходные', text: TOWER, at: JULY / 1000 })
  assert.deepEqual((await toldOf(sql, { words: 'Эйфелева башня' }, engine({}))).map((t) => t.title), ['Выходные'])
  close()
})
