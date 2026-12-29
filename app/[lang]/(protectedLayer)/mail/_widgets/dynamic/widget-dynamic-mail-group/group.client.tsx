"use client"
// @local — the letters of one rule (core step 1015; the drawing agreed in Telegram 4904–4907): the unread ones first, each with its dot. Whoever opened the list has seen them: the card in the chat turns thin and the next letter counts
// from one. Only our own mark — in Gmail nothing becomes read. The dots stay for as long as this opening lasts.
import { useCallback, useEffect, useRef, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useClock } from "@/lib/clock.client"
import { actMail, askMail } from "@/lib/mail/door.client"
import type { Letter, MailRule, Offer } from "@/lib/mail/face"
import { plural } from "@/lib/words"
import { GroupRow } from "../../../_components/letter-rows.client"
import { MailGone } from "../../../_components/mail-gone.client"
import type { RulesWords } from "../../../_libs/rules.i18n"
import type { MailWords } from "../../../_libs/words.i18n"
import { Offers } from "./offers.client"

/** The mail reads its mailings while the person looks: asked again every few seconds, and no longer than it may think. */
const AGAIN = 4000, TRIES = 22
type Got = { rule: MailRule; unread: number; list: ((Letter | Offer) & { unread?: boolean })[]; next?: string | null; here?: boolean; reading?: boolean; phrase?: string | null }

export function Group({ lang, rule, w, r }: { lang: string; rule: string; w: MailWords; r: RulesWords["group"] }) {
  const [got, setGot] = useState<Got | null | "wait">("wait"), seen = useRef(false), tries = useRef(0), [tired, setTired] = useState(false), day = useClock().today()
  const read = useCallback(async (cursor: string | null = null) => {
    const a = await askMail<Got>(lang, `group=${encodeURIComponent(rule)}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { fresh: true })
    setGot((had) => (a?.list ? (cursor && had && had !== "wait" ? { ...had, list: [...had.list, ...a.list], next: a.next ?? null } : a) : cursor ? had : null))
    if (a?.list && a.unread > 0 && !seen.current && !(a.reading && tries.current < TRIES)) { seen.current = true; void actMail(lang, { do: "group-seen", id: rule }) }
  }, [lang, rule])
  useEffect(() => { void read() }, [read])
  // seen only when its words have come: a group that was seen has no phrase about the unread ones
  useEffect(() => {
    if (got === "wait" || !got?.reading || tired) return
    const t = setTimeout(() => { tries.current += 1; if (tries.current >= TRIES) setTired(true); void read() }, AGAIN)
    return () => clearTimeout(t)
  }, [got, read, tired])
  const known = got !== "wait" && got?.rule ? got : null
  const offers = rule === "offers"
  return (
    <div className="flex min-h-dvh flex-col pb-10" data-app-column="" data-block="mail-group" data-rule={rule}>
      <TgBranchHead back={{ href: `/${lang}/mail`, label: w.back }} line={r.back} title={known?.rule.label.name ?? "…"} />
      <div className="flex flex-col gap-3 px-3 pt-3.5" data-block="mail-group-body">
        {got === "wait" ? <Skeleton className="h-64 rounded-xl" /> : !known ? <MailGone absent={got?.here === false} onAgain={() => { setGot("wait"); void read() }} words={w} /> : (
          <>
            <p className="px-1.5 pt-1 font-bold text-[length:var(--fs-h3-md)] leading-tight tabular-nums" data-block="mail-group-count" role="heading" aria-level={2}>{known.unread ? plural(offers ? r.fresh : r.unread, known.unread, lang) : r.read}</p>
            {known.list.length && offers ? <Offers day={day} lang={lang} list={known.list as Offer[]} phrase={known.phrase ?? null} reading={known.reading === true && !tired} word={r.reading} />
              : known.list.length ? <TgGroup>{(known.list as (Letter & { unread?: boolean })[]).map((l, i) => <GroupRow at={l.at} address="mail-group-letter" day={day} divided={i > 0} href={`/${lang}/mail/letters/${l.id}`} key={l.id} lang={lang} line={l.line ?? l.address ?? ""} unread={l.unread === true} who={l.who || l.address || "—"} />)}</TgGroup> : <TgNote>{r.empty}</TgNote>}
            {known.next ? <Button className="self-center" onClick={() => void read(known.next)} type="button" variant="outline">{w.talk.earlier}</Button> : null}
          </>
        )}
      </div>
    </div>
  )
}
