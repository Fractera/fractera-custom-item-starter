// The drawings of the helper's steps (core step 1012-2, the agreed screen 8: «Один шаг, один снимок»): the top of a Chrome window with a ring where to
// press. The empty strip below keeps the time of the message off the picture. Our own pictures, never a screenshot of somebody's browser. Words of the picture come from the caller; a picture is a data URL — no file, no call.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const RING = "#f08c00", LINE = "#d5dae2", INK = "#1f2937", SOFT = "#6b7280"
const text = (x: number, y: number, s: string, size = 15, color = INK, weight = 400) => `<text x="${x}" y="${y}" font-family="-apple-system,Segoe UI,Roboto,sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`
const ring = (x: number, y: number, r = 21) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${RING}" stroke-width="4"/>`
const puzzle = (x: number, y: number) => `<path transform="translate(${x - 12} ${y - 12})" d="M19 11V7a1 1 0 0 0-1-1h-4V5a2 2 0 1 0-4 0v1H6a1 1 0 0 0-1 1v4h1a2 2 0 1 1 0 4H5v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4h1a2 2 0 1 0 0-4z" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
const claude = (x: number, y: number) => `<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="#d97757"/>`
const chrome = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#34a853"/><path d="M${x} ${y}L${x - r * 0.87} ${y - r / 2}A${r} ${r} 0 0 1 ${x + r * 0.87} ${y - r / 2}Z" fill="#ea4335"/><path d="M${x} ${y}L${x + r * 0.87} ${y - r / 2}A${r} ${r} 0 0 1 ${x} ${y + r}Z" fill="#fbbc05"/><circle cx="${x}" cy="${y}" r="${r * 0.46}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.36}" fill="#4285f4"/>`
const card = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#fff" stroke="${LINE}" stroke-width="1.5"/>`

export type DrawWords = { tab: string; extensions: string; profile: string; signIn: string; signedAs: string; allow: string; asks: string }

function inside(n: number, w: DrawWords, account: string): string {
  const bar = (body: string) => `<rect width="480" height="196" fill="#fff"/><rect width="480" height="42" fill="#dfe3ea"/><path d="M14 42V20a8 8 0 0 1 8-8h140a8 8 0 0 1 8 8v22z" fill="#fff"/>${text(34, 32, w.tab)}<rect x="54" y="54" width="282" height="28" rx="14" fill="#eceff4"/><circle cx="436" cy="68" r="13" fill="#7c5cff"/>${body}`
  if (n === 1) return `<rect width="480" height="196" fill="#e7ecf4"/><rect x="92" y="96" width="296" height="72" rx="20" fill="#ffffff" fill-opacity=".85"/>${[126, 296, 354].map((x) => `<rect x="${x - 20}" y="112" width="40" height="40" rx="10" fill="#c9d2df"/>`).join("")}${ring(212, 132, 31)}${chrome(212, 132, 21)}${text(178, 78, "Google Chrome", 16, INK, 600)}`
  if (n === 2) return bar(`${ring(436, 68)}<circle cx="436" cy="68" r="13" fill="#7c5cff"/>${card(250, 98, 208, 70)}<circle cx="278" cy="133" r="14" fill="#7c5cff"/>${text(302, 139, w.profile, 16, INK, 600)}`)
  if (n === 3) return bar(`${ring(386, 68)}${puzzle(386, 68)}${card(250, 98, 208, 82)}${text(268, 122, w.extensions, 13, SOFT)}${claude(268, 138)}${text(302, 155, "Claude", 16, INK, 600)}`)
  if (n === 4) return bar(`${puzzle(386, 68)}${card(238, 98, 220, 84)}${claude(254, 112)}${text(286, 129, "Claude", 16, INK, 600)}${text(254, 164, account || w.signedAs, 14, account ? INK : SOFT)}<rect x="244" y="144" width="208" height="30" rx="8" fill="none" stroke="${RING}" stroke-width="3.5"/>`)
  return bar(`${card(120, 94, 338, 88)}${claude(138, 108)}${text(170, 125, w.asks, 15, INK, 600)}<rect x="330" y="140" width="112" height="32" rx="9" fill="#2563eb"/>${text(346, 161, w.allow, 14, "#fff", 600)}<rect x="324" y="134" width="124" height="44" rx="12" fill="none" stroke="${RING}" stroke-width="3.5"/>`)
}

/** The picture of step `n` (1–5) as an address an `<img>` takes. */
export const drawing = (n: number, w: DrawWords, account = "") => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 226" width="480" height="226"><rect width="480" height="226" fill="#fff"/>${inside(n, w, account)}</svg>`)}`
