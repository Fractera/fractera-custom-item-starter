import { childRoute } from '@/lib/branch-page'
import { WIDGETS } from '../_widgets'

// A child of the branch «browser» (core step 1012-2): one page for every folder of ../_pages/<slug>/.
const route = childRoute({ segments: ['(protectedLayer)', 'browser'], subPath: '/browser', widgets: WIDGETS })

export const revalidate = 30
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
