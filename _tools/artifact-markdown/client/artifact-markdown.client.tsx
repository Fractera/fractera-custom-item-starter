"use client"
// @part tool-artifact-markdown — an artifact of Markdown with pictures, drawn with the project's own text primitives: headings, paragraphs,
// lists with task boxes, quotes, tables, plain code listings, links and pictures of the element's own storage (node step 912-7; Roma,
// Telegram 3614: «в комплекте ты сделаешь Марк Даун артефакт с возможностью установки изображения»). The kit's first artifact kind: it
// knows nothing of where it stands — the artifact (its body) and the door for its pictures come in as props, the same props every
// artifact tool takes (types/artifact-markdown.ts). Raw HTML is dropped, a `javascript:` link opens nothing, a picture of another site is
// never loaded (its words stay). Code is shown plain on purpose: a highlighted code artifact is a kind of its own (the core's code-view).
// 1.1.0 (node step 975; Roma, Telegram 1536: «чтобы артефакт был устроен также как у нас устроен блог»): `article` — the text of a page of
// its own: its sections are h2 with the addresses the page's contents lead to, its lines and lists breathe as the site's articles do.

import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { H2, H3, H4, P, Small } from "@/components/ui/typography"
import { cn } from "@/lib/utils"
import { headingsOf, keepUrl, pictureSrc, type ArtifactProps, type Heading } from "../types/artifact-markdown"

const TEXT = "text-[length:var(--fs-body)] leading-[var(--type-leading)] text-muted-foreground md:text-[length:var(--fs-body-md)]"
const MONO = "font-mono text-[length:var(--fs-small)]"

/** A picture of the body: from the element's storage door, or its words when it cannot be shown (another site's, a failed load). */
function Picture({ src, alt, mediaUrl }: { src: unknown; alt?: string; mediaUrl?: (id: string) => string }) {
  const [failed, setFailed] = useState(false)
  const at = pictureSrc(src, mediaUrl)
  const words = alt?.trim() ?? ""
  if (!at || failed) {
    return (
      <span className="my-1 flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2" data-block="artifact-markdown-picture-off">
        <span aria-hidden>🖼</span>
        <span className={cn(TEXT, "text-[length:var(--fs-small)]")}>{words || (typeof src === "string" ? src : "")}</span>
      </span>
    )
  }
  return (
    <span className="my-1 flex flex-col gap-1.5" data-block="artifact-markdown-picture">
      {/* eslint-disable-next-line @next/next/no-img-element -- a picture of the element's own storage, served by its locked door */}
      <img alt={words} className="h-auto w-full rounded-lg border border-border object-contain" decoding="async" loading="lazy" onError={() => setFailed(true)} src={at} />
      {words ? <span className="text-[length:var(--fs-small)] leading-normal text-muted-foreground" data-block="artifact-markdown-caption">{words}</span> : null}
    </span>
  )
}

/** The headings of an article: what they are is read from the same list as the contents, by the line they stand on; one the list does
 *  not name (written with a line under it) keeps its own level. A section carries the same number its line of the contents shows (01, 02…)
 *  whenever the contents are drawn — from two sections (Roma, 2026-12-17, Telegram 2066: «ровно такая же цифра должна быть у каждого
 *  подзаголовка»); its parts stay without numbers, as in the contents. */
function articleHeadings(heads: Heading[]): Components {
  const at = new Map(heads.map((h) => [h.line, h]))
  const sections = heads.filter((h) => h.level === 2)
  const numberOf = new Map(sections.length >= 2 ? sections.map((h, i) => [h.line, String(i + 1).padStart(2, "0")]) : [])
  const draw = (mark: string, own: 2 | 3): Components["h2"] => function ArticleHeading({ children, node }) {
    const head = at.get(node?.position?.start.line ?? 0)
    const Tag = (head?.level ?? own) === 2 ? H2 : H3
    const n = head ? numberOf.get(head.line) : undefined
    return (
      <Tag className="mt-4 scroll-mt-24 first:mt-0" data-block={mark} id={head?.id}>
        {n ? <span aria-hidden className="mr-3 font-mono font-normal opacity-50" data-block="artifact-markdown-number">{n}</span> : null}
        {children}
      </Tag>
    )
  }
  return { h1: draw("artifact-markdown-h1", 2), h2: draw("artifact-markdown-h2", 2), h3: draw("artifact-markdown-h3", 3) }
}

