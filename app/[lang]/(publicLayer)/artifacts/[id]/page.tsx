import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AccessGate } from '@/components/auth/access-gate.client'
import { accessGateUi } from '@/components/auth/access-gate.i18n'
import { PageShell } from '@/components/content-page/page-shell'
import { StandardContentPage } from '@/components/content-page/standard-content-page'
import { appDialogUi } from '@/components/dialog/app-dialog.i18n'
import { INDEXED_LANGUAGES } from '@/config/translations/translations.config'
import { artifactPage, artifactPath } from '@/lib/artifacts/public'
import { author } from '@/lib/author'
import { brand } from '@/lib/brand'
import { PROTECTED_GROUP_ROLES } from '@/lib/roles'
import { buildAlternates, urlFor } from '@/lib/seo/alternates'
import { ArtifactPrivate } from '../_components/artifact-private.client'
import { ArtifactPublic } from '../_components/artifact-public.client'
import { artifactPageUi, dayOf } from '../_libs/artifact-page.i18n'

// THE PAGE OF ONE ARTIFACT — `/<lang>/artifacts/<id>` (node step 968-G1a-1; Roma, Telegram 1168, 1288, 1295). The second kind of page in
// this tree: a RECORD of the database under one route template, not a folder of `_pages/` (the branch's README). Static like the rest:
// drawn on its first visit, five minutes ready, and at once anew after a press or a write (`refreshArtifact`).
// 🔒 A private artifact's HTML carries nothing of it — no title, no description, `noindex`: `artifactPage` gives this file no word.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ lang: string; id: string }> }

/** The picture a messenger shows; `v` — the version of the card (`cardAt`: its words or, 972-7, its picture), so a changed one gets a new
 *  card where it is shared next. */
const snippetOf = (id: string, lang: string, at: number) => `${brand().siteUrl}/${lang}${artifactPath(id)}/snippet.png?v=${at}`

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, id } = await params
  const page = await artifactPage(id)
  if (!page?.open) return { title: { absolute: brand().name }, description: '', robots: { index: false, follow: false } }
  const a = page.artifact
  // an artifact has ONE language — its words' own; under another language's address the page names that one as the original
  const home = a.lang ?? lang
  const image = { url: snippetOf(a.id, home, a.cardAt), width: 1200, height: 630, alt: a.title }
  return {
    title: { absolute: `${a.title} | ${brand().name}` },
    description: a.description,
    alternates: buildAlternates(home, artifactPath(a.id), []),
    ...(lang === home && INDEXED_LANGUAGES.includes(home) ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: 'article', url: urlFor(home, artifactPath(a.id)), siteName: brand().name, locale: home, title: a.title, description: a.description, images: [image],
      publishedTime: new Date(a.publicAt * 1000).toISOString(), modifiedTime: new Date(a.updatedAt * 1000).toISOString(),
    },
    twitter: { card: 'summary_large_image', title: a.title, description: a.description, images: [image.url] },
  }
}

export default async function Page({ params }: Params) {
  const { lang, id } = await params
  const page = await artifactPage(id)
  if (!page) notFound()
  const ui = artifactPageUi(lang)
  if (!page.open) {
    return (
      <PageShell>
        <AccessGate dialogUi={appDialogUi(lang)} lang={lang} roles={PROTECTED_GROUP_ROLES.admin} ui={accessGateUi(lang)}>
          <ArtifactPrivate id={id} lang={lang} ui={ui} />
        </AccessGate>
      </PageShell>
    )
  }
  const a = page.artifact
  const home = a.lang ?? lang
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, inLanguage: home, image: snippetOf(a.id, home, a.cardAt),
    datePublished: new Date(a.publicAt * 1000).toISOString(), dateModified: new Date(a.updatedAt * 1000).toISOString(),
    author: { '@type': 'Person', '@id': author().id, name: author().name, url: author().url },
    publisher: { '@type': 'Organization', name: brand().legalName, url: brand().siteUrl, logo: { '@type': 'ImageObject', url: brand().logoUrl } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': urlFor(home, artifactPath(a.id)) },
  }
  return (
    <>
      {/* the words come from a conversation: `<` is escaped, so no text of it can close this tag */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <StandardContentPage
        afterBody={<ArtifactPublic artifact={{ id: a.id, tool: a.tool, version: a.version, title: a.title, body: a.body, updatedAt: a.updatedAt }} className="mt-8" lang={lang} media="/api/media/{id}/file" ui={ui} />}
        body={[]}
        breadcrumbs={[{ label: a.title }]}
        lang={lang}
        metaItems={[<time dateTime={new Date(a.updatedAt * 1000).toISOString()} key="updated">{ui.updated.replace('{when}', dayOf(a.updatedAt, lang))}</time>]}
        subtitle={a.description || undefined}
        tags={[ui.kind]}
        title={a.title}
      />
    </>
  )
}
