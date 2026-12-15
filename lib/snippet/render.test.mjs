// The card of a link (node step 971; Roma, Telegram 1323: «60% текст , 40% иллюстрация»): the picture takes exactly the right 40 % of the
// real rendered card, and its words are typeset so no line breaks where a reader stumbles. `npm run test:snippet`; in the prebuild.
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { PICTURE_WIDTH, renderSnippet, SNIPPET_HEIGHT, SNIPPET_WIDTH } from './render.mjs'
import { keepTogether } from './typeset.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
let failed = 0
const check = (name, ok, got) => { if (ok) console.log(`ok - ${name}`); else { failed++; console.log(`not ok - ${name}\n  got: ${JSON.stringify(got)}`) } }
const NB = ' '

check('a number keeps the word after it, a short word keeps the next one', keepTogether('Ремонт ванной 4 м²: порядок работ и смета') === `Ремонт ванной 4${NB}м²: порядок работ и${NB}смета`, keepTogether('Ремонт ванной 4 м²: порядок работ и смета'))
check('two short words in a row are bound one after another, in English too', keepTogether('что проверить и в договоре') === `что проверить и${NB}в${NB}договоре` && keepTogether('Buying a used wardrobe') === `Buying a${NB}used wardrobe`, keepTogether('что проверить и в договоре'))
check('negative: longer words, a number glued to a word and the end of the text stay as they are', keepTogether('Меню неделю 4м² три') === 'Меню неделю 4м² три' && keepTogether('Цена 25') === 'Цена 25' && keepTogether('') === '' && keepTogether(null) === '', keepTogether('Меню неделю 4м² три'))

// the real card: a pure red picture, then one pixel on each side of the 60/40 line
const red = await sharp({ create: { width: 900, height: 900, channels: 3, background: '#ff0000' } }).png().toBuffer()
const at = async (png, x, y = 300) => { const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true }); const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]] }
const isRed = ([r, g, b]) => r > 240 && g < 20 && b < 20
const card = await renderSnippet({ title: 'Аренда квартиры: что проверить в договоре', description: 'Девять пунктов до подписи', picture: red, root: ROOT })
const meta = await sharp(card).metadata()
const line = SNIPPET_WIDTH - PICTURE_WIDTH
check('the card is 1200×630 and its picture takes the right 40 %', meta.width === 1200 && meta.height === SNIPPET_HEIGHT && PICTURE_WIDTH / SNIPPET_WIDTH === 0.4 && isRed(await at(card, line + 1)) && isRed(await at(card, SNIPPET_WIDTH - 2)) && !isRed(await at(card, line - 2)), [meta.width, meta.height, await at(card, line + 1), await at(card, line - 2)])
const bare = await renderSnippet({ title: 'Аренда квартиры', description: '', root: ROOT })
check('negative: a card without a picture has none of it on the right', !isRed(await at(bare, line + 40)), await at(bare, line + 40))

console.log(failed ? `\n${failed} check(s) failed` : '\nthe card of a link: 60/40, its words typeset')
process.exit(failed ? 1 : 0)
