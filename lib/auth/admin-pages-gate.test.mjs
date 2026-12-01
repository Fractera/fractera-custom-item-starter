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
]
let n = 0
for (const [input, want, name] of cases) {
  assert.equal(d(input), want, name)
  console.log(`ok — ${name}`)
  n++
}
console.log(`===ADMIN_PAGES_GATE_OK=== ${n} samples`)
