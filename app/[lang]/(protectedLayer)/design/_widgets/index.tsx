import type { ReactNode } from 'react'
import type { VirtualScreen } from '@/lib/branch-page'
import { Widget as Hub } from './dynamic/widget-dynamic-design-hub'
import { Widget as Skills } from './dynamic/widget-dynamic-design-skills'
import { Widget as Site } from './dynamic/widget-dynamic-design-site'
import { prototypeScreen } from './dynamic/widget-dynamic-design-site/prototype-screen'
import { Widget as Projects } from './dynamic/widget-dynamic-design-projects'
import { fileScreen } from './dynamic/widget-dynamic-design-projects/file-screens'

// ВИДЖЕТЫ ВЕТКИ «design» — мастерская дизайна элемента (шаг ядра 950-3; экраны S2–S6 Рома утвердил на карточке 511fdbc0). Страница ветки
// называет виджет в своей последовательности `body`; ищется он только здесь. Каждый спрашивает дверь ветки `api/studio` после гидратации.
export const WIDGETS: Record<string, (lang: string) => ReactNode> = {
  // S2: два маршрута — облик собственного сайта и дизайны проектов (Рома 530)
  'widget-dynamic-design-hub': (lang) => <Hub lang={lang} />,
  // S3, S4: библиотека по десять, звёздочка слева, «Сайт» справа, «N из 5» и тосты (Рома 506)
  'widget-dynamic-design-skills': (lang) => <Skills lang={lang} />,
  // S5: открытый заход облика — прототипы по одному, чемпион первым; прошлые заходы
  'widget-dynamic-design-site': (lang) => <Site lang={lang} />,
  // дизайны проектов — файлы проектов с заходами; заход файла и его прототип — экраны без папки (950-8)
  'widget-dynamic-design-projects': (lang) => <Projects lang={lang} />,
}

/** Экраны без своей папки — один прототип облика (`/design/site/<id>`, S6), заход файла проекта (`/design/projects/<file>`) и его
 *  прототип (`/design/projects/<file>/<id>`, 950-8); настоящая папка сильнее. */
export const VIRTUAL = (slug: string, lang: string): VirtualScreen | null => prototypeScreen(slug, lang) ?? fileScreen(slug, lang)
