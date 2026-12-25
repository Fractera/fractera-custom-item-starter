"use client"
// @part tg-talk-end — a talk of the Mini App keeps its end in view, as a messenger does (core steps 968-B3, 1011-11): the chat of a matter, the chat of a day and the helper of the browser (1012-2) share it.

import { useEffect } from "react"

/** The talk stands on its newest words, as a messenger does: it opens there and stays while anything grows — a photo loaded, an answer,
 *  files in the field — unless the person scrolled up to read; then nothing moves under them. */
export function useStayAtEnd(root: React.RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    const el = ready ? root.current : null
    if (!el) return
    let stay = true
    let byHand = 0
    const atEnd = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48
    // only a finger or a wheel means «I read above»: an open list locks the page and moves it too, and that is not the person
    const hand = () => { byHand = Date.now() }
    const onScroll = () => { if (atEnd()) stay = true; else if (Date.now() - byHand < 1000) stay = false }
    // a talk put behind another side of its screen has no height, and moves nothing there
    const ro = new ResizeObserver(() => { if (stay && el.offsetHeight) toTalkEnd() })
    ro.observe(el)
    window.addEventListener("scroll", onScroll, { passive: true })
    for (const e of ["touchmove", "wheel"] as const) window.addEventListener(e, hand, { passive: true })
    toTalkEnd()
    return () => {
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      for (const e of ["touchmove", "wheel"] as const) window.removeEventListener(e, hand)
    }
  }, [root, ready])
}

/** The person's own words always bring them to the end of the talk. */
export const toTalkEnd = () => window.scrollTo({ top: document.documentElement.scrollHeight })
