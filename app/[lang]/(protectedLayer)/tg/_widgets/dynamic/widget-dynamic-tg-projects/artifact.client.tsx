"use client"
// @local — the screen of an artifact in the Mini App's Projects (node step 912-7; Roma, Telegram 3614: «Нажатие на артефакт покажет
// результат»), redrawn in 968-G1a-1 on his words (Telegram 1288: «достаточно крупный иметь название слова артефакт как заголовок первого
// уровня и уже потом шрифт гораздо меньше название проекта. А кнопка назад должна явно называться вернуться в чат … открыть страницу в
// отдельном окне … В одном уровне должна быть кнопка скопировать … в этой же панели управления должно быть кнопка сделать публичным»):
// the panel of three — open its own page on the site, copy, make it public — the line with its address (a private one: «Видите только вы»),
// and the artifact in its frame. What it is now stands in colour beside the title (972-6, `artifact-mode.client.tsx`). The big title, the matter's name and the way back stand in `screens.tsx`. The artifact comes from the tree's door; the press
// goes to `tg/api/artifact`, which takes it only from a page of this site. 975: the cover above and the questions below — the owner sees the
// whole article before opening it to everybody.

import { Check, Copy, ExternalLink, FileText, Globe, Link2, Lock } from "lucide-react"
import { type ComponentProps, type ReactNode, useEffect, useState } from "react"
import { stampOf } from "@/_tools/thread-timeline/types/when"
import { ArtifactCard } from "@/components/artifacts/artifact-card.client"
import { ArtifactCover } from "@/components/artifacts/artifact-cover"
import { textOf, useCopy } from "@/components/artifacts/use-copy.client"
import { AppDialog } from "@/components/dialog/app-dialog.client"
import type { AppDialogUi } from "@/components/dialog/app-dialog.i18n"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { H2, P } from "@/components/ui/typography"
import { useClock } from "@/lib/clock.client"
import { inline } from "@/lib/content/inline"
import { openOutside } from "../../../_components/tg-location.client"
import type { OwnArtifact } from "../../../_libs/threads"
import { fill } from "../../../_libs/words"
import { useArtifactMode } from "./artifact-mode.client"
import type { TreeUi } from "./ui.i18n"

type State = { kind: "loading" } | { kind: "ready"; artifact: OwnArtifact; search: boolean } | { kind: "gone" } | { kind: "failed" }
type Words = TreeUi["artifact"]
const ITEM = "min-h-11 gap-3 rounded-lg text-[length:var(--fs-body)]"

/** A button of the panel: its sign over its word, one of three equal ones. */
function Action({ icon, children, ...rest }: { icon: ReactNode } & ComponentProps<typeof Button>) {
  return (
    <Button
      className="h-auto min-h-16 min-w-0 flex-1 flex-col gap-1.5 rounded-xl bg-[var(--tg-card)] px-1 py-2.5 text-[length:var(--fs-small)] leading-tight whitespace-normal text-primary hover:bg-[var(--tg-card)] aria-expanded:bg-[var(--tg-card)] aria-expanded:text-primary [&_svg]:size-5"
      type="button"
      variant="ghost"
      {...rest}
    >
      {icon}<span>{children}</span>
    </Button>
  )
}

function Panel({ artifact, search, lang, dialogUi, ui, onChange }: { artifact: OwnArtifact; search: boolean; lang: string; dialogUi: AppDialogUi; ui: Words; onChange: (a: OwnArtifact) => void }) {
  const { state: copied, copy } = useCopy()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  // the page's own address: in the language of the artifact's words, as the page names itself
  const path = `/${artifact.lang ?? lang}/artifacts/${artifact.id}`
  const [site, setSite] = useState({ origin: "", host: "" })
  useEffect(() => setSite({ origin: window.location.origin, host: window.location.host }), [])
  const open = artifact.isPublic
  const ask = open ? ui.askClose : { title: ui.askPublish.title, text: search ? ui.askPublish.text : ui.askPublish.noSearch }

  async function press() {
    setBusy(true)
    setFailed(false)
    try {
      const r = await fetch(`/${lang}/tg/api/artifact`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: artifact.id, public: !open }) })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; isPublic?: boolean; lang?: string | null }
      if (r.ok && j.ok) { onChange({ ...artifact, isPublic: Boolean(j.isPublic), lang: j.lang ?? artifact.lang }); setAsking(false) } else setFailed(true)
    } catch { setFailed(true) }
    setBusy(false)
  }

  const sign = copied === "done" ? <Check aria-hidden /> : <Copy aria-hidden />
  const word = copied === "done" ? ui.copied : ui.copy
  return (
    <div className="flex flex-col gap-2" data-block="tg-artifact-panel" data-tg-artifact-public={String(open)}>
      <div aria-label={ui.panel} className="flex gap-2" data-block="tg-artifact-actions" role="group">
        <Action data-tg-act="open" icon={<ExternalLink aria-hidden />} onClick={() => openOutside(`${site.origin}${path}`)}>{ui.open}</Action>
        {open ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Action data-tg-act="copy" icon={sign}>{word}</Action></DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="min-w-52 rounded-xl p-1.5">
              <DropdownMenuItem className={ITEM} data-tg-act="copy-link" onSelect={() => { void copy(`${site.origin}${path}`) }}><Link2 aria-hidden />{ui.copyLink}</DropdownMenuItem>
              <DropdownMenuItem className={ITEM} data-tg-act="copy-text" onSelect={() => { void copy(textOf(artifact)) }}><FileText aria-hidden />{ui.copyText}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : <Action data-tg-act="copy" icon={sign} onClick={() => copy(textOf(artifact))}>{word}</Action>}
        <Action data-tg-act="publish" icon={open ? <Lock aria-hidden /> : <Globe aria-hidden />} onClick={() => { setFailed(false); setAsking(true) }}>{open ? ui.close : ui.publish}</Action>
      </div>
      <p className="flex min-w-0 items-center gap-1.5 px-1 text-[length:var(--fs-small)] text-muted-foreground" data-block="tg-artifact-state" data-tg-artifact-state="">
        {open ? <Globe aria-hidden className="size-4 shrink-0" /> : <Lock aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 truncate">{open ? <span className="text-foreground">{site.host}{path}</span> : ui.onlyYou}</span>
      </p>
      {copied === "failed" ? <Alert data-block="tg-artifact-copy-failed" role="status"><AlertDescription>{ui.copyFailed}</AlertDescription></Alert> : null}
      <AppDialog
        description={ask.text}
        footer={(
          <>
            <Button className="h-11" disabled={busy} onClick={() => setAsking(false)} variant="outline">{ui.cancel}</Button>
            <Button className="h-11" data-tg-act="confirm" disabled={busy} onClick={press}>{busy ? <Spinner /> : null}{open ? ui.close : ui.publish}</Button>
          </>
        )}
        onOpenChange={(v) => { if (!busy) setAsking(v) }}
        open={asking}
        size="sm"
        title={ask.title}
        ui={dialogUi}
      >
        {failed ? <Alert data-block="tg-artifact-press-failed" variant="destructive"><AlertDescription>{ui.pressFailed}</AlertDescription></Alert> : undefined}
      </AppDialog>
    </div>
  )
}

