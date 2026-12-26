// @local — «Ждут вас» (core step 1015, the agreed screen 3; Roma, 2026-12-26, Telegram 4776): the feed behind the home's card — whatever waits for the person's decision, from their matters and their mail. The server's half: the words,
// the drawn icons of the groups and the first question, which leaves with the first frame; the rows are the island's.
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgIcon } from "@/components/tg/tg-list"
import { earlyStart } from "@/lib/early-door.mjs"
import { groupsBySlug } from "../../../_libs/projects"
import { WaitsFeedLazy } from "./lazy.client"
import { waitsUi } from "./ui.i18n"

export function Widget({ lang }: { lang: string }) {
  const ui = waitsUi(lang), names = [...new Set([...groupsBySlug(lang).values()].map((g) => g.icon))]
  return (
    <div className="flex flex-col gap-4 pb-10" data-app-column="" data-block="tg-waits" data-tg-head="">
      <script dangerouslySetInnerHTML={{ __html: earlyStart([{ url: `/${lang}/tg/api/waits` }]) }} />
      <TgBranchHead back={{ href: `/${lang}/tg`, label: ui.home }} line="" plain title={ui.title} />
      <WaitsFeedLazy icons={Object.fromEntries(names.map((n) => [n, <TgIcon key={n} name={n} />]))} lang={lang} ui={ui} />
    </div>
  )
}
