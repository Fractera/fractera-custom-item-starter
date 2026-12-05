"use client"
// @local — the GitHub row of «Строительство» (core step 910-7; Roma, Telegram 3488: «Там же … кнопкой GitHub»): the element's repository
// opens in the person's browser — inside Telegram through `web_app_open_link` (core.telegram.org/api/web-events), so the Mini App stays
// where it was; elsewhere as a plain link. Not connected — the row only says how to connect it (no address to open).

import type { MouseEvent } from "react"
import { Github } from "lucide-react"
import { tgPost } from "../../../_components/tg-bridge.client"
import { TgRowView } from "../../../_components/tg-row"
import { useInsideTelegram } from "../../../_components/tg-to-chat.client"

/** `aside` — the day of the last push, short. */
export function RepoRow({ title, hint, url, aside }: { title: string; hint: string; url: string | null; aside: string | null }) {
  const inside = useInsideTelegram()
  const open = (e: MouseEvent) => {
    if (!inside || !url) return
    e.preventDefault()
    tgPost("web_app_open_link", { url })
  }
  return (
    <div data-block="tg-build-repo" onClickCapture={open}>
      <TgRowView aside={aside} external hint={hint} href={url} media={<Github aria-hidden className="size-[18px]" />} title={title} tone="gray" />
    </div>
  )
}
