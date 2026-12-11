"use client"
// @local — the row «Домен» of «Строительство» (core step 951-4, the mock approved in Telegram 628): the static hint first, then the site's
// address from the domain door after hydration. One read, no polling; the screen /tg/domain is where the person acts.

import { Link2 } from "lucide-react"
import { useEffect, useState } from "react"
import { TgRowView } from "@/components/tg/tg-row"
import { readDomain } from "../../../_libs/domain-door"

export function DomainRow({ lang, title, href, hint: first }: { lang: string; title: string; href: string; hint: string }) {
  const [hint, setHint] = useState(first)
  useEffect(() => {
    let live = true
    void readDomain(lang).then((r) => { if (live && r.ok && r.state.host) setHint(r.state.host) })
    return () => { live = false }
  }, [lang])
  return <TgRowView divided hint={hint} href={href} media={<Link2 aria-hidden className="size-[18px]" />} title={title} tone="blue" />
}
