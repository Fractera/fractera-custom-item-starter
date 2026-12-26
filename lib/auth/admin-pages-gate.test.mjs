// Samples of the management pages gate's decision (zkya7 step 2). Run: npm run test:admin-pages-gate
import assert from "node:assert/strict"
import { decideAdminPage as d } from "./admin-pages-gate.mjs"

const cases = [
  // the defect of 2026-12-01: a session without the role inside Telegram must try the launch, not land on «no access»
  [{ branch: "tg", hasSession: true, hasRole: false, tgParam: null }, "tg-open", "tg: session without the role → Telegram launch"],
  // negatives: an ordinary browser with no launch data is still refused / still sent to the form
  [{ branch: "tg", hasSession: true, hasRole: false, tgParam: "none" }, "no-access", "tg=none: session without the role → no access"],
  [{ branch: "tg", hasSession: false, hasRole: false, tgParam: "none" }, "sign-in", "tg=none: guest → sign-in form"],
  [{ branch: "tg", hasSession: false, hasRole: false, tgParam: null }, "tg-open", "tg: guest → Telegram launch (as before)"],
  [{ branch: "admin", hasSession: true, hasRole: false, tgParam: null }, "no-access", "admin: session without the role → no access (unchanged)"],
  [{ branch: "admin", hasSession: false, hasRole: false, tgParam: null }, "sign-in", "admin: guest → sign-in form (unchanged)"],
  [{ branch: "tg", hasSession: true, hasRole: true, tgParam: null }, "pass", "tg: the role → pass"],
  // 950-2: the design studio opens inside Telegram like the Mini App; outside Telegram it is refused or sent to the form like admin
  [{ branch: "design", hasSession: true, hasRole: false, tgParam: null }, "tg-open", "design: session without the role inside Telegram → Telegram launch"],
  [{ branch: "design", hasSession: true, hasRole: false, tgParam: "none" }, "no-access", "design: tg=none, session without the role → no access"],
  [{ branch: "design", hasSession: false, hasRole: false, tgParam: "none" }, "sign-in", "design: tg=none, guest → sign-in form"],
  [{ branch: "design", hasSession: true, hasRole: true, tgParam: null }, "pass", "design: the role → pass"],
  [{ branch: "browser", hasSession: false, hasRole: false, tgParam: null }, "tg-open", "browser: opened from Telegram without a session → Telegram launch (1012-2)"],
  [{ branch: "browser", hasSession: true, hasRole: false, tgParam: "none" }, "no-access", "browser: an ordinary browser, no role → no access"],
  [{ branch: "mail", hasSession: false, hasRole: false, tgParam: null }, "tg-open", "mail: opened from Telegram without a session → Telegram launch (1015)"],
  [{ branch: "mail", hasSession: true, hasRole: false, tgParam: "none" }, "no-access", "mail: an ordinary browser, no role → no access"],
  [{ branch: "prototypes", hasSession: true, hasRole: false, tgParam: null }, "no-access", "prototypes: session without the role → no access (no launch there)"],
]
let n = 0
for (const [input, want, name] of cases) {
  assert.equal(d(input), want, name)
  console.log(`ok — ${name}`)
  n++
}
console.log(`===ADMIN_PAGES_GATE_OK=== ${n} samples`)
