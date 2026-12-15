"use client"
// @local — «Copy» of an artifact's page: a quiet press in the line of the day and the reading time (node step 975; before it a button of its
// own above the text, 968-G1a-1, Roma, Telegram 1288: «В одном уровне должна быть кнопка скопировать»). The server draws its words into the
// page, the browser only makes it work; a failure is said beside it.

import { Check, Copy } from "lucide-react"
import { textOf, useCopy } from "@/components/artifacts/use-copy.client"
import { Button } from "@/components/ui/button"
import type { ArtifactView } from "@/lib/artifacts/types"
import type { ArtifactPageUi } from "../_libs/artifact-page.i18n"

export function ArtifactCopy({ artifact, ui }: { artifact: ArtifactView; ui: Pick<ArtifactPageUi, "copy" | "copied" | "copyFailed"> }) {
  const { state, copy } = useCopy()
  return (
    <>
      <Button className="relative h-auto gap-1.5 p-0 text-[length:inherit] font-medium text-foreground after:absolute after:-inset-x-2 after:-inset-y-3" data-artifact-act="copy" data-print="hide" onClick={() => copy(textOf(artifact))} type="button" variant="link">
        {state === "done" ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
        {state === "done" ? ui.copied : ui.copy}
      </Button>
      <span aria-live="polite" data-block="artifact-copy-note">{state === "failed" ? ui.copyFailed : ""}</span>
    </>
  )
}
