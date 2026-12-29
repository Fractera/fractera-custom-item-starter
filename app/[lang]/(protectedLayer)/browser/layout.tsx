import { TgGoing } from "@/components/tg/tg-going.client"
import { AccessGate } from "@/components/auth/access-gate.client"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"
import { accessGateUi } from "@/components/auth/access-gate.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { PageClock } from "@/components/shell/page-clock"
import { TgBridge } from "@/components/tg/tg-bridge.client"

// The lock of the branch «browser» — the node's browser seen from this element (core step 1012-2; Roma, 2026-12-25, Telegram 4615: a branch of its
// own beside `tg/` and `design/`; 4664: inside Telegram, never a page of a site). The admin category, as the Mini App it opens from; the lock itself is
// the edge (`proxy.ts`) and the door `api/browser`. `data-tg-app` — the Mini App's surfaces, no site chrome; Back from its home leads to the Mini App.
export default async function Layout(
  { children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> },
) {
  const { lang } = await params
  return (
    <AccessGate roles={PROTECTED_GROUP_ROLES.admin} lang={lang} ui={accessGateUi(lang)} dialogUi={appDialogUi(lang)}>
      <div data-block="browser-app" data-tg-app="" className="min-h-dvh bg-[var(--tg-page)] text-foreground">
        <PageClock lang={lang} />
        <TgBridge home={`/${lang}/browser`} top={`/${lang}/tg`} />
        <div data-block="browser-column" className="mx-auto w-full max-w-xl"><TgGoing>{children}</TgGoing></div>
      </div>
    </AccessGate>
  )
}
