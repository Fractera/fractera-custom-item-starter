import type { ReactNode } from 'react'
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

/** One topic: an address of the person's own topics, with no folder of its own (`[...slug]/page.tsx`). */
export const groupScreen = (lang: string, id: string): ReactNode => <Group lang={lang} rule={id} />

export const topicScreen = (lang: string, id: string): ReactNode => <Topics lang={lang} topic={id} />
