import { execFile } from "node:child_process"
import { join } from "node:path"
import { promisify } from "node:util"
import { ownSiteUrl } from "../../own-site"
import { elementDir } from "../due"
import { noticeCore } from "../notice"
// a plain module shared with its test (lib/cron/starter-letter.test.mjs), like ../occurs.mjs
import { starterInterest, starterLetter, stubStillThere } from "../starter-letter.mjs"
import { personLang, sendToOwner, token } from "../telegram"

// EVENT «THE STARTER-PAGE LETTER» (core step 923; the owner of the node, 2026-12-07, Telegram 4393, 4398 and his «Да», card 4204a90f).
// Seeded once, 15 minutes after this element's first start (`OWN-SERVICE-PROPS/CRON.json` → `seed`, `afterHours: 0.25`), no model:
// the stub still stands → the letter (`../starter-letter.mjs`) goes to this element's own bot, or — no bot yet — through the core's
// notice door into the node's main chat; then one interest goes into this element's proactivity (`npm run interests -- add`), and from
// there on only proactivity speaks of it. The stub already replaced → nothing is sent: the person has built their own page.

const run = promisify(execFile)

export default async function starterPageLetter(): Promise<{ ok: boolean; detail: string }> {
  const dir = elementDir()
  if (!stubStillThere(dir)) return { ok: true, detail: "the starter page is already replaced — no letter" }
  const ownBot = !!token()
  const lang = ownBot ? personLang() : (process.env.NEXT_PUBLIC_DEFAULT_LOCALE?.trim().toLowerCase().startsWith("ru") ? "ru" : personLang())
  const text = starterLetter(lang, new Date(), ownSiteUrl() ?? "")
  const sent = ownBot ? await sendToOwner(text) : await noticeCore(text)
  if (!sent.ok) return { ok: false, detail: `letter not sent: ${sent.detail}` }
  const i = starterInterest(lang)
  try {
    await run(process.execPath, [join(dir, "scripts", "interests.mjs"), "add", i.key, "--said", i.said, "--also", i.also], { cwd: dir, timeout: 15_000 })
    return { ok: true, detail: `letter sent (${ownBot ? "own bot" : "main chat"}); interest «${i.key}» kept` }
  } catch (err) {
    return { ok: true, detail: `letter sent; the interest was not kept: ${err instanceof Error ? err.message.slice(0, 200) : err}` }
  }
}
