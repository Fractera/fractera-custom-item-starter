// @local — «По темам» (core step 1015, the agreed screen 22) and one topic of it (`/mail/topics/<id>`): the words from the server, the rest asks the door.
import { mailWords } from "../../../_libs/words.i18n"
import { TopicLetters, TopicList } from "./topics.client"

export function Widget({ lang, topic }: { lang: string; topic?: string }) {
  const w = mailWords(lang)
  return <div className="flex min-h-dvh flex-col pb-10" data-app-column="" data-block="mail-topics" data-topic={topic}>{topic ? <TopicLetters lang={lang} topic={topic} words={w} /> : <TopicList lang={lang} words={w} />}</div>
}
