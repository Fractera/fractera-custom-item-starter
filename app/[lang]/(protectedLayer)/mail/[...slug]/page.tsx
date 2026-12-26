import { childRoute } from '@/lib/branch-page'
import { mailWords } from '../_libs/words.i18n'
import { topicScreen, WIDGETS } from '../_widgets'

// A child of the branch «mail» (core step 1015, part 1): one page for every folder of ../_pages/<slug>/, and one topic — /mail/topics/<id>, an address with no folder: the topics are the person's own.
const TOPIC = /^topics\/([A-Za-z0-9_-]{1,64})$/
const route = childRoute({
  segments: ['(protectedLayer)', 'mail'], subPath: '/mail', widgets: WIDGETS,
  virtual: (slug, lang) => { const id = TOPIC.exec(slug)?.[1]; return id ? { title: mailWords(lang).topics.title, draw: () => topicScreen(lang, id) } : null },
})

export const revalidate = 30
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
