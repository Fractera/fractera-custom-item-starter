"use client"
// @local — the two routes of the design studio (core step 950-3, S2; Roma 530: «дизайны собственной страницы и дизайны проектов»): the
// site's path in four rows plus fonts and colours, then the project files that have a set — each opens its own set (950-8). Asks
// `design/api/studio` after hydration.

import { useEffect, useState } from "react"
import { TgGroup, TgNote, TgRows } from "@/components/tg/tg-list.client"
import { nameOfMark } from "@/lib/design/marks"
import { readStudio, readTargets, setHref, type Studio, type Target } from "@/lib/design/studio"
import { studioWords } from "../../../_libs/words.i18n"

export function Hub({ lang }: { lang: string }) {
  const w = studioWords(lang)
  const [site, setSite] = useState<Studio | null>(null)
  const [targets, setTargets] = useState<Target[] | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    void readStudio(lang, "site").then((r) => (r.ok ? setSite(r) : setError(r.reason)))
    void readTargets(lang).then((r) => (r.ok ? setTargets(r.targets) : setError(r.reason)))
  }, [lang])
  const members = site?.members ?? []
  const ready = members.filter((m) => m.status === "ready").length
  const queue = members.filter((m) => m.status === "waiting" || m.status === "building" || m.status === "draft").length
  const winner = nameOfMark(site?.history.find((h) => h.winner)?.winner ?? null)
  const files = (targets ?? []).filter((t) => t.target.startsWith("file:"))
  const base = `/${lang}`
  // 950-4 (eyes 390): after a refusal no row says «Загружаю…» forever — the note above says why, the rows stay links
  const wait = error ? null : w.loading
  return (
    <div className="flex flex-col gap-5 px-3" data-block="design-hub-groups">
      {error ? <TgNote>{w.failed(error)}</TgNote> : null}
      <TgGroup title={w.siteGroup}>
        <TgRows rows={[
          { icon: "star", tone: "orange", title: w.skillsRow, hint: site ? w.skillsHint(site.set?.count ?? 0) : wait, href: `${base}/design/skills` },
          { icon: "file-text", tone: "blue", title: w.briefRow, hint: w.briefHint, href: `${base}/admin/design` },
          { icon: "layout-template", tone: "indigo", title: w.protosRow, hint: site ? w.protosHint(ready, queue) : wait, href: `${base}/design/site` },
          { icon: "badge-check", tone: "green", title: w.approvedRow, hint: site ? w.approvedHint(winner) : wait, href: `${base}/design/site` },
          { icon: "palette", tone: "purple", title: w.tokensRow, hint: w.tokensHint, href: `${base}/admin/design/colors` },
        ]} />
      </TgGroup>
      <TgGroup title={w.projectsGroup}>
        {files.length ? (
          <TgRows rows={files.map((t) => ({
            icon: "book-open", tone: "teal" as const, title: t.title ?? t.target.slice(5),
            hint: t.winner ? w.approvedHint(nameOfMark(t.winner)) : w.skillsHint(t.count), href: setHref(lang, t.target),
          }))} />
        ) : <TgNote>{targets ? w.noProjects : error ? w.noAnswer : w.loading}</TgNote>}
      </TgGroup>
    </div>
  )
}
