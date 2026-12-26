import { childRoute } from '@/lib/branch-page'
import { mailWords } from '../_libs/words.i18n'
import { rulesWords } from '../_libs/rules.i18n'
import { groupScreen, topicScreen, WIDGETS } from '../_widgets'

// A child of the branch «mail» (core step 1015, part 1): one page for every folder of ../_pages/<slug>/, and one topic — /mail/topics/<id>, an address with no folder: the topics are the person's own.
// and one group of letters — /mail/groups/<rule>, opened from its card in the chat.
const GROUP = /^groups\/([A-Za-z0-9_-]{1,64})$/
const TOPIC = /^topics\/([A-Za-z0-9_-]{1,64})$/
const route = childRoute({
  segments: ['(protectedLayer)', 'mail'], subPath: '/mail', widgets: WIDGETS,
  virtual: (slug, lang) => { const id = TOPIC.exec(slug)?.[1], group = GROUP.exec(slug)?.[1]; return group ? { title: rulesWords(lang).title, draw: () => groupScreen(lang, group) } : id ? { title: mailWords(lang).topics.title, draw: () => topicScreen(lang, id) } : null },
})

export const revalidate = 30
export const dynamicParams = true
export const generateStaticParams = route.generateStaticParams
export const generateMetadata = route.generateMetadata
export default route.Page
