// Words of the widget «Квиз» of this element's Telegram Mini App (core step 852-7). `en` is the base, `ru` the translation; the
// dictionary is the server's — the screens pick one language and pass the dials island only the words it shows.
import type { GrowthState } from "../../../_libs/quiz"
import type { Plural } from "../../../_libs/words"

export type QuizUi = {
  title: string
  /** No approved revision yet. A version may be agreed and built meanwhile (871): the line says the WHOLE plan, never «a draft» */
  draft: string
  /** `{n}`, `{date}` */
  version: string
  empty: string
  emptyHint: string
  treeNone: string
  statBranches: string
  statDepth: string
  statQuestions: string
  statAnswers: string
  statOpen: string
  /** `{p}` — percent */
  done: string
  /** `{l}` — the level */
  level: string
  /** `{a}` by the person, `{g}` by the agent */
  split: string
  dials: { depth: string; depthHint: string; freedom: string; freedomHint: string; saved: string; failed: string; shallow: string }
  openTitle: string
  openNone: string
  more: Plural
  treeTitle: string
  versionsTitle: string
  versionsNone: string
  /** `{n}` — one revision */
  revision: string
  /** 871 — the product's versions; `{n}`, `{alive}`, `{total}` */
  growthTitle: string
  growthNone: string
  now: Record<GrowthState, string>
  states: Record<GrowthState, string>
  branches: string
  productTitle: string
  works: string
  ready: string
  proves: string
  noProofs: string
  effect: string
  productTree: string
  treeSigns: string
  lacks: string
  leaves: string
  was: string
  noVersion: string
  /** `{v}` */
  gone: string
  grows: string
  needs: string
  neededBy: string
  /** `{n}` — the line the bot writes from a version: the one being built or tried, and any other */
  testAsk: string
  productAsk: string
  marks: { answered: string; agent: string; open: string }
  question: string
  answer: string
  noAnswer: string
  children: string
  versionNote: string
  /** `{n}` — the line the bot writes when the person goes to the chat from a version */
  versionAsk: string
  openSite: string
  openSiteHint: string
  toChat: string
  toChatHint: string
  notFound: string
}

const en: QuizUi = {
  title: "Quiz",
  draft: "The whole plan is not approved yet",
  version: "Revision {n} · {date}",
  empty: "The product quiz has not started yet.",
  emptyHint: "Say in the chat: «start the product quiz» — the agent asks the level-1 modules first, then goes deeper level by level.",
  treeNone: "There is a draft of the quiz, but its tree has not started: no level-1 module yet. Say in the chat «continue the quiz as a tree» — the agent agrees the modules with you first.",
  statBranches: "branches",
  statDepth: "depth",
  statQuestions: "questions",
  statAnswers: "answers",
  statOpen: "open",
  done: "{p}% complete",
  level: "Level {l}",
  split: "{a} by you · {g} by the agent",
  dials: {
    depth: "Depth",
    depthHint: "How many levels the tree goes down. The agent says the volume and the price before going deeper.",
    freedom: "Automation",
    freedomHint: "The share of questions below level 1 the agent answers itself. Money, ownership, publication and secrets are always asked.",
    saved: "Saved — the agent reads it on its next turn",
    failed: "Not saved",
    shallow: "The tree already goes deeper than that",
  },
  openTitle: "Open questions",
  openNone: "Every question has an answer. Deeper is your word in the chat.",
  more: { one: "{n} more", other: "{n} more" },
  treeTitle: "The tree",
  versionsTitle: "Revisions of the quiz",
  versionsNone: "An approved quiz is kept here as a revision — say «approve the quiz» in the chat.",
  revision: "Revision {n}",
  growthTitle: "Versions of the product",
  growthNone: "The tree is not cut into versions yet. Say in the chat «cut the tree into versions»: the agent offers two or three small first versions, you pick one.",
  now: { done: "Version {n} works: the whole plan is reached", testing: "Version {n} is being tried", current: "Version {n} is being built", later: "Version {n} comes later" },
  states: { done: "works", testing: "being tried", current: "being built", later: "later" },
  branches: "{alive} of {total} branches",
  productTitle: "Version {n}",
  works: "Works on its own",
  ready: "Done when",
  proves: "Must prove",
  noProofs: "Not said yet what this version must prove.",
  effect: "What it changes",
  productTree: "What is in it",
  treeSigns: "+ new · ↑ grown",
  lacks: "Without for now",
  leaves: "Leave",
  was: "was",
  noVersion: "no version",
  gone: "gone from v{v}",
  grows: "How it grows",
  needs: "Cannot work without",
  neededBy: "Needed by",
  testAsk: "Version {n}: what did the test show?",
  productAsk: "Version {n}: what should change in it?",
  marks: { answered: "answered by you", agent: "filled by the agent", open: "open" },
  question: "Question",
  answer: "Answer",
  noAnswer: "No answer yet — answer it in the chat.",
  children: "Inside",
  versionNote: "An approved revision, read-only. Going back to it makes a new revision equal to it — say so in the chat.",
  versionAsk: "Go back to quiz revision {n}?",
  openSite: "Open in the browser",
  openSiteHint: "The same quiz on the element's site, on a big screen",
  toChat: "Go to the chat",
  toChatHint: "The agent gets the question and answers about it",
  notFound: "No such node in the quiz",
}

