// A PICTURE OF A PUBLIC ARTIFACT AS A STRANGER GETS IT (node step 968-G1a-1). A phone writes into a photo where it was taken (GPS), when and
// by which device; a photo of a broken drawer would give away the person's home. So the open media route never hands out the stored file of
// a public artifact: the picture is drawn again — turned as the camera meant it, at most 1600 px wide, with no metadata at all (sharp keeps
// none unless asked). A GIF stays as it is: the format has no place for a camera's data. A file that cannot be drawn throws — it is refused, not passed on.
import sharp from 'sharp'

const WIDTH = 1600

/** @param {ArrayBuffer | Buffer} bytes @param {string} type the stored content type @returns {Promise<Buffer>} */
export async function withoutMetadata(bytes, type) {
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes)
  if (/^image\/gif/i.test(type)) return buf
  const img = sharp(buf).rotate().resize({ width: WIDTH, withoutEnlargement: true })
  if (/^image\/jpeg/i.test(type)) return img.jpeg({ quality: 86 }).toBuffer()
  if (/^image\/webp/i.test(type)) return img.webp({ quality: 86 }).toBuffer()
  if (/^image\/png/i.test(type)) return img.png().toBuffer()
  throw new Error(`not a picture of an artifact: ${String(type).slice(0, 40)}`)
}
