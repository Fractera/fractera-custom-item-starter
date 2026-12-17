import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AccessGate } from '@/components/auth/access-gate.client'
import { accessGateUi } from '@/components/auth/access-gate.i18n'
import { PageShell } from '@/components/content-page/page-shell'
import { StandardContentPage } from '@/components/content-page/standard-content-page'
import { Download } from 'lucide-react'
import { ArtifactCard } from '@/components/artifacts/artifact-card.client'
import { ArtifactCover } from '@/components/artifacts/artifact-cover'
import { appDialogUi } from '@/components/dialog/app-dialog.i18n'
import { featureOn } from '@/config/platform-config'
import { INDEXED_LANGUAGES } from '@/config/translations/translations.config'
import { contentsOf } from '@/lib/artifacts/contents'
import { ARTIFACTS_PATH, artifactPage, artifactPath } from '@/lib/artifacts/public'
import { readingMinutes, wordCount } from '@/lib/artifacts/text.mjs'
import { author, authorSameAs } from '@/lib/author'
import { brand } from '@/lib/brand'
import { PROTECTED_GROUP_ROLES } from '@/lib/roles'
import { buildAlternates, urlFor } from '@/lib/seo/alternates'
import { ArtifactCopy } from '../_components/artifact-copy.client'
import { ArtifactPrivate } from '../_components/artifact-private.client'
import { artifactPageUi, momentOf } from '../_libs/artifact-page.i18n'

// THE PAGE OF ONE ARTIFACT — `/<lang>/artifacts/<id>` (node step 968-G1a-1; Roma, Telegram 1168, 1288, 1295). The second kind of page in
// this tree: a RECORD of the database under one route template, not a folder of `_pages/` (the branch's README). Static like the rest:
// drawn on its first visit, five minutes ready, and at once anew after a press or a write (`refreshArtifact`).
// 🔒 A private artifact's HTML carries nothing of it — no title, no description, `noindex`: `artifactPage` gives this file no word.
// 975 (Roma, Telegram 1536: «чтобы артефакт был устроен также как у нас устроен блог … это стандартный скелет для артефакта»): the page IS the
// site's article template with everything an article has — crumbs through the list of artifacts, the badge, the title, the description, the
// day and the reading time, the drawn cover, the contents, the text, the questions — and the same markup for search: `Article` with its words,
// its search words and its author, `BreadcrumbList`, `FAQPage` (the section puts it itself), Open Graph, the canonical address.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Params = { params: Promise<{ lang: string; id: string }> }

/** The picture a messenger shows; `v` — the version of the card (`cardAt`: its words or, 972-7, its picture), so a changed one gets a new
 *  card where it is shared next. */
const snippetOf = (id: string, lang: string, at: number) => `${brand().siteUrl}/${lang}${artifactPath(id)}/snippet.png?v=${at}`
/** The cover of the page itself, two to one; on this site's own address, whatever name the visitor came by. */
const coverOf = (id: string, lang: string, at: number) => `/${lang}${artifactPath(id)}/cover.png?v=${at}`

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
    ...(a.keywords ? { keywords: a.keywords } : {}),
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
  const text = a.tool === 'artifact-markdown'
  const cover = a.cover ? coverOf(a.id, home, a.cardAt) : null
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, inLanguage: home,
    image: [...(cover ? [`${brand().siteUrl}${cover}`] : []), snippetOf(a.id, home, a.cardAt)],
    datePublished: new Date(a.publicAt * 1000).toISOString(), dateModified: new Date(a.updatedAt * 1000).toISOString(),
    author: { '@type': 'Person', '@id': author().id, name: author().name, url: author().url, sameAs: authorSameAs() },
    publisher: { '@type': 'Organization', name: brand().legalName, url: brand().siteUrl, logo: { '@type': 'ImageObject', url: brand().logoUrl } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': urlFor(home, artifactPath(a.id)) },
    ...(a.keywords ? { keywords: a.keywords } : {}),
    ...(text ? { wordCount: wordCount(a.body) } : {}),
  }
  const view = { id: a.id, tool: a.tool, version: a.version, title: a.title, body: a.body, updatedAt: a.updatedAt }
  return (
    <>
      {/* the words come from a conversation: `<` is escaped, so no text of it can close this tag */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <StandardContentPage
        body={[]}
        breadcrumbs={[{ label: ui.list, href: `/${lang}${ARTIFACTS_PATH}` }, { label: a.title }]}
        contents={contentsOf(view)}
        crumbsAside={(
          // 976 (Roma 1538, 1551): the page as an A4 PDF, printed by the node — no search engine follows it
          <a className="relative flex items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline" data-artifact-act="pdf" data-print="hide" download href={`/${home}${artifactPath(a.id)}/page.pdf`} rel="nofollow">
            <Download aria-hidden className="size-4" />{ui.pdf}
          </a>
        )}
        faq={featureOn('faq') ? a.faq : undefined}
        lang={lang}
        // the fixed head of every artifact (Roma, 2026-12-17, Telegram 2063–2077, the mock approved in card c9d7d1b5): its cover beside the
        // title, the description under them at full width, the matter's life named plainly — when it was made, to the minute, and its steps
        lead={cover ? <ArtifactCover alt={ui.cover.replace('{title}', a.title)} src={cover} /> : undefined}
        metaItems={[
          ...(a.matter ? [
            <span key="matter"><span className="font-medium text-foreground">{ui.matterCreated}</span> <time dateTime={new Date(a.matter.createdAt * 1000).toISOString()}>{momentOf(a.matter.createdAt, lang)}</time></span>,
            <span key="steps"><span className="font-medium text-foreground">{ui.matterSteps}</span> {a.matter.steps}</span>,
          ] : []),
          ...(text ? [<span key="minutes">{ui.minutes.replace('{n}', String(readingMinutes(a.body)))}</span>] : []),
          <ArtifactCopy artifact={view} key="copy" ui={{ copy: ui.copy, copied: ui.copied, copyFailed: ui.copyFailed }} />,
        ]}
        sections={<ArtifactCard article artifact={view} className={text ? undefined : 'mt-8 border bg-card'} lang={lang} media="/api/media/{id}/file" unknown={ui.unknown} />}
        subtitle={a.description || undefined}
        title={a.title}
      />
    </>
  )
}
