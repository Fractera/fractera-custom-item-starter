import { TgGoing } from "@/components/tg/tg-going.client"
import { AccessGate } from "@/components/auth/access-gate.client"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"
import { accessGateUi } from "@/components/auth/access-gate.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { PageClock } from "@/components/shell/page-clock"
import { TgBridge } from "@/components/tg/tg-bridge.client"

// The lock of the branch «mail» — the person's own mail seen from this element (core step 1015, part 1; Roma, 2026-12-26, Telegram 4776): a branch of its own beside `browser/` and `tg/`, open inside Telegram.
// The admin category, as the Mini App it opens from; the lock itself is the edge (`proxy.ts`) and the doors `api/`. `data-tg-app` — the Mini App's surfaces, no site chrome.
export default async function Layout(
  { children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> },
) {
  const { lang } = await params
  return (
    <AccessGate roles={PROTECTED_GROUP_ROLES.admin} lang={lang} ui={accessGateUi(lang)} dialogUi={appDialogUi(lang)}>
      <div data-block="mail-app" data-tg-app="" className="min-h-dvh bg-[var(--tg-page)] text-foreground">
        <PageClock lang={lang} />
        <TgBridge home={`/${lang}/mail`} top={`/${lang}/tg`} under={UNDER} />
        <div data-block="mail-column" className="mx-auto w-full max-w-xl"><TgGoing>{children}</TgGoing></div>
      </div>
    </AccessGate>
  )
}

/** Where Telegram's Back leads from a screen that opens from another one, as the menu's `rows` say it for `tg/`. */
const UNDER = { closed: "box", mode: "box", letters: "/", connect: ".." }
