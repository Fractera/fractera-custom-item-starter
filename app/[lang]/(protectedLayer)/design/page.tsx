import { rootPage } from '@/lib/branch-page'
import { WIDGETS } from './_widgets'

// Корень ветки «design» — /<lang>/design, мастерская дизайна элемента (шаг ядра 950-2): два маршрута — облик собственного сайта и дизайны
// проектов. Слова — ./_data; дети — ./_pages/<slug>/ и экраны заходов без папки, их рисует ./[...slug]; виджеты — ./_widgets.
const page = rootPage({ segments: ['(protectedLayer)', 'design'], subPath: '/design', widgets: WIDGETS })

export const revalidate = 30 // one person reads it — as the Mini App (core step 824)
export const generateMetadata = page.generateMetadata
export default page.Page
