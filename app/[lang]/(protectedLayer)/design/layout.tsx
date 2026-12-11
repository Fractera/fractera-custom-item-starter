import { AccessGate } from "@/components/auth/access-gate.client"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"
import { accessGateUi } from "@/components/auth/access-gate.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"

// Замок ветки «design» — мастерская дизайна элемента (шаг ядра 950-2; Рома, Telegram 531: «нужно ли … создать соответствующую вкладку
// прототипа дизайна?»). Роли раздела управления (lib/roles.ts → PROTECTED_GROUP_ROLES.admin): архитектор и свой админ элемента — те же,
// что у Mini App, из которого её открывают. Здесь вывеска; замок — ворота страниц в proxy.ts и дверь `api/studio`, которая спрашивает роль
// сама. `data-tg-app` прячет шапку, подвал и меню сайта и даёт поверхности Mini App (styles/globals.css): внутри Telegram мастерская
// выглядит как его экран, на компьютере — как инструмент в одну колонку.
export default async function Layout(
  { children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> },
) {
  const { lang } = await params
  return (
    <AccessGate roles={PROTECTED_GROUP_ROLES.admin} lang={lang} ui={accessGateUi(lang)} dialogUi={appDialogUi(lang)}>
      <div data-block="design-app" data-tg-app="" className="min-h-dvh bg-[var(--tg-page)] text-foreground">
        <div data-block="design-column" className="mx-auto w-full max-w-xl">{children}</div>
      </div>
    </AccessGate>
  )
}
