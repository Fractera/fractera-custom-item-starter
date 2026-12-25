"use client"
// @local — the frame of the site (header, footer, menus, banners) around every page, and nothing of it on a screen of the Mini App or of the studio
// (core step 1013-5). ✗ 25 Dec 2026: the styles only HID it there, while each screen still carried its markup and woke all of it on a phone.
// The address decides before anything is drawn (`MINI_APP`), so the made page has none of it. Whoever walks from the Mini App to a page of the site
// gets the frame at that moment; once drawn it stays (hidden by `data-site-chrome`), for the core's script has woken that very markup.
import { usePathname } from "next/navigation"
import { type ReactNode, useEffect, useState } from "react"
import { MINI_APP } from "./mini-app.mjs"

export function SiteChrome({ part, children }: { part: "top" | "bottom" | "install"; children: ReactNode }) {
  const wanted = !MINI_APP.test(usePathname() ?? "")
  const [drawn, setDrawn] = useState(wanted)
  const [late, setLate] = useState(false)
  if (wanted && !drawn) { setDrawn(true); setLate(true) }
  // A script put on the page by React does not run: the kit's own is started here, once, when its markup came late.
  useEffect(() => {
    if (!late || part !== "bottom") return
    const src = document.querySelector<HTMLElement>("[data-shell-src]")?.dataset.shellSrc
    if (!src || document.querySelector(`script[src="${src}"]`)) return
    const s = document.createElement("script")
    s.src = src
    s.async = true
    document.body.appendChild(s)
  }, [late, part])
  return drawn ? <div data-block={`site-chrome-${part}`} data-site-chrome="" className="contents">{children}</div> : null
}
