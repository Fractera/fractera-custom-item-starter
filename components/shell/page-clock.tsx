// @part page-clock — whose hours a page shows (core step 1036-5; Roma, 2026-12-29, Telegram 5894): printed by the layouts of the Mini App, the mail, the browser and the admin's pages before their first widget, so the questions a
// screen asks with its first frame count their day by it too. On every such page their own phone is asked whether it has come from elsewhere (`PhoneArrival`, core step 1036-6). A page of other people — a site's visitor, a customer's account — does not print it: they see their own hours.
import { PhoneArrival } from "@/_tools/tool-person-clock/client/device.client"
import { ClockKeeper } from "@/lib/clock.client"
import { clockScript, pageClock } from "@/lib/clock-page.mjs"

export function PageClock({ lang }: { lang: string }) {
  const told = pageClock(), door = `/${lang}/tg/api/clock`
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: clockScript(told) }} />
      <ClockKeeper door={door} told={told} />
      <PhoneArrival door={door} />
    </>
  )
}
