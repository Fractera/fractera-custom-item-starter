// THE THIN CARD OF THE BOT'S CHAT (core step 1016; Roma, 2026-12-26, Telegram 4778: «карточка у нас очень большая вместо этого рисовать на её месте другую … слева очень маленькую [картинку] справа название дела в одну
// линию сколько поместится … Внизу текст вы отметили это»). There a big card is a PHOTO, and a photo message never becomes a text one: another photo takes its place, this one.
// Its size is the iPhone's own: a photo there is at most 300 points wide and never lower than 74 (TelegramMessenger/Telegram-iOS, ChatMessageItemCommon.swift, `maxDimensions` and `minDimensions`, read 26 December 2026) — 1200×296
// is drawn as 300×74 with nothing cut off. 🔒 Its lower right corner stays empty: Telegram lays the hour of the message there; the hour a matter was moved to stands to the left of it.
// The colours are the big card's own (`designColors`), so the small one is seen as the same card, folded.
import satori from 'satori'
import sharp from 'sharp'
import { alpha, designColors, FAMILY, fonts } from './render.mjs'

export const STRIP_WIDTH = 1200
export const STRIP_HEIGHT = 296
const PAD = 40
/** How far the third line may go: Telegram's own hour begins 51 points before the right edge. */
const FREE = 220
/** The font of the cards has no arrow (its subsets are letters): this one is drawn. */
const arrow = (color) => ({ type: 'svg', props: { width: 46, height: 46, viewBox: '0 0 24 24', style: { marginRight: 12 }, children: { type: 'path', props: { d: 'M4 12h15M13 6l6 6-6 6', fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } } } })

/** @param {{ title: string, line: string, aside?: string | null, picture?: Buffer | null, root: string, colors?: object | null }} c `picture` — the matter's drawn cover, whole; none — the words take its place too. @returns {Promise<Buffer>} PNG 1200×296 */
export async function renderStrip({ title, line, aside = null, picture = null, root, colors = null }) {
  const c = { ...designColors(root), ...(colors ?? {}) }, H = STRIP_HEIGHT
  // the cover is drawn upright (480×630): its middle, a square — what stays recognisable at 74 points
  const side = picture ? await sharp(picture).rotate().resize(H, H, { fit: 'cover' }).png().toBuffer().catch(() => null) : null
  const wide = STRIP_WIDTH - (side ? H : 0), room = wide - 2 * PAD, one = { display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
  const words = await satori({
    type: 'div', props: { style: { width: wide, height: H, display: 'flex', flexDirection: 'column', padding: `${PAD - 6}px ${PAD}px 0 ${PAD - 4}px`, fontFamily: FAMILY },
      children: [
        { type: 'div', props: { style: { ...one, width: room, fontSize: 68, lineHeight: 1.2, fontWeight: 700, color: c.foreground }, children: title } },
        { type: 'div', props: { style: { ...one, width: room, marginTop: 8, fontSize: 50, lineHeight: 1.2, color: alpha(c.foreground, 0.7) }, children: line } },
        ...(aside ? [{ type: 'div', props: { style: { display: 'flex', alignItems: 'center', marginTop: 8, width: room - FREE, fontSize: 46, lineHeight: 1.2, color: c.foreground }, children: [...(/^→/.test(aside) ? [arrow(c.foreground)] : []), { type: 'div', props: { style: { ...one, flex: 1, minWidth: 0 }, children: aside.replace(/^→\s*/, '') } }] } }] : []),
      ] },
  }, { width: wide, height: H, fonts: fonts(root) })
  return sharp({ create: { width: STRIP_WIDTH, height: H, channels: 3, background: c.background } })
    .composite([...(side ? [{ input: side, left: 0, top: 0 }] : []), { input: Buffer.from(words), left: side ? H : 0, top: 0 }]).png().toBuffer()
}
