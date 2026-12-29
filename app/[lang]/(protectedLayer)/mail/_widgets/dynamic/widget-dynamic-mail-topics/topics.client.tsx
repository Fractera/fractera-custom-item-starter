"use client"
// @local — the whole mail by topic (core step 1015, the agreed screen 22): three pills — everything, whoever waits for the person, whoever the person waits for — and under them the topics with their freshest word. A topic
// opens its own list. Nothing is moved in the box itself.
import { Plus } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { TgBranchHead } from "@/components/tg/tg-branch-head"
import { TgGroup, TgNote } from "@/components/tg/tg-list.client"
import { TgRowView } from "@/components/tg/tg-row"
import { TILE, type TgTone } from "@/components/tg/tg-tone"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useClock } from "@/lib/clock.client"
import { actMail, askMail } from "@/lib/mail/door.client"
import { dayWord, type Letter, type Topics } from "@/lib/mail/face"
import { cn } from "@/lib/utils"
import { fill, plural } from "@/lib/words"
import { LetterRow } from "../../../_components/letter-rows.client"
import { MailGone } from "../../../_components/mail-gone.client"
import type { MailWords } from "../../../_libs/words.i18n"

type Kind = "all" | "wait_me" | "wait_them"
/** The colour of a topic, the same on every screen; a topic of the person's own wears the indigo one. */
const TONE: Record<string, TgTone> = { family: "red", home: "teal", money: "orange", health: "green", work: "blue", travel: "purple", shopping: "pink", mailings: "gray" }
const Dot = ({ id }: { id: string }) => <span className={cn("size-3.5 rounded-full", TILE[TONE[id] ?? "indigo"])} />
const Wait = ({ rows }: { rows: number }) => <div aria-busy="true" className="overflow-hidden rounded-xl bg-[var(--tg-card)]" data-block="mail-topics-wait">{Array.from({ length: rows }, (_, i) => <div className="flex h-[60px] items-center gap-3 px-4" data-block="mltp0" key={i}><Skeleton className="size-9 rounded-[10px]" /><Skeleton className="h-4 w-40" /></div>)}</div>

