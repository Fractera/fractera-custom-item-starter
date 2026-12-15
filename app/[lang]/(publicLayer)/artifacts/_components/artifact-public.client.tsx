"use client"
// @local — the body of a public artifact's page: «Copy» and the artifact in its frame (node step 968-G1a-1; Roma, Telegram 1288: «В одном
// уровне должна быть кнопка скопировать»). A client part over a prerendered page: the server draws its text into the HTML, the browser
// only makes the button work.

import { Check, Copy } from "lucide-react"
import { ArtifactCard } from "@/components/artifacts/artifact-card.client"
import { textOf, useCopy } from "@/components/artifacts/use-copy.client"
import { Button } from "@/components/ui/button"
import type { ArtifactView } from "@/lib/artifacts/types"
import { cn } from "@/lib/utils"
import type { ArtifactPageUi } from "../_libs/artifact-page.i18n"

export function ArtifactPublic({ artifact, lang, media, ui, className }: { artifact: ArtifactView; lang: string; media: string; ui: ArtifactPageUi; className?: string }) {
  const { state, copy } = useCopy()
  return (
    <div className={cn("flex w-full max-w-3xl flex-col gap-4", className)} data-block="artifact-public">
      <div className="flex flex-wrap items-center gap-3" data-block="artifact-public-actions">
        <Button className="h-11 rounded-xl px-5 text-[length:var(--fs-body)]" onClick={() => copy(textOf(artifact))} type="button" variant="secondary">
          {state === "done" ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
          {state === "done" ? ui.copied : ui.copy}
        </Button>
        <p aria-live="polite" className="text-[length:var(--fs-small)] text-muted-foreground" data-block="artifact-public-note">{state === "failed" ? ui.copyFailed : ""}</p>
      </div>
      <ArtifactCard artifact={artifact} className="border bg-card" lang={lang} media={media} unknown={ui.unknown} />
    </div>
  )
}