const ru: QuizUi = {
  title: "Квиз",
  draft: "Весь план ещё не утверждён",
  version: "Редакция {n} · {date}",
  empty: "Продуктовый квиз ещё не начат.",
  emptyHint: "Скажите в чате: «начни продуктовый квиз» — агент сначала спросит модули первого уровня, потом пойдёт вглубь уровень за уровнем.",
  treeNone: "Черновик квиза есть, но дерево ещё не начато: модулей первого уровня пока нет. Скажите в чате «продолжи квиз деревом» — агент сначала согласует с вами модули.",
  statBranches: "ветки",
  statDepth: "глубина",
  statQuestions: "вопросы",
  statAnswers: "ответы",
  statOpen: "открыто",
  done: "готово на {p}%",
  level: "Уровень {l}",
  split: "{a} — вы · {g} — агент",
  dials: {
    depth: "Глубина",
    depthHint: "Сколько уровней вниз идёт дерево. Прежде чем углубиться, агент называет объём и цену.",
    freedom: "Автоматизация",
    freedomHint: "Доля вопросов ниже первого уровня, на которые агент отвечает сам. Деньги, владение, публикация и секреты спрашиваются всегда.",
    saved: "Сохранено — агент прочтёт на следующем ходу",
    failed: "Не сохранилось",
    shallow: "Дерево уже глубже этого",
  },
  openTitle: "Открытые вопросы",
  openNone: "На все вопросы есть ответ. Глубже — ваше слово в чате.",
  more: { one: "ещё {n}", few: "ещё {n}", many: "ещё {n}", other: "ещё {n}" },
  treeTitle: "Дерево",
  versionsTitle: "Редакции квиза",
  versionsNone: "Утверждённый квиз сохранится здесь как редакция — скажите в чате «утверди квиз».",
  revision: "Редакция {n}",
  growthTitle: "Версии продукта",
  growthNone: "Дерево ещё не разрезано на версии. Скажите в чате «разрежь дерево на версии»: агент предложит две-три маленькие первые версии, вы выберете одну.",
  now: { done: "Версия {n} работает: весь план готов", testing: "Версия {n} проверяется", current: "Версия {n} строится", later: "Версия {n} будет позже" },
  states: { done: "работает", testing: "проверяется", current: "строится", later: "позже" },
  branches: "веток {alive} из {total}",
  productTitle: "Версия {n}",
  works: "Работает само",
  ready: "Готово, когда",
  proves: "Что должна доказать",
  noProofs: "Пока не сказано, что должна доказать эта версия.",
  effect: "Что это меняет",
  productTree: "Что в ней есть",
  treeSigns: "+ новая · ↑ выросла",
  lacks: "Пока без",
  leaves: "Уходят",
  was: "было",
  noVersion: "без версии",
  gone: "нет с v{v}",
  grows: "Как растёт",
  needs: "Без чего не работает",
  neededBy: "Кому нужна",
  testAsk: "Версия {n}: что показала проверка?",
  productAsk: "Версия {n}: что в ней поменять?",
  marks: { answered: "ответили вы", agent: "заполнил агент", open: "открыт" },
  question: "Вопрос",
  answer: "Ответ",
  noAnswer: "Ответа пока нет — ответьте в чате.",
  children: "Внутри",
  versionNote: "Утверждённая редакция, только чтение. Возврат к ней создаёт новую редакцию, равную этой, — скажите об этом в чате.",
  versionAsk: "Вернуть квиз к редакции {n}?",
  openSite: "Открыть в браузере",
  openSiteHint: "Тот же квиз на сайте элемента, на большом экране",
  toChat: "Перейти в чат",
  toChatHint: "Агент получит вопрос и ответит про него",
  notFound: "В квизе нет такого узла",
}

const ALL: Record<string, QuizUi> = { en, ru }

export const quizUi = (lang: string): QuizUi => ALL[lang] ?? en
