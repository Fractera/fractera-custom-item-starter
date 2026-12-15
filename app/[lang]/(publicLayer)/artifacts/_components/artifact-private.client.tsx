"use client"
// @local — the page of a PRIVATE artifact (node step 968-G1a-1): its HTML holds not one word of it; after the sign-in its owner's browser
// asks the Mini App's locked door (the element's administrator and the architect) and draws it here. Anybody else meets the sign-in
// window of `AccessGate` around it and the door's refusal.

import { Lock } from "lucide-react"
import { useEffect, useState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { H1 } from "@/components/ui/typography"
import type { ArtifactView } from "@/lib/artifacts/types"
import { type ArtifactPageUi, dayOf } from "../_libs/artifact-page.i18n"
import { ArtifactPublic } from "./artifact-public.client"

type State = { kind: "loading" | "denied" | "gone" | "failed" } | { kind: "ready"; artifact: ArtifactView }

export function ArtifactPrivate({ id, lang, ui }: { id: string; lang: string; ui: ArtifactPageUi }) {
  const [state, setState] = useState<State>({ kind: "loading" })
  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/artifact?id=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then(async (r) => ({ status: r.status, j: (await r.json().catch(() => ({}))) as { ok?: boolean; artifact?: ArtifactView } }))
      .then(({ status, j }) => {
        if (!live) return
        if (j.ok && j.artifact) setState({ kind: "ready", artifact: j.artifact })
        else setState({ kind: status === 401 || status === 403 ? "denied" : status === 404 ? "gone" : "failed" })
      })
      .catch(() => { if (live) setState({ kind: "failed" }) })
    return () => { live = false }
  }, [id, lang])

  if (state.kind === "gone" || state.kind === "failed") {
    return <Alert data-artifact-page={state.kind} data-block="artifact-private" role="status"><AlertDescription>{state.kind === "gone" ? ui.gone : ui.failed}</AlertDescription></Alert>
  }
  if (state.kind !== "ready") {
    return (
      <div aria-busy={state.kind === "loading"} aria-label={ui.loading} className="flex flex-col gap-4" data-artifact-page={state.kind} data-block="artifact-private">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-5" data-artifact-page="ready" data-block="artifact-private">
      <div className="flex flex-col gap-2" data-block="artifact-private-head">
        <p className="flex items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="artifact-private-state"><Lock aria-hidden className="size-4 shrink-0" />{ui.closed}</p>
        <H1 className="text-balance break-words" data-block="artifact-private-title">{state.artifact.title}</H1>
        <p className="text-[length:var(--fs-small)] text-muted-foreground" data-block="artifact-private-updated">{ui.updated.replace("{when}", dayOf(state.artifact.updatedAt, lang))}</p>
      </div>
      <ArtifactPublic artifact={state.artifact} lang={lang} media={`/${lang}/tg/api/artifact?media={id}`} ui={ui} />
    </div>
  )
}
