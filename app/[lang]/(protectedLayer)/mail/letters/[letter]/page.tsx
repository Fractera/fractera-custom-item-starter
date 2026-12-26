import { letterRoute } from '../../_components/letter-page'

// Any letter of the branch «mail» by its id — one template for every record (core step 1015); what it is — ../../_components/letter-page.tsx.
const route = letterRoute()

export const revalidate = 300
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
