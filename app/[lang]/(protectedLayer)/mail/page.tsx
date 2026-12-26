import { rootPage } from '@/lib/branch-page'
import { WIDGETS } from './_widgets'

// The root of the branch «mail» — /<lang>/mail, «Почта за сегодня» (core step 1015, part 1). Words — ./_data; children — ./_pages/<slug>/.
const page = rootPage({ segments: ['(protectedLayer)', 'mail'], subPath: '/mail', widgets: WIDGETS })

export const revalidate = 30 // one person reads it — as the Mini App (core step 824)
export const generateMetadata = page.generateMetadata
export default page.Page
