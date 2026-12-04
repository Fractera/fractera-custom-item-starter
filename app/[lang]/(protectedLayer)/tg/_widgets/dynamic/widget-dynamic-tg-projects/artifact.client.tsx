"use client"
// @local — the page of an artifact of the Mini App's Projects (node step 912-7; Roma, Telegram 3614: «Нажатие на артефакт покажет
// результат»; 3569: «артефакты имеющие каждый свой адрес в сети»): the file's result drawn by the artifact tool its row names, picked
// from the registry generated from this element's tool cards (lib/artifacts/kinds.generated.ts) — the kit's Markdown or a kind this
// element bore itself, with no line here changed. Its pictures come through the Mini App's locked door; «Перейти в чат» at the bottom
// carries the file and this artifact to the agent (inside Telegram only, where the chat is). The data comes from the tree's door.

import { useEffect, useState } from "react"
import { stampOf } from "@/_tools/thread-timeline/types/when"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Small } from "@/components/ui/typography"
import { ARTIFACT_KINDS } from "@/lib/artifacts/kinds.generated"
import type { ArtifactView } from "@/lib/artifacts/types"
import { TgToChat, useInsideTelegram } from "../../../_components/tg-to-chat.client"
import { fill } from "../../../_libs/words"
import type { TreeUi } from "./ui.i18n"

type State = { kind: "loading" } | { kind: "ready"; artifact: ArtifactView } | { kind: "gone" } | { kind: "failed" }

export function TgArtifact({ lang, at, href, path, thread, toChat, ui }: {
  lang: string; at: string; href: string; path: string[]; thread: string; toChat: string; ui: TreeUi
}) {
  const [state, setState] = useState<State>({ kind: "loading" })
  const inside = useInsideTelegram()

  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then(async (r) => ({ status: r.status, j: (await r.json().catch(() => ({}))) as { ok?: boolean; artifact?: ArtifactView } }))
      .then(({ status, j }) => {
        if (!live) return
        if (j.ok && j.artifact) setState({ kind: "ready", artifact: j.artifact })
        else setState({ kind: status === 404 ? "gone" : "failed" })
      })
      .catch(() => { if (live) setState({ kind: "failed" }) })
    return () => { live = false }
  }, [lang, at])

  if (state.kind === "loading") {
    return (
      <div aria-busy="true" aria-label={ui.artifact.loading} className="flex flex-col gap-3 rounded-xl bg-[var(--tg-card)] p-4" data-block="tg-artifact" data-tg-artifact="loading">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    )
  }
  if (state.kind !== "ready") {
    return (
      <Alert data-block="tg-artifact" data-tg-artifact={state.kind} role="status">
        <AlertDescription>{state.kind === "gone" ? ui.artifact.gone : ui.artifact.failed}</AlertDescription>
      </Alert>
    )
  }
  const { artifact } = state
  const kind = ARTIFACT_KINDS[artifact.tool]
  const media = (id: string) => `/${lang}/tg/api/artifact?media=${encodeURIComponent(id)}`
  return (
    <div className="flex flex-col gap-5" data-block="tg-artifact" data-tg-artifact="ready">
      <Small data-block="tg-artifact-updated">{fill(ui.artifact.updated, { when: stampOf(artifact.updatedAt, lang, ui.yesterday) })}</Small>
      {kind ? (
        <article className="rounded-xl bg-[var(--tg-card)] p-4" data-block="tg-artifact-body" data-tg-artifact-tool={artifact.tool}>
          <kind.View artifact={artifact} lang={lang} mediaUrl={media} />
        </article>
      ) : (
        <Alert data-block="tg-artifact-unknown" role="status"><AlertDescription>{fill(ui.artifact.unknown, { tool: artifact.tool })}</AlertDescription></Alert>
      )}
      {inside ? <TgToChat compact hint="" label={toChat} lang={lang} section={{ path: [...path, artifact.title], href, thread }} /> : null}
    </div>
  )
}
