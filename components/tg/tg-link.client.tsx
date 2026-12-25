"use client"
// @part tg-link — the link of every Mini App screen (core step 1013-3), in place of next/link in `tg/` and `components/tg/`. ✗ 25 Dec 2026: next/link
// loads the page of every link in sight at once — 19 pages nobody had opened went over the phone's network together with the home's own data.
// Here a page loads at the touch, before the finger is up; when the screen has long been alive, the first few links in sight load quietly,
// one after another (lib/tg-ahead.mjs).
import Link from "next/link"
import { useRouter } from "next/navigation"
import { type ComponentProps, useEffect, useRef } from "react"
import { ahead } from "@/lib/tg-ahead.mjs"
import { going, leads } from "@/lib/tg-going.mjs"

export default function TgLink({ href, onClick, onPointerDown, ref, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const router = useRouter()
  const own = useRef<HTMLAnchorElement | null>(null)
  useEffect(() => (own.current ? ahead(own.current, href, () => router.prefetch(href)) : undefined), [href, router])
  return (
    <Link
      {...rest}
      href={href}
      onClick={(e) => { onClick?.(e); if (leads(href, window.location.pathname, e)) going() }}
      onPointerDown={(e) => { router.prefetch(href); onPointerDown?.(e) }}
      prefetch={false}
      ref={(el) => { own.current = el; if (typeof ref === "function") ref(el); else if (ref) ref.current = el }}
    />
  )
}
