"use client"
// A photo of the person's screen made small before it leaves the phone (core step 1012-2): 1600 px on the long side, a jpeg — the contract of the helper.
export async function shrink(url: string, side = 1600): Promise<string> {
  const img = new Image()
  img.src = url
  await img.decode()
  const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement("canvas")
  c.width = Math.round(img.naturalWidth * k)
  c.height = Math.round(img.naturalHeight * k)
  c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL("image/jpeg", 0.85)
}
