"use client"
// @local — the library of design skills (core step 950-3; Roma 506, screens S3 and S4 approved on card 511fdbc0): ten at a time with the
// next ten as the list scrolls (and «Показать ещё»), a star on the left puts a skill into this target's set, «Сайт» on the right opens its
// page — a button inside the row by Roma's own word (506 §2.3). The bar counts «N из 5»; after each star a toast says how many are left,
// at the fifth — 506 verbatim. The core keeps the limit: a sixth star comes back 409 and the toast says the same.

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { ExternalLink, Star } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { cn } from "@/lib/utils"
import { LIMIT, readLibrary, setHref, studioAct, targetOfAddress, type Skill } from "@/lib/design/studio"
import { studioWords } from "../../../_libs/words.i18n"

export function Skills({ lang }: { lang: string }) {
  const w = studioWords(lang)
  const [target, setTarget] = useState("site")
  const [items, setItems] = useState<Skill[]>([])
  const [next, setNext] = useState<number | null>(0)
  const [total, setTotal] = useState<number | null>(null)
  const [count, setCount] = useState(0)
  const [error, setError] = useState("")
  const busy = useRef(false)
  const sentinel = useRef<HTMLDivElement | null>(null)

  const load = useCallback(async (t: string, cursor: number) => {
    if (busy.current) return
    busy.current = true
    const r = await readLibrary(lang, t, cursor)
    busy.current = false
    if (!r.ok) { setError(r.reason); return }
    setItems((was) => (cursor === 0 ? r.items : [...was, ...r.items]))
    setNext(r.next); setTotal(r.total); setCount(r.count)
  }, [lang])

  useEffect(() => { const t = targetOfAddress(); setTarget(t); void load(t, 0) }, [load])
  useEffect(() => {
    const el = sentinel.current
    if (!el || next === null) return
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting && next !== null) void load(target, next) }, { rootMargin: "240px" })
    io.observe(el)
    return () => io.disconnect()
  }, [next, target, load])

  const toggle = async (s: Skill) => {
    const r = s.starred
      ? await studioAct(lang, { act: "unstar", target, mark: s.mark })
      : await studioAct(lang, { act: "star", target, skill: s })
    if (!r.ok) { toast(r.reason === "limit-5" ? w.max : w.failed(String(r.reason ?? ""))); return }
    const n = typeof r.count === "number" ? r.count : count
    setCount(n)
    setItems((was) => was.map((x) => (x.mark === s.mark ? { ...x, starred: !s.starred } : x)))
    if (!s.starred) toast(n >= LIMIT ? w.max : w.left(LIMIT - n))
  }

  const full = count >= LIMIT
  // the site goes on to its brief and references; a project file — straight to its own set and prototypes (950-8)
  const onward = target === "site" ? `/${lang}/admin/design` : setHref(lang, target)
  return (
    <div className="flex flex-col gap-3 px-3 pb-40" data-block="design-skills-list">
      {total !== null ? <p className="px-1 text-[length:var(--fs-small)] text-muted-foreground" data-block="design-skills-lead">{w.skillsLine(total)}</p> : null}
      {error ? <TgNote>{w.failed(error)}</TgNote> : null}
      <TgGroup>
        {items.map((s, i) => (
          <TgRowView
            divided={i > 0}
            dim={full && !s.starred}
            hint={s.summary}
            key={s.mark}
            marks={s.site ? (
              <a className={buttonVariants({ variant: "outline", size: "sm", className: "relative z-10 h-8 gap-1 rounded-lg px-2.5" })} data-block="design-skill-site" href={s.site} rel="noopener noreferrer" target="_blank">
                {w.site}<ExternalLink aria-hidden className="size-3.5" />
              </a>
            ) : null}
            media={(
              <Button aria-label={s.name} aria-pressed={Boolean(s.starred)} className="relative z-10 size-9" data-block="design-star" onClick={() => void toggle(s)} size="icon" variant="ghost">
                <Star aria-hidden className={cn("size-6", s.starred ? "fill-primary text-primary" : "text-muted-foreground")} />
              </Button>
            )}
            title={s.name}
          >
            {/* 958: a skill with a living page — the whole row opens it in a new tab through ONE link stretched under the row; the star
                and «Сайт» stand above it (z-10) and keep their own jobs (TgRowView's href would wrap them in the link too) */}
            {s.preview ? (
              <a aria-label={w.previewOpen(s.name)} className="absolute inset-0 rounded-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" data-block="design-skill-preview-link" href={s.preview.url} rel="noopener noreferrer" target="_blank" />
            ) : null}
            <span className="flex min-w-0 items-center gap-1.5 text-[length:var(--fs-small)] text-muted-foreground" data-block="design-skill-source">
              {s.preview ? <Badge data-block="design-skill-preview" variant="secondary">{w.preview}</Badge> : null}
              <span className="truncate">{[s.source, s.installs ? `${s.installs.toLocaleString(lang)}` : null, s.tried ? w.tried(s.tried.set, s.tried.won) : null].filter(Boolean).join(" · ")}</span>
            </span>
          </TgRowView>
        ))}
      </TgGroup>
      {next !== null && items.length ? (
        <div className="flex flex-col items-center gap-2" data-block="design-skills-more" ref={sentinel}>
          <Button onClick={() => void load(target, next)} variant="secondary">{w.more}</Button>
          {total !== null ? <span className="text-[length:var(--fs-small)] text-muted-foreground">{w.shown(items.length, total)}</span> : null}
        </div>
      ) : null}
      <div className="fixed bottom-0 left-1/2 flex w-full max-w-xl -translate-x-1/2 flex-col gap-2 border-t border-border bg-[var(--tg-card)] px-4 pt-3 pb-6" data-block="design-skills-bar">
        <div className="flex items-center justify-between text-[length:var(--fs-small)]" data-block="design-skills-count">
          <span className="text-muted-foreground">{w.bar(count)}</span>
          <span aria-hidden className="flex gap-1">
            {Array.from({ length: LIMIT }, (_, i) => <span className={cn("size-2 rounded-full", i < count ? "bg-primary" : "bg-muted")} key={i} />)}
          </span>
        </div>
        <Link aria-disabled={!count} className={buttonVariants({ className: cn("h-12 w-full rounded-xl", !count && "pointer-events-none opacity-50") })} data-block="design-skills-next" href={onward}>
          {target === "site" ? w.toBrief : w.toProtos}
        </Link>
      </div>
    </div>
  )
}
