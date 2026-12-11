import { childRoute } from '@/lib/branch-page'
import { VIRTUAL, WIDGETS } from '../_widgets'

// Ребёнок ветки «design» — мастерская дизайна элемента (шаг ядра 950-2): одна страница на все папки ../_pages/<slug>/ и на экраны заходов и
// прототипов без папки (`virtual`: их адреса делают сами данные заходов — папка на каждый была бы второй копией prototypes/_pages).
const route = childRoute({ segments: ['(protectedLayer)', 'design'], subPath: '/design', widgets: WIDGETS, virtual: VIRTUAL })

export const revalidate = 30
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
