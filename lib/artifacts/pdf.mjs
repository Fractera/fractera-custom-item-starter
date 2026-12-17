// THE NAME AND THE KEEPING OF AN ARTIFACT'S PDF (node step 976; Roma, Telegram 1538, 1551) — pure. The sheet is printed by the node's
// printer (the core's door /api/node/print) and kept beside this element's data until the words or the picture of the artifact change.

/** When the look of the sheet itself changes (the printer, the page's template), this number rises and every kept sheet is printed anew.
 *  2 — white paper and dark ink, pictures kept, no site header or footer (Roma, 2026-12-17, Telegram 2054, 2055: the sheet goes to a
 *  printer; the core's scripts/print.mjs holds the rule). */
export const PDF_LOOK = 2

/** The file a visitor saves: an ASCII name for old programs, the title's own words for the rest (RFC 6266, RFC 5987). */
export function pdfFileName({ id, title }) {
  const words = String(title ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || String(id)
  return { ascii: `artifact-${id}.pdf`, utf8: encodeURIComponent(`${words}.pdf`) }
}

/** The kept sheet's file: a new one when the words (`updatedAt`) or the picture (`cardAt`) change. */
export const pdfKeep = ({ id, updatedAt, cardAt }) => `${id}-${updatedAt}-${cardAt}-${PDF_LOOK}.pdf`
