import { childRoute } from '@/lib/branch-page'
import { virtualScreen, WIDGETS } from '../_widgets'

// A child of the branch «mail» (core step 1015, part 1): one page for every folder of ../_pages/<slug>/, one group of letters and one topic — addresses with no folder.
const route = childRoute({ segments: ['(protectedLayer)', 'mail'], subPath: '/mail', widgets: WIDGETS, virtual: virtualScreen })

export const revalidate = 30
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
