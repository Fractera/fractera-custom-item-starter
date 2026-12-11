import { AccessGate } from "@/components/auth/access-gate.client"
import { accessGateUi } from "@/components/auth/access-gate.i18n"
import { appDialogUi } from "@/components/dialog/app-dialog.i18n"
import { PROTECTED_GROUP_ROLES } from "@/lib/roles"

// ЗАМОК ВЕТКИ «ПРОТОТИПЫ ДИЗАЙНА» (узел, шаг 711-4): прототипы видят до выбора облика, посетитель — никогда. Ветка закрыта от поиска
// макетом `(protectedLayer)` (robots: noindex). 950-2 (ядро; Рома, Telegram 531): роли раздела управления — архитектор и свой админ
// элемента, как у мастерской `design/`, из которой прототип открывают (✗ до 950-2 — только архитектор: админ отдельного приложения
// упирался в «нет доступа»); замок на краю — `proxy.ts`, `ELEMENT_ADMIN_BRANCHES`.
const ROLES = PROTECTED_GROUP_ROLES.admin

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params
  return (
    <AccessGate roles={ROLES} lang={lang} ui={accessGateUi(lang)} dialogUi={appDialogUi(lang)}>
      {children}
    </AccessGate>
  )
}
