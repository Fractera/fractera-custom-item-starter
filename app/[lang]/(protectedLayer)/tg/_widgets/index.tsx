import type { ReactNode } from 'react'
import { Widget as Projects } from './dynamic/widget-dynamic-tg-projects'
import { projectScreen } from './dynamic/widget-dynamic-tg-projects/screens'
import { projectsUi } from './dynamic/widget-dynamic-tg-projects/ui.i18n'
import { Widget as Day } from './dynamic/widget-dynamic-tg-day'
import { Widget as Build } from './dynamic/widget-dynamic-tg-build'
import { Widget as Geo } from './dynamic/widget-dynamic-tg-geo'
import { Widget as Keys } from './dynamic/widget-dynamic-tg-keys'
import { Widget as Mail } from './dynamic/widget-dynamic-tg-mail'
import { Widget as Maps } from './dynamic/widget-dynamic-tg-maps'
import { Widget as Waits } from './dynamic/widget-dynamic-tg-waits'
import { Widget as Github } from './dynamic/widget-dynamic-tg-github'
import { Widget as Deploy } from './dynamic/widget-dynamic-tg-deploy'
import { Widget as Domain } from './dynamic/widget-dynamic-tg-domain'
import { quizScreen } from './dynamic/widget-dynamic-tg-build/screens'
import { askScreen } from './dynamic/widget-dynamic-tg-ask/screens'
import { choiceScreen } from './dynamic/widget-dynamic-tg-choice/screens'
import { dayAskScreen } from './dynamic/widget-dynamic-tg-day-ask/screens'
import { placeNewScreen } from './dynamic/widget-dynamic-tg-place-new/screens'
import { placesScreen } from './dynamic/widget-dynamic-tg-places/screens'
import { roadScreen } from './dynamic/widget-dynamic-tg-road/screens'
import { Widget as Cron } from './static/widget-static-tg-cron'
import { Widget as Bots } from './static/widget-static-tg-bots'
import { Widget as Apps } from './static/widget-static-tg-apps'
import { Widget as Home } from './static/widget-static-tg-home'
import { Widget as Settings } from './static/widget-static-tg-settings'
import { Widget as Start } from './static/widget-static-tg-start'

// ВИДЖЕТЫ ВЕТКИ «tg» — Mini App элемента в Telegram (шаг узла 821). Страница ветки называет виджет в своей последовательности `body`;
// ищется он только здесь. Удалили ветку — список ушёл вместе с ней.
export const WIDGETS: Record<string, (lang: string) => ReactNode> = {
  // 821: главная — сегодня из календаря, агент (ядро — после его сборки), четыре раздела.
  'widget-static-tg-home': (lang) => <Home lang={lang} />,
  // 821: «Проекты» — четыре раздела, 46 направлений (_data/projects.json), сортировка по страницам сайта и задачам Cron.
  'widget-dynamic-tg-projects': (lang) => <Projects lang={lang} />,
  // 910-7 (Roma, Telegram 3488): «Строительство» — the chat about building, the tabs «Квиз» (852-7: development-docs/product/quiz.json) and
  // «Реверс-инжиниринг» (the studies of study/), the repository.
  'widget-dynamic-tg-build': (lang) => <Build lang={lang} />,
  // 821: «Cron» — общий календарь всех проектов (data/cron.json).
  'widget-static-tg-cron': (lang) => <Cron lang={lang} />,
  // 918 (Roma, Telegram 4103, the mock approved in 4113): «Geo» — the reminders by place around the person, in four circles.
  'widget-dynamic-tg-geo': (lang) => <Geo lang={lang} />,
  // 927 (core; Roma, Telegram 4483): «Ключи» — the third-party keys this element declares, each into the core's secure form.
  'widget-dynamic-tg-keys': (lang) => <Keys lang={lang} />,
  // core step 1011-7 (Roma, 2026-12-24, Telegram 4167, 4337): «Почта» — the box letters go from; the box itself lives in the node's mail element.
  'widget-dynamic-tg-mail': (lang) => <Mail lang={lang} />,
  // core step 996 (Roma, 2026-12-22, Telegram 3675, 3703, 3722): «Карты» — the street maps of the areas the person chose; the engine keeps them.
  'widget-dynamic-tg-maps': (lang) => <Maps lang={lang} />,
  // 929 (core; Roma, Telegram 4517; mocks approved b9a43714): GitHub and «Развёртывание» of «Строительство».
  'widget-dynamic-tg-github': (lang) => <Github lang={lang} />,
  'widget-dynamic-tg-deploy': (lang) => <Deploy lang={lang} />,
  // 951-4 (core; Roma, Telegram 623): «Домен» — a readable name and a domain of the node's list.
  'widget-dynamic-tg-domain': (lang) => <Domain lang={lang} />,
  // 951 (Roma, Telegram 580–608): «Элемент» is gone — «Telegram-боты» and the three kinds of the element's apps took its place.
  'widget-static-tg-bots': (lang) => <Bots lang={lang} />,
  'widget-static-tg-apps-telegram': (lang) => <Apps kind="telegram" lang={lang} />,
  'widget-static-tg-apps-android': (lang) => <Apps kind="android" lang={lang} />,
  'widget-static-tg-apps-ios': (lang) => <Apps kind="ios" lang={lang} />,
  // 987-0 (Roma, Telegram 2580): «Сегодня» of the home — «План», «Дела», «Карта дня». 1006-4: the first two on the person's real day; the talk's
  // words are given here — no widget reads another's. «Карта дня» says «Скоро появится» until step 1006-6.
  'widget-dynamic-tg-plan': (lang) => <Day lang={lang} talk={projectsUi(lang).tree.chat} which="plan" />,
  'widget-dynamic-tg-deeds': (lang) => <Day lang={lang} talk={projectsUi(lang).tree.chat} which="deeds" />,
  'widget-dynamic-tg-day-map': (lang) => <Day lang={lang} talk={projectsUi(lang).tree.chat} which="map" />,
  // core step 1015 (the agreed screen 3; Roma, 2026-12-26, Telegram 4776): «Ждут вас» — the matters and the letters that wait for a decision, opened by the home's card.
  'widget-dynamic-tg-waits': (lang) => <Waits lang={lang} />,
  // 821: «Настройки» — инструкция, владелец, проект, навыки, подписки, MCP.
  'widget-static-tg-settings': (lang) => <Settings lang={lang} />,
  // 840-4: «Как начать» — the first text of the Mini App, always reachable from the drawer.
  'widget-static-tg-start': (lang) => <Start lang={lang} />,
}

/** 821: экраны каталога без своей папки — раздел, направление, пункт (`/tg/projects/<…>`); настоящая папка сильнее.
 *  852-6: узлы квиза `/tg/quiz/1/2` и его версии `/tg/quiz/v3` — адреса делает само дерево; сам квиз — вкладка «Строительства» (910-7). */
/** 972-2: a matter's start choice `/tg/choice/<id>` — the one-message window its «— уточнить» button opens.
 *  1009: what the day asks — `/tg/day/<id>`, the window of the hours that fit. 1011-6: what the planner asks — `/tg/ask/<id>`. */
export const VIRTUAL = (slug: string, lang: string) => quizScreen(slug, lang) ?? choiceScreen(slug, lang) ?? dayAskScreen(slug, lang) ?? askScreen(slug, lang) ?? placeNewScreen(slug, lang) ?? placesScreen(slug, lang) ?? roadScreen(slug, lang) ?? projectScreen(slug, lang)
