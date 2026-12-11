import type { ReactNode } from 'react'
import type { VirtualScreen } from '@/lib/branch-page'

// ВИДЖЕТЫ ВЕТКИ «design» — мастерская дизайна элемента (шаг ядра 950). Страница ветки называет виджет в своей последовательности `body`;
// ищется он только здесь. Экраны мастерской (950-3) встают сюда: главная с двумя маршрутами, облик сайта, дизайны проектов, библиотека.
export const WIDGETS: Record<string, (lang: string) => ReactNode> = {}

/** Экраны без своей папки — заход и прототип (`/design/site/<set>`, `/design/site/<set>/<prototype>`); настоящая папка сильнее. */
export const VIRTUAL = (_slug: string, _lang: string): VirtualScreen | null => null
