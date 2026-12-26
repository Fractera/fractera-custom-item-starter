import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { mailWords } from '../_libs/words.i18n'
import { Widget } from '../_widgets/dynamic/widget-dynamic-mail-letter'

// ANY LETTER — /<lang>/mail/letters/<id> (core step 1015; the tree Roma saw in «Почта вашего узла», 2026-12-26, Telegram 4776: «letters/ [letter]/ ← любое письмо»). A record under one template: a new letter needs no build.
// 🔒 Nothing of the letter is in this file or in its HTML: the island asks the branch's door, the door asks the box.
type Params = { params: Promise<{ lang: string; letter: string }> }

export function letterRoute() {
  async function generateMetadata({ params }: Params): Promise<Metadata> {
    return { title: mailWords((await params).lang).title, robots: { index: false, follow: false } }
  }
  async function Page({ params }: Params) {
    const { lang, letter } = await params
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(letter)) notFound()
    return <main className="flex-1" data-app-column="" data-page={`/${lang}/mail/letters`}><Widget id={letter} lang={lang} /></main>
  }
  return { generateStaticParams: () => [] as { letter: string }[], generateMetadata, Page }
}
