import type { Metadata } from 'next'
import Link from 'next/link'
import { ArtifactCover } from '@/components/artifacts/artifact-cover'
import { StandardContentPage } from '@/components/content-page/standard-content-page'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { H2, Small } from '@/components/ui/typography'
import { INDEXED_LANGUAGES } from '@/config/translations/translations.config'
import { ARTIFACTS_PATH, artifactPath, publicArtifacts } from '@/lib/artifacts/public'
import { brand } from '@/lib/brand'
import { buildAlternates, urlFor } from '@/lib/seo/alternates'
import { artifactPageUi, dayOf } from './_libs/artifact-page.i18n'

// THE LIST OF THE PUBLIC ARTIFACTS — `/<lang>/artifacts` (node step 975): the level above an artifact, so its crumb leads somewhere, as a
// blog's list does for its articles. Only what its person opened to everybody is here (`publicArtifacts` — the reader of the sitemap), each
// in the language of its words; the same cards, the same five minutes and the same press that draws it anew (`refreshArtifact`).
// An empty list is shown to a person and kept from search: a page with nothing on it is no answer to anybody.
export const revalidate = 300

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params
  const ui = artifactPageUi(lang)
  const indexed = INDEXED_LANGUAGES.includes(lang) && (await publicArtifacts(lang)).length > 0
  return {
    title: { absolute: `${ui.list} | ${brand().name}` },
    description: ui.listLead,
    alternates: buildAlternates(lang, ARTIFACTS_PATH, []),
    robots: indexed ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: 'website', url: urlFor(lang, ARTIFACTS_PATH), siteName: brand().name, locale: lang, title: ui.list, description: ui.listLead },
  }
}

export default async function Page({ params }: Params) {
  const { lang } = await params
  const ui = artifactPageUi(lang)
  const list = await publicArtifacts(lang)
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: ui.list, description: ui.listLead, inLanguage: lang, url: urlFor(lang, ARTIFACTS_PATH),
    mainEntity: { '@type': 'ItemList', itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.title, url: urlFor(lang, artifactPath(a.id)) })) },
  }
  return (
    <>
      {list.length ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} /> : null}
      <StandardContentPage
        body={[]}
        breadcrumbs={[{ label: ui.list }]}
        lang={lang}
        metaItems={[]}
        sections={list.length ? (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2" data-block="artifacts-list">
            {list.map((a) => (
              <li data-block="artifacts-list-row" key={a.id}>
                <Link className="block h-full rounded-xl" href={`/${lang}${artifactPath(a.id)}`}>
                  <Card className="h-full gap-4 pt-0 transition-colors hover:border-primary/50">
                    {a.cover_at ? <ArtifactCover alt="" className="rounded-b-none border-0 border-b" src={`/${lang}${artifactPath(a.id)}/cover.png?v=${Math.max(a.updated_at, a.cover_at)}`} /> : <div className="pt-2" data-block="artifacts-list-plain" />}
                    <CardHeader>
                      <H2 className="text-balance" variant="ui">{a.title}</H2>
                      {a.description ? <CardDescription className="text-[length:var(--fs-body)]">{a.description}</CardDescription> : null}
                    </CardHeader>
                    <CardContent className="mt-auto"><Small>{dayOf(a.updated_at, lang)}</Small></CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState className="mt-8" title={ui.listEmpty} />}
        subtitle={ui.listLead}
        title={ui.list}
      />
    </>
  )
}
