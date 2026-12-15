"use client"
// @part use-copy — words onto the clipboard with the answer of the button that did it (node step 968-G1a-1): «done» for two and a half
// seconds, or «failed» until the next press. A phone's WebView without the clipboard API copies through a hidden field.

import { useCallback, useEffect, useRef, useState } from "react"
import { plainText } from "@/lib/artifacts/text.mjs"
import type { ArtifactView } from "@/lib/artifacts/types"

function byField(text: string): boolean {
  const field = document.createElement("textarea")
  field.value = text
  field.setAttribute("readonly", "")
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0"
  document.body.appendChild(field)
  field.select()
  field.setSelectionRange(0, text.length)
  let ok = false
  try { ok = document.execCommand("copy") } catch { /* no such command here */ }
  field.remove()
  return ok
}

export type CopyState = "idle" | "done" | "failed"

export function useCopy(): { state: CopyState; copy: (text: string) => Promise<void> } {
  const [state, setState] = useState<CopyState>("idle")
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const copy = useCallback(async (text: string) => {
    if (timer.current) clearTimeout(timer.current)
    let ok = false
    try { await navigator.clipboard.writeText(text); ok = true } catch { ok = byField(text) }
    setState(ok ? "done" : "failed")
    if (ok) timer.current = setTimeout(() => setState("idle"), 2500)
  }, [])
  return { state, copy }
}

/** What «Скопировать» gives: the kit's Markdown as a person's plain text under its title; another kind — its body as it is. */
export const textOf = (a: ArtifactView) => (a.tool === "artifact-markdown" ? `${a.title}\n\n${plainText(a.body)}` : a.body)
