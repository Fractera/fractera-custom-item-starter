"use client"
// @part tool-artifact-design — a project file's design as an artifact (core step 950-5; Roma, Telegram 530: «дизайн который будет
// применять во внешних инструментах … дизайны проектов»): the live prototype in a frame that can neither read the page nor send
// anything anywhere («Телефон | Компьютер» — the page laid out at 390 or 1280 px and scaled to the column), the rules of the look with
// its pictures (the Markdown part of its recipe), and the package for outside tools — prototype.html, tokens.json, DESIGN.md. The body's
// shape and the frame's attributes are the pure rules of `types/artifact-design.ts`; the props are the contract every artifact tool keeps.

import { Download } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import ArtifactMarkdown from "@/_tools/artifact-markdown/client/artifact-markdown.client"
import { Button, buttonVariants } from "@/components/ui/button"
import { H4, Small } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { FRAME_SANDBOX, designOf, frameDoc, packageFiles, type ArtifactProps } from "../types/artifact-design"
import { designUi } from "../types/artifact-design.i18n"

/** The prototype laid out at `width` × `height` px and scaled down to the column — the same page a phone or a computer would show. */
function Frame({ doc, width, height, title }: { doc: string; width: number; height: number; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setScale(Math.min(1, el.clientWidth / width))
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [width])
  return (
    <div className="flex justify-center" data-block="artifact-design-frame-row" ref={box}>
      <div className="overflow-hidden rounded-xl border border-border" data-block="artifact-design-frame-box" style={{ width: width * scale, height: height * scale }}>
        <iframe
          className="block origin-top-left border-0 bg-background"
          data-block="artifact-design-frame"
          referrerPolicy="no-referrer"
          sandbox={FRAME_SANDBOX}
          srcDoc={doc}
          style={{ width, height, transform: `scale(${scale})` }}
          title={title}
        />
      </div>
    </div>
  )
}

/** One file of the package, handed to the browser as a download made here — nothing is asked of a server. */
function PackageFile({ name, type, text }: { name: string; type: string; text: string }) {
  const [href, setHref] = useState<string | null>(null)
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([text], { type }))
    setHref(url)
    return () => URL.revokeObjectURL(url)
  }, [text, type])
  return (
    <a className={buttonVariants({ variant: "secondary", size: "sm" })} data-block="artifact-design-file" download={name} href={href ?? undefined}>
      <Download aria-hidden data-icon="inline-start" />
      {name}
    </a>
  )
}

/** The kit's design artifact. The default export is the contract every artifact tool keeps: the element's screen draws by it. */
export default function ArtifactDesign({ artifact, lang, mediaUrl, className }: ArtifactProps) {
  const ui = designUi(lang)
  const design = useMemo(() => designOf(artifact.body), [artifact.body])
  const doc = useMemo(() => (design.html ? frameDoc(design.html) : null), [design.html])
  const files = useMemo(() => packageFiles(design), [design])
  // two buttons, not tabs: a tool of scope «any» takes only what a newborn of either template holds (the native one has no Tabs)
  const [view, setView] = useState<"phone" | "computer">("phone")
  return (
    <div className={cn("flex min-w-0 flex-col gap-6", className)} data-artifact-kind="artifact-design" data-block="artifact-design">
      {doc ? (
        <section className="flex flex-col gap-3" data-block="artifact-design-views">
          <div aria-label={ui.frame} className="grid grid-cols-2 gap-2" data-block="artifact-design-switch" role="group">
            {(["phone", "computer"] as const).map((v) => (
              <Button aria-pressed={view === v} key={v} onClick={() => setView(v)} size="sm" variant={view === v ? "default" : "secondary"}>{ui[v]}</Button>
            ))}
          </div>
          {view === "phone" ? <Frame doc={doc} height={780} title={ui.frame} width={390} /> : <Frame doc={doc} height={800} title={ui.frame} width={1280} />}
        </section>
      ) : (
        <Small data-block="artifact-design-no-prototype">{ui.noPrototype}</Small>
      )}
      {design.rules ? <ArtifactMarkdown artifact={{ ...artifact, body: design.rules }} lang={lang} mediaUrl={mediaUrl} /> : null}
      {files.length ? (
        <section className="flex flex-col gap-2" data-block="artifact-design-package">
          <H4 data-block="artifact-design-package-title">{ui.packageTitle}</H4>
          <Small data-block="artifact-design-package-hint">{ui.packageHint}</Small>
          <div className="flex flex-wrap gap-2" data-block="artifact-design-files">
            {files.map((f) => <PackageFile key={f.name} name={f.name} text={f.text} type={f.type} />)}
          </div>
        </section>
      ) : null}
    </div>
  )
}
