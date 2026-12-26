// The decision of the element's management pages gate (`proxy.ts`, «ворота страниц управления элементом», node step 778) as a plain
// function, so it is proven without a server (`npm run test:admin-pages-gate`).
//
// zkya7 step 2 (the architect, 2026-12-01, Telegram 2726: the bench first, the template follows): inside Telegram the person may
// already hold a sign-in of the node under an account without the role. Before, that session was sent to «no access» at once and the
// Mini App's own way in — Telegram's signed launch traded for this element's ticket (`/api/tg/open`), read first by `getSession` —
// was never tried. Now the `tg` branch tries the launch first; only an ordinary browser (`tg=none` — no launch data) is refused.
//
// Returns: "pass" · "tg-open" (try Telegram's launch) · "no-access" (signed in, no role) · "sign-in" (the sign-in form).
export function decideAdminPage({ branch, hasSession, hasRole, tgParam }) {
  if (hasRole) return "pass"
  // 950-2, 1012-2, 1015: the design studio, the browser and the mail open from the Mini App inside Telegram — the same launch, never a sign-in form there
  if (["tg", "design", "browser", "mail"].includes(branch) && tgParam !== "none") return "tg-open"
  return hasSession ? "no-access" : "sign-in"
}
