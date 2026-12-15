// THE COVER OF AN ARTICLE, TWO TO ONE (node step 975; Roma, 2026-12-15, Telegram 1536: «хочу увидеть в качестве обложки … картинку которую
// ты на генерировал»). The kept cover is upright — 480×630, the snippet's right 40 %. Every cover stands in the same room (rule.md: a wall and
// a floor that go to its edges), so the room goes on: the first and the last column of the picture are drawn out to both sides and the
// drawing stays in the middle, untouched, at its own size. By functions — no model, no second drawing, the same for every cover drawn before.
import sharp from 'sharp'

export const WIDE_WIDTH = 1260
export const WIDE_HEIGHT = 630

/** The kept cover → PNG 1260×630. @param {Buffer} png @returns {Promise<Buffer>} */
export async function widePng(png) {
  const upright = await sharp(png).resize({ height: WIDE_HEIGHT }).removeAlpha().png().toBuffer()
  const { width } = await sharp(upright).metadata()
  const left = Math.floor((WIDE_WIDTH - width) / 2)
  const right = WIDE_WIDTH - width - left
  // a drawing already as wide as the page's cover needs no more room: its middle is shown
  if (left <= 0) return sharp(upright).resize(WIDE_WIDTH, WIDE_HEIGHT, { fit: 'cover' }).png().toBuffer()
  const side = (at, to) => sharp(upright).extract({ left: at, top: 0, width: 1, height: WIDE_HEIGHT }).resize(to, WIDE_HEIGHT, { fit: 'fill', kernel: 'nearest' }).png().toBuffer()
  return sharp({ create: { width: WIDE_WIDTH, height: WIDE_HEIGHT, channels: 3, background: '#ffffff' } })
    .composite([{ input: await side(0, left), left: 0, top: 0 }, { input: upright, left, top: 0 }, { input: await side(width - 1, right), left: left + width, top: 0 }])
    .png().toBuffer()
}
