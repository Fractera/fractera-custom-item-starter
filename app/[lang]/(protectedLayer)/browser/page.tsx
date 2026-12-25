import { rootPage } from '@/lib/branch-page'
import { WIDGETS } from './_widgets'

// The root of the branch «browser» — /<lang>/browser, «Работа в браузере» (core step 1012-2). Words — ./_data; children — ./_pages/<slug>/.
const page = rootPage({ segments: ['(protectedLayer)', 'browser'], subPath: '/browser', widgets: WIDGETS })

export const revalidate = 30 // one person reads it — as the Mini App (core step 824)
export const generateMetadata = page.generateMetadata
export default page.Page
