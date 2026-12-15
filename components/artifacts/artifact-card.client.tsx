"use client"
// @part artifact-card — an artifact in its frame (AI Elements' `Artifact`), drawn by the tool its row names (node step 968-G1a-1). One
// drawing for three places: the Mini App's artifact screen, the artifact's own page on the site and its private page for its owner. With
// `line` the frame has a head — the artifact's title and that line; without it the page around has said them. `media` — the address of a
// picture with a hole `{id}`: the open media route of a public artifact or the Mini App's locked door (a string, so a server page can
// hand it in). On the server it draws the kinds that can be drawn there (Markdown), so a public artifact's text is in the page's HTML.

import { Artifact, ArtifactContent, ArtifactDescription, ArtifactHeader, ArtifactTitle } from "@/components/ai-elements/artifact"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ARTIFACT_KINDS } from "@/lib/artifacts/kinds.generated"
import type { ArtifactView } from "@/lib/artifacts/types"
import { cn } from "@/lib/utils"

export function ArtifactCard({ artifact, lang, media, line = null, unknown, className }: {
  artifact: ArtifactView; lang: string; media: string; line?: string | null
  /** the words for a kind this element does not have, `{tool}` — its name */
  unknown: string; className?: string
}) {
  const kind = ARTIFACT_KINDS[artifact.tool]
  return (
    <Artifact className={cn("rounded-xl border-0 bg-[var(--tg-card,var(--card))] shadow-none", className)} data-artifact-tool={artifact.tool} data-block="artifact-card">
      {line === null ? null : (
        <ArtifactHeader className="bg-transparent" data-block="artifact-card-head">
          <div className="min-w-0" data-block="artifact-card-words">
            <ArtifactTitle className="text-[length:var(--fs-body)] font-semibold text-balance break-words">{artifact.title}</ArtifactTitle>
            <ArtifactDescription className="text-[length:var(--fs-small)]">{line}</ArtifactDescription>
          </div>
        </ArtifactHeader>
      )}
      <ArtifactContent data-block="artifact-card-body">
        {kind ? (
          <kind.View artifact={artifact} lang={lang} mediaUrl={(id) => media.replace("{id}", encodeURIComponent(id))} />
        ) : (
          <Alert data-block="artifact-card-unknown" role="status"><AlertDescription>{unknown.replace("{tool}", artifact.tool)}</AlertDescription></Alert>
        )}
      </ArtifactContent>
    </Artifact>
  )
}
