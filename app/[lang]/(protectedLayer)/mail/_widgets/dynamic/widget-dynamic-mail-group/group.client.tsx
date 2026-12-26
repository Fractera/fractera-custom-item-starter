"use client"
// @local — the letters of one rule (core step 1015; the drawing agreed in Telegram 4904–4907): the unread ones first, each with its dot. Whoever opened the list has seen them: the card in the chat turns thin and the next letter counts
// from one. Only our own mark — in Gmail nothing becomes read. The dots stay for as long as this opening lasts.
import { useCallback, useEffect, useRef, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { isoOf } from "@/lib/day-words.mjs"
import { actMail, askMail } from "@/lib/mail/door.client"
import type { Letter, MailRule } from "@/lib/mail/face"
import { plural } from "@/lib/words"
import { LetterRow } from "../../../_components/letter-rows.client"
import { MailGone } from "../../../_components/mail-gone.client"
import type { RulesWords } from "../../../_libs/rules.i18n"
import type { MailWords } from "../../../_libs/words.i18n"

type Got = { rule: MailRule; unread: number; list: (Letter & { unread?: boolean })[]; next?: string | null; here?: boolean }

export function Group({ lang, rule, w, r }: { lang: string; rule: string; w: MailWords; r: RulesWords["group"] }) {
  const [got, setGot] = useState<Got | null | "wait">("wait"), seen = useRef(false), day = isoOf(new Date())
  const read = useCallback(async (cursor: string | null = null) => {
    const a = await askMail<Got>(lang, `group=${encodeURIComponent(rule)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { fresh: true })
    setGot((had) => (a?.list ? (cursor && had && had !== "wait" ? { ...had, list: [...had.list, ...a.list], next: a.next ?? null } : a) : cursor ? had : null))
    if (a?.list && a.unread > 0 && !seen.current) { seen.current = true; void actMail(lang, { do: "group-seen", id: rule }) }
  }, [lang, rule])
  useEffect(() => { void read() }, [read])
  const known = got !== "wait" && got?.rule ? got : null
  return (
    <div className="flex min-h-dvh flex-col pb-10" data-app-column="" data-block="mail-group" data-rule={rule}>
      <TgBranchHead back={{ href: `/${lang}/mail`, label: w.back }} line={r.back} title={known?.rule.label.name ?? "…"} />
      <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-group-body">
        {got === "wait" ? <Skeleton className="h-64 rounded-xl" /> : !known ? <MailGone absent={got?.here === false} onAgain={() => { setGot("wait"); void read() }} words={w} /> : (
          <>
            <p className="px-1.5 pt-1 font-bold text-[length:var(--fs-h3)] leading-tight tabular-nums" data-block="mail-group-count" role="heading" aria-level={2}>{known.unread ? plural(r.unread, known.unread, lang) : r.read}</p>
            {known.list.length ? <TgGroup>{known.list.map((l, i) => <LetterRow day={day} divided={i > 0} key={l.id} lang={lang} letter={l} unread={l.unread === true} />)}</TgGroup> : <TgNote>{r.empty}</TgNote>}
            {known.next ? <Button className="self-center" onClick={() => void read(known.next)} type="button" variant="outline">{w.talk.earlier}</Button> : null}
          </>
        )}
      </div>
    </div>
  )
}
