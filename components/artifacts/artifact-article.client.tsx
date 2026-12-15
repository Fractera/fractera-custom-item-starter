"use client"
// @part artifact-article — an artifact as the article it will be for everybody, on its owner's screens (node step 975): the cover, the
// contents, the text, the questions — the same parts in the same order as the public page has from the site's template. The owner sees the
// questions BEFORE opening the page to everybody. `media` — the locked door with a hole `{id}`; the cover comes through it two to one.

import { ArtifactCard } from "@/components/artifacts/artifact-card.client"
import { ArtifactCover } from "@/components/artifacts/artifact-cover"
import { Toc } from "@/components/content-page/toc"
import { Faq } from "@/components/sections/section-faq"
import { contentsOf } from "@/lib/artifacts/contents"
import type { ArtifactArticleView } from "@/lib/artifacts/types"
import { cn } from "@/lib/utils"

export function ArtifactArticle({ artifact, lang, media, words, className }: {
  artifact: ArtifactArticleView; lang: string; media: string
  words: { cover: string; contents: string; questions: string; unknown: string }; className?: string
}) {
  const text = artifact.tool === "artifact-markdown"
  return (
    <div className={cn("flex min-w-0 flex-col", className)} data-block="artifact-article">
      {artifact.cover ? <ArtifactCover alt={words.cover.replace("{title}", artifact.title)} src={`${media.replace("{id}", encodeURIComponent(artifact.cover))}&wide=1`} /> : null}
      <Toc heading={words.contents} items={contentsOf(artifact)} />
      <ArtifactCard article artifact={artifact} className={text ? "mt-6" : "mt-6 border bg-card"} lang={lang} media={media} unknown={words.unknown} />
      {artifact.faq.length ? <Faq items={artifact.faq} schema={false} title={words.questions} /> : null}
    </div>
  )
}