export function TgArtifact({ lang, at, dialogUi, ui }: { lang: string; at: string; dialogUi: AppDialogUi; ui: TreeUi }) {
  useClock() // its hours are drawn again when the clock is changed
  const [state, setState] = useState<State>({ kind: "loading" })
  const { set: say } = useArtifactMode()

  useEffect(() => {
    let live = true
    fetch(`/${lang}/tg/api/level?at=${encodeURIComponent(at)}`, { cache: "no-store" })
      .then(async (r) => ({ status: r.status, j: (await r.json().catch(() => ({}))) as { ok?: boolean; artifact?: OwnArtifact; search?: boolean } }))
      .then(({ status, j }) => {
        if (!live) return
        if (j.ok && j.artifact) { setState({ kind: "ready", artifact: j.artifact, search: Boolean(j.search) }); say(j.artifact.isPublic) }
        else setState({ kind: status === 404 ? "gone" : "failed" })
      })
      .catch(() => { if (live) setState({ kind: "failed" }) })
    return () => { live = false }
  }, [lang, at, say])

  if (state.kind === "loading") {
    return (
      <div aria-busy="true" aria-label={ui.artifact.loading} className="flex flex-col gap-4" data-block="tg-artifact" data-tg-artifact="loading">
        <div className="flex gap-2" data-block="tg-artifact-loading-panel"><Skeleton className="h-[79px] flex-1 rounded-xl" /><Skeleton className="h-[79px] flex-1 rounded-xl" /><Skeleton className="h-[79px] flex-1 rounded-xl" /></div>
        <div className="flex flex-col gap-3 rounded-xl bg-[var(--tg-card)] p-4" data-block="tg-artifact-loading-body"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-40 w-full rounded-lg" /></div>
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
  const { artifact, search } = state
  const media = `/${lang}/tg/api/artifact?media={id}`
  return (
    <div className="flex flex-col gap-4" data-block="tg-artifact" data-tg-artifact="ready">
      <Panel artifact={artifact} dialogUi={dialogUi} lang={lang} onChange={(a) => { setState({ kind: "ready", artifact: a, search }); say(a.isPublic) }} search={search} ui={ui.artifact} />
      {artifact.cover ? <ArtifactCover alt="" className="rounded-xl border-0" src={`${media.replace("{id}", encodeURIComponent(artifact.cover))}&wide=1`} /> : null}
      <ArtifactCard artifact={artifact} lang={lang} line={fill(ui.artifact.updated, { when: stampOf(artifact.updatedAt, lang, ui.yesterday) })} media={media} unknown={ui.artifact.unknown} />
      {artifact.faq.length ? (
        <section className="flex flex-col gap-4 rounded-xl bg-[var(--tg-card)] p-4" data-block="tg-artifact-questions">
          <H2 data-block="fup22" variant="ui">{ui.artifact.questions}</H2>
          <dl className="flex flex-col gap-4" data-block="tg-artifact-questions-list">
            {artifact.faq.map((f) => (
              <div className="flex flex-col gap-1" data-block="tg-artifact-question" key={f.q}>
                <dt data-block="s2xof" className="text-[length:var(--fs-body)] font-semibold text-balance break-words">{f.q}</dt>
                <dd data-block="tg-artifact-answer"><P data-block="rrmfo" className="break-words">{inline(f.a, f.q)}</P></dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  )
}
