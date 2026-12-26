import type { ReactNode } from 'react'
import { rulesWords } from '../_libs/rules.i18n'
import { mailWords } from '../_libs/words.i18n'
import { Widget as Box } from './dynamic/widget-dynamic-mail-box'
import { Widget as Closed } from './dynamic/widget-dynamic-mail-closed'
import { Widget as Connect } from './dynamic/widget-dynamic-mail-connect'
import { Widget as Day } from './dynamic/widget-dynamic-mail-day'
import { Widget as Group } from './dynamic/widget-dynamic-mail-group'
import { Widget as Mode } from './dynamic/widget-dynamic-mail-mode'
import { Widget as Rules } from './dynamic/widget-dynamic-mail-rules'
import { Widget as Topics } from './dynamic/widget-dynamic-mail-topics'
import { Widget as Why } from './dynamic/widget-dynamic-mail-why'

// THE WIDGETS OF THE BRANCH «mail» (core step 1015; the screens by their numbers in «Почта вашего узла»). Each asks the branch's door `api/mail` after its first frame.
export const WIDGETS: Record<string, (lang: string) => ReactNode> = {
  // 7, 8, 10: the letters of a day and the chat about them, the first check
  'widget-dynamic-mail-day': (lang) => <Day lang={lang} />,
  // 5, 6: what is allowed, the address, the way to the secure window
  'widget-dynamic-mail-connect': (lang) => <Connect lang={lang} />,
  // 22: the whole mail by topic
  'widget-dynamic-mail-topics': (lang) => <Topics lang={lang} />,
  // 46, 47, 48: the settings, whose letters are not read, the two modes
  'widget-dynamic-mail-box': (lang) => <Box lang={lang} />,
  'widget-dynamic-mail-closed': (lang) => <Closed lang={lang} />,
  'widget-dynamic-mail-mode': (lang) => <Mode lang={lang} />,
  // the rules: which letters go to which folder, with which label, and whether the chat hears of them (Roma, 4896, 4903)
  'widget-dynamic-mail-rules': (lang) => <Rules lang={lang} />,
  // 45: the exact reason why the mail is not read now
  'widget-dynamic-mail-why': (lang) => <Why lang={lang} />,
}

/** The addresses with no folder of their own (`[...slug]/page.tsx`): one group of letters — /mail/groups/<rule>, opened from its card in the chat — and one topic — /mail/topics/<id>, for the topics are the person's own. */
export function virtualScreen(slug: string, lang: string): { title: string; draw: () => ReactNode } | null {
  const [, kind, id] = /^(groups|topics)\/([A-Za-z0-9_-]{1,64})$/.exec(slug) ?? []
  if (kind === 'groups') return { title: rulesWords(lang).title, draw: () => <Group lang={lang} rule={id} /> }
  return kind ? { title: mailWords(lang).topics.title, draw: () => <Topics lang={lang} topic={id} /> } : null
}