function components(mediaUrl?: (id: string) => string, heads: Heading[] | null = null): Components {
  const line = heads ? "leading-8 text-foreground" : ""
  return {
    h1: ({ children }) => <H2 data-block="artifact-markdown-h1">{children}</H2>,
    h2: ({ children }) => <H3 data-block="artifact-markdown-h2">{children}</H3>,
    h3: ({ children }) => <H4 data-block="artifact-markdown-h3">{children}</H4>,
    ...(heads ? articleHeadings(heads) : {}),
    h4: ({ children }) => <H4 data-block="artifact-markdown-h4">{children}</H4>,
    h5: ({ children }) => <H4 data-block="artifact-markdown-h5">{children}</H4>,
    h6: ({ children }) => <H4 data-block="artifact-markdown-h6">{children}</H4>,
    p: ({ children }) => <P className={heads ? "leading-8" : undefined} data-block="artifact-markdown-p">{children}</P>,
    ul: ({ children, className }) => (
      <ul className={cn("flex flex-col gap-1.5", className?.includes("contains-task-list") ? "pl-1" : "list-disc pl-5", heads && "gap-2")} data-block="artifact-markdown-ul">{children}</ul>
    ),
    ol: ({ children, start }) => <ol className={cn("flex list-decimal flex-col gap-1.5 pl-5", heads && "gap-2 pl-6")} data-block="artifact-markdown-ol" start={start}>{children}</ol>,
    li: ({ children, className }) => (
      <li className={cn(TEXT, className?.includes("task-list-item") && "flex list-none items-start gap-2", line)} data-block="artifact-markdown-li">{children}</li>
    ),
    input: ({ checked }) => <Checkbox aria-hidden checked={Boolean(checked)} className={cn("mt-1 shrink-0", heads && "mt-2")} disabled tabIndex={-1} />,
    blockquote: ({ children }) => <blockquote className="flex flex-col gap-2 border-l-2 border-border pl-3" data-block="artifact-markdown-quote">{children}</blockquote>,
    hr: () => <Separator className="my-1" />,
    a: ({ children, href }) => {
      const to = typeof href === "string" ? href : ""
      const outside = /^(https?:|mailto:|tel:)/i.test(to)
      return (
        <a className="text-primary underline underline-offset-2" href={to || undefined} {...(outside ? { rel: "noopener noreferrer", target: "_blank" } : {})}>{children}</a>
      )
    },
    img: ({ src, alt }) => <Picture alt={alt} mediaUrl={mediaUrl} src={src} />,
    code: ({ children, className }) => (
      className?.startsWith("language-") ? <code className={MONO}>{children}</code> : <code className={cn(MONO, "rounded bg-muted px-1 py-0.5 text-foreground")}>{children}</code>
    ),
    pre: ({ children }) => <pre className={cn(MONO, "overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 leading-relaxed text-foreground")} data-block="artifact-markdown-pre">{children}</pre>,
    table: ({ children }) => <Table data-block="artifact-markdown-table">{children}</Table>,
    thead: ({ children }) => <TableHeader>{children}</TableHeader>,
    tbody: ({ children }) => <TableBody>{children}</TableBody>,
    tr: ({ children }) => <TableRow>{children}</TableRow>,
    th: ({ children }) => <TableHead className="whitespace-normal">{children}</TableHead>,
    td: ({ children }) => <TableCell className="whitespace-normal align-top">{children}</TableCell>,
  }
}

/** The kit's Markdown artifact. The default export is the contract every artifact tool keeps: the element's screen draws by it. */
export default function ArtifactMarkdown({ artifact, mediaUrl, className, article = false }: ArtifactProps) {
  const body = artifact.body.trim()
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 break-words", article && "gap-6", className)} data-artifact-kind="artifact-markdown" data-block="artifact-markdown">
      {body ? (
        <Markdown components={components(mediaUrl, article ? headingsOf(body) : null)} remarkPlugins={[remarkGfm]} skipHtml urlTransform={keepUrl}>{body}</Markdown>
      ) : (
        <Small data-block="artifact-markdown-empty">—</Small>
      )}
    </div>
  )
}