/** The correspondences of one topic or one state, page by page. */
function useLetters(lang: string, query: string | null) {
  const [got, setGot] = useState<{ list: Letter[]; next: string | null } | null | "wait">("wait")
  const read = useCallback(async (cursor: string | null = null) => {
    const r = query === null ? null : await askMail<{ list: Letter[]; next?: string | null }>(lang, `list=1&${query}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { fresh: true })
    setGot((had) => (r?.list ? { list: [...(cursor && had && had !== "wait" ? had.list : []), ...r.list], next: r.next ?? null } : cursor ? had : null))
  }, [lang, query])
  useEffect(() => { if (query === null) return; setGot("wait"); void read() }, [query, read])
  return { got, read }
}

function Letters({ lang, query, words: w }: { lang: string; query: string; words: MailWords }) {
  const { got, read } = useLetters(lang, query), day = useClock().today()
  if (got === "wait") return <Wait rows={3} />
  if (!got) return <MailGone absent={false} onAgain={() => void read()} words={w} />
  if (!got.list.length) return <TgNote>{w.topics.none}</TgNote>
  return (
    <div className="flex flex-col gap-3" data-block="mail-letters">
      <TgGroup>{got.list.map((l, i) => <LetterRow day={day} divided={i > 0} key={l.id} lang={lang} letter={l} />)}</TgGroup>
      {got.next ? <Button className="self-center" onClick={() => void read(got.next)} type="button" variant="outline">{w.talk.earlier}</Button> : null}
    </div>
  )
}

const useTopics = (lang: string) => {
  const [t, setT] = useState<(Topics & { here?: boolean }) | null | "wait">("wait")
  const load = useCallback(async (fresh = true) => setT(await askMail<Topics & { here?: boolean }>(lang, "topics=1", { fresh })), [lang])
  useEffect(() => { void load(false) }, [load])
  return { t, setT, load }
}

export function TopicList({ lang, words: w }: { lang: string; words: MailWords }) {
  const { t, setT, load } = useTopics(lang)
  const [kind, setKind] = useState<Kind>("all"), [adding, setAdding] = useState(false), [name, setName] = useState(""), [busy, setBusy] = useState(false)
  const p = w.topics, base = `/${lang}/mail`, known = t !== "wait" && t?.topics ? t : null
  const add = async () => {
    setBusy(true)
    const r = await actMail<Topics>(lang, { do: "topic", name: name.trim() })
    setBusy(false)
    if (r.ok && r.topics) { setT(r as Topics); setAdding(false); setName("") }
  }
  const pills: { key: Kind; label: string }[] = [{ key: "all", label: p.all }, { key: "wait_me", label: `${p.waitMe} ${known?.states.wait_me ?? ""}`.trim() }, { key: "wait_them", label: `${p.waitThem} ${known?.states.wait_them ?? ""}`.trim() }]
  return (
    <>
      <TgBranchHead back={{ href: base, label: p.back }} line="" plain title={p.title} />
      <div className="flex flex-col gap-4 px-3 pt-3.5" data-block="mail-topics-body" data-kind={kind}>
        <Tabs data-block="mail-topics-pills" onValueChange={(v) => setKind(v as Kind)} value={kind}>
          <TabsList aria-label={p.title} className="h-10 w-fit max-w-full gap-2 overflow-x-auto bg-transparent p-0">
            {pills.map((x) => <TabsTrigger className="h-10 flex-none rounded-full bg-[var(--tg-card)] px-4 font-semibold text-[length:var(--fs-small)] tabular-nums data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none" key={x.key} value={x.key}>{x.label}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        {kind !== "all" ? <Letters lang={lang} query={`state=${kind}`} words={w} /> : t === "wait" ? <Wait rows={6} /> : !known ? <MailGone absent={t?.here === false} onAgain={() => void load()} words={w} /> : (
          <>
            <TgGroup title={p.head}>
              {/* the ready topics with nothing in them say nothing; the person's own one stands even when it is empty */}
              {known.topics.filter((x) => x.threads > 0 || x.own).map((x, i) => {
                const count = x.id === "mailings" ? x.letters : x.threads
                return <TgRowView aside={String(count)} divided={i > 0} hint={x.line} href={x.id === "mailings" ? null : `${base}/topics/${x.id}`} key={x.id} media={<Dot id={x.id} />} title={x.name} />
              })}
              {adding ? (
                <form className="flex items-center gap-2 border-border border-t px-4 py-2.5" data-block="mail-topic-form" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !busy) void add() }}>
                  <Input aria-label={p.add} autoFocus className="h-11 rounded-xl text-base md:text-base" maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={p.addHint} value={name} />
                  <Button className="h-11 rounded-xl" disabled={!name.trim() || busy} type="submit">{p.save}</Button>
                </form>
              ) : <TgRowView divided media={<Plus aria-hidden className="size-[18px]" />} onPress={() => setAdding(true)} pressed={false} title={p.add} />}
            </TgGroup>
            <p className="-mt-1 text-pretty px-4 text-[length:var(--fs-small)] text-muted-foreground leading-snug" data-block="mltp1">{fill(p.note, { day: dayWord(known.since, lang), n: plural(w.letters.count, known.letters, lang) })}{known.gmailLabels ? ` ${p.labels}` : ""}</p>
          </>
        )}
      </div>
    </>
  )
}

export function TopicLetters({ lang, topic, words: w }: { lang: string; topic: string; words: MailWords }) {
  const { t } = useTopics(lang), one = t !== "wait" ? t?.topics?.find((x) => x.id === topic) : undefined
  return (
    <>
      <TgBranchHead back={{ href: `/${lang}/mail/topics`, label: w.topics.title }} line="" plain title={one?.name ?? "…"} />
      <div className="flex flex-col gap-4 px-3 pt-3.5" data-block="mail-topic"><Letters lang={lang} query={`topic=${encodeURIComponent(topic)}`} words={w} /></div>
    </>
  )
}
