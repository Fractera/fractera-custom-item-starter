"use client"
// @local — the project files that have a design set (core step 950-3): each with its count or its winner; none — the note says how one
// appears. Asks `design/api/studio?targets=1` after hydration.

import { useEffect, useState } from "react"
import { TgGroup, TgNote, TgRows } from "@/components/tg/tg-list"
import { nameOfMark } from "../../../_libs/marks"
import { readTargets, type Target } from "../../../_libs/studio"
import { studioWords } from "../../../_libs/words.i18n"

export function ProjectSets({ lang }: { lang: string }) {
  const w = studioWords(lang)
  const [targets, setTargets] = useState<Target[] | null>(null)
  const [error, setError] = useState("")
  useEffect(() => { void readTargets(lang).then((r) => (r.ok ? setTargets(r.targets) : setError(r.reason))) }, [lang])
  const files = (targets ?? []).filter((t) => t.target.startsWith("file:"))
  return (
    <div className="flex flex-col gap-5 px-3 pb-10" data-block="design-projects-list">
      {error ? <TgNote>{w.failed(error)}</TgNote> : files.length ? (
        <TgGroup>
          <TgRows rows={files.map((t) => ({
            icon: "book-open", tone: "teal" as const, title: t.title ?? t.target.slice(5),
            hint: t.winner ? w.approvedHint(nameOfMark(t.winner)) : w.skillsHint(t.count),
            href: `/${lang}/design/skills?target=${encodeURIComponent(t.target)}`,
          }))} />
        </TgGroup>
      ) : <TgNote>{targets ? w.noProjects : w.loading}</TgNote>}
    </div>
  )
}
